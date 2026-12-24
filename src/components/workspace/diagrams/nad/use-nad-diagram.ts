/**
 * Copyright (c) 2025, RTE (http://www.rte-france.com)
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

import type { UUID } from 'node:crypto';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import {
    ErrorMessageDescriptor,
    extractErrorMessageDescriptor,
    PARAM_LANGUAGE,
    ProblemDetailError,
    useDebounce,
} from '@gridsuite/commons-ui';
import { AppState } from '../../../../redux/reducer.type';
import { DiagramType, type DiagramSvg, NetworkAreaDiagram } from '../../../grid-layout/cards/diagrams/diagram.type';
import { fetchSvg, getNetworkAreaDiagramUrl } from '../../../../services/study';
import { getNadConfig, saveNadConfig } from '../../../../services/study/workspace';
import { mergePositions } from '../../../grid-layout/cards/diagrams/diagram-utils';
import type { DiagramConfig, DiagramConfigPosition } from '../../../../services/explore';
import { useDiagramNotifications } from '../common/use-diagram-notifications';
import { isNodeBuilt } from '../../../graph/util/model-functions';
import { selectNadConfigUuid, selectPanelEditMode } from '../../../../redux/slices/workspace-selectors';
import type { RootState } from '../../../../redux/store';
import { useDirectoryElementListener } from '../../../../hooks/use-directory-element-listener';
import { changedPositions, isLayoutOnlyChange, useNadEditHistory } from './nad-edit-history';
import { applyEdit, type NadEdit, NadEditType } from './nad-edits';
import {
    getActiveFilterUuid,
    getShownVoltageLevelIds,
    getSvgVoltageLevelIds,
    isFilterDeleted,
} from './nad-diagram-utils';

interface UseNadDiagramProps {
    panelId: UUID;
    studyUuid: UUID;
    currentNodeId: UUID;
    currentRootNetworkUuid: UUID;
    onNadReplaced: () => void;
}

const NAD_CONFIG_SAVE_DEBOUNCE_MS = 700;

const NODE_NOT_BUILT_ERROR: ErrorMessageDescriptor = { descriptor: { id: 'InvalidNode' } };

const isEmptyDiagramError = (error: unknown) =>
    error instanceof ProblemDetailError && error.businessErrorCode === 'diagram.noVoltageLevelFound';

const EMPTY_DIAGRAM: NetworkAreaDiagram = {
    type: DiagramType.NETWORK_AREA_DIAGRAM,
    nadConfigUuid: undefined,
    filterUuid: undefined,
    filterName: undefined,
    deletedFilterUuid: undefined,
    voltageLevelIds: [],
    voltageLevelToExpandIds: [],
    filterToAddUuid: undefined,
    positions: [],
    voltageLevelToOmitIds: [],
    svg: null,
    hasUnsavedEdits: false,
};

export const useNadDiagram = ({
    panelId,
    studyUuid,
    currentNodeId,
    currentRootNetworkUuid,
    onNadReplaced,
}: UseNadDiagramProps) => {
    const nadConfigUuid = useSelector((state: RootState) => selectNadConfigUuid(state, panelId));
    const isCurrentNodeBuilt = useSelector((state: AppState) => isNodeBuilt(state.currentTreeNode));
    const networkVisuParams = useSelector((state: AppState) => state.networkVisualizationsParameters);
    const language = useSelector((state: AppState) => state[PARAM_LANGUAGE]);
    const isEditMode = useSelector((state: RootState) => selectPanelEditMode(state, panelId));

    const [diagram, setDiagram] = useState(EMPTY_DIAGRAM);
    const [loading, setLoading] = useState(true);
    const [globalError, setGlobalError] = useState<ErrorMessageDescriptor | undefined>();

    const abortControllerRef = useRef<AbortController | undefined>(undefined);

    const diagramRef = useRef(diagram);

    const updateDiagram = useCallback((updates: Partial<NetworkAreaDiagram>) => {
        diagramRef.current = { ...diagramRef.current, ...updates };
        setDiagram(diagramRef.current);
    }, []);

    const { history, recordEdit, restoreState, clearHistory } = useNadEditHistory(isEditMode);

    const toNadConfig = useCallback((): DiagramConfig => {
        const { voltageLevelIds, voltageLevelToOmitIds, positions, filterUuid, filterName } = diagramRef.current;
        return { voltageLevelIds, voltageLevelToOmitIds, positions, filterUuid, filterName };
    }, []);

    const saveNad = useCallback(() => {
        const current = diagramRef.current;
        if (!current.nadConfigUuid || !current.hasUnsavedEdits) {
            return;
        }
        updateDiagram({ hasUnsavedEdits: false });
        saveNadConfig(studyUuid, current.nadConfigUuid, toNadConfig()).catch((error) =>
            console.error('Failed to save NAD config:', error)
        );
    }, [studyUuid, toNadConfig, updateDiagram]);

    const debounceSaveNad = useDebounce(saveNad, NAD_CONFIG_SAVE_DEBOUNCE_MS);

    const loadNadConfig = useCallback(
        async (uuid: UUID, signal: AbortSignal) => {
            if (diagramRef.current.nadConfigUuid) {
                onNadReplaced();
            }
            clearHistory();
            updateDiagram(EMPTY_DIAGRAM);
            const nadConfig = await getNadConfig(studyUuid, uuid);
            signal.throwIfAborted();
            updateDiagram({ ...nadConfig, nadConfigUuid: uuid });
        },
        [studyUuid, onNadReplaced, clearHistory, updateDiagram]
    );

    const processSvgData = useCallback(
        (svgData: DiagramSvg | null) => {
            const vlIdsFromSvg = getSvgVoltageLevelIds(svgData);

            console.info(`Number of voltage levels for NAD panel '${panelId}' : '${vlIdsFromSvg.length}'`);

            const current = diagramRef.current;
            const { voltageLevelIds, voltageLevelToOmitIds, positions } = current;
            updateDiagram({
                svg: svgData,
                // With an active filter, the diagram has no voltage levels of its own
                voltageLevelIds: getActiveFilterUuid(current)
                    ? voltageLevelIds
                    : [...new Set([...voltageLevelIds, ...vlIdsFromSvg])],
                voltageLevelToExpandIds: [],
                filterToAddUuid: undefined,
                voltageLevelToOmitIds: voltageLevelToOmitIds.filter((id) => !vlIdsFromSvg.includes(id)),
                positions: mergePositions(positions, svgData?.metadata ?? undefined),
            });
            debounceSaveNad();
        },
        [panelId, updateDiagram, debounceSaveNad]
    );

    const fetchDiagram = useCallback(() => {
        if (!nadConfigUuid || !networkVisuParams) {
            return;
        }

        // Abort any still pending fetch so its response can be ignored
        abortControllerRef.current?.abort();
        const abortController = new AbortController();
        abortControllerRef.current = abortController;
        const { signal } = abortController;

        setLoading(true);
        setGlobalError(undefined);

        const draw = async () => {
            if (diagramRef.current.nadConfigUuid !== nadConfigUuid) {
                await loadNadConfig(nadConfigUuid, signal);
            }

            if (!isCurrentNodeBuilt) {
                setGlobalError(NODE_NOT_BUILT_ERROR);
                return;
            }

            // Edits are saved after the svg, to save what the server adds, like the neighbours of an expanded voltage level
            debounceSaveNad.clear();

            const current = diagramRef.current;
            const body = {
                nadPositionsGenerationMode: networkVisuParams.networkAreaDiagramParameters.nadPositionsGenerationMode,
                voltageLevelIds: current.voltageLevelIds,
                voltageLevelToExpandIds: current.voltageLevelToExpandIds,
                voltageLevelToOmitIds: current.voltageLevelToOmitIds,
                positions: current.positions,
                filterUuid: getActiveFilterUuid(current) ?? current.filterToAddUuid,
                language,
            };
            const svgData = await fetchSvg(getNetworkAreaDiagramUrl(studyUuid, currentNodeId, currentRootNetworkUuid), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body),
                signal,
            });
            if (svgData) {
                processSvgData(svgData as DiagramSvg);
            } else {
                setGlobalError(NODE_NOT_BUILT_ERROR);
            }
        };

        draw()
            .catch((error) => {
                // A newer fetchDiagram call already aborted this one, so its response is no longer relevant
                if (signal.aborted) {
                    return;
                }
                if (isEmptyDiagramError(error)) {
                    // Not an error: an empty diagram, which can still be edited
                    processSvgData(null);
                } else {
                    setGlobalError(extractErrorMessageDescriptor(error, ''));
                }
            })
            .finally(() => {
                if (!signal.aborted) {
                    setLoading(false);
                }
            });
    }, [
        isCurrentNodeBuilt,
        language,
        studyUuid,
        currentNodeId,
        currentRootNetworkUuid,
        nadConfigUuid,
        networkVisuParams,
        loadNadConfig,
        processSvgData,
        debounceSaveNad,
    ]);

    // Fetch on mount, and whenever what the request is built from changes
    useEffect(() => {
        fetchDiagram();
    }, [fetchDiagram]);

    const reloadDiagram = useCallback(() => {
        updateDiagram({ nadConfigUuid: undefined });
        fetchDiagram();
    }, [updateDiagram, fetchDiagram]);

    useDiagramNotifications({
        currentRootNetworkUuid,
        onNotification: fetchDiagram,
        nadConfigUuid,
        onNadConfigUpdate: reloadDiagram,
    });

    const editDiagram = useCallback(
        (edit: NadEdit) => {
            const current = diagramRef.current;
            const updates = applyEdit(current, edit);
            if (!updates) {
                return;
            }
            recordEdit(current, edit);
            updateDiagram({ ...updates, hasUnsavedEdits: true });

            switch (edit.type) {
                case NadEditType.MOVE_NODE:
                case NadEditType.MOVE_LABEL:
                case NadEditType.REMOVE_FILTER:
                    // Already shown by the viewer
                    debounceSaveNad();
                    break;
                default:
                    fetchDiagram();
            }
        },
        [recordEdit, updateDiagram, debounceSaveNad, fetchDiagram]
    );

    // Returns the positions the viewer has to move nodes and labels to, none when the diagram is drawn again
    const restoreHistoryState = useCallback(
        (target: number): DiagramConfigPosition[] => {
            const current = diagramRef.current;
            const restored = restoreState(target, current);
            if (!restored) {
                return [];
            }
            updateDiagram({ ...restored, hasUnsavedEdits: true });

            if (isLayoutOnlyChange(current, restored)) {
                debounceSaveNad();
                return changedPositions(current.positions, restored.positions);
            }
            fetchDiagram();
            return [];
        },
        [restoreState, updateDiagram, debounceSaveNad, fetchDiagram]
    );

    // The filter stays, shown as deleted, until the user removes or changes it. The diagram becomes a list of the
    // voltage levels it showed, so the history restarts: its states have no list to go back to.
    const handleFilterDeleted = useCallback(() => {
        const current = diagramRef.current;
        if (isFilterDeleted(current)) {
            return;
        }
        clearHistory();
        updateDiagram({ deletedFilterUuid: current.filterUuid });
        if (current.svg) {
            // Already shown
            updateDiagram({ voltageLevelIds: getSvgVoltageLevelIds(current.svg), hasUnsavedEdits: true });
            debounceSaveNad();
        } else {
            // Nothing shown, its drawing failed or was empty: drawn again without the filter
            fetchDiagram();
        }
    }, [clearHistory, updateDiagram, debounceSaveNad, fetchDiagram]);

    // In filter mode, the diagram follows its filter in GridExplore
    useDirectoryElementListener(diagram.filterUuid, {
        onName: (filterName) => {
            if (filterName !== diagramRef.current.filterName) {
                updateDiagram({ filterName });
            }
        },
        onUpdate: fetchDiagram,
        onDelete: handleFilterDeleted,
    });

    const { svg, voltageLevelIds, filterUuid, deletedFilterUuid } = diagram;
    const shownVoltageLevelIds = useMemo(
        () => getShownVoltageLevelIds({ svg, voltageLevelIds, filterUuid, deletedFilterUuid }),
        [svg, voltageLevelIds, filterUuid, deletedFilterUuid]
    );

    return {
        diagram,
        shownVoltageLevelIds,
        isFilterDeleted: isFilterDeleted(diagram),
        hasHiddenVoltageLevels: diagram.voltageLevelToOmitIds.length > 0,
        loading,
        globalError,
        editDiagram,
        toNadConfig,
        editHistory: history,
        restoreHistoryState,
    };
};
