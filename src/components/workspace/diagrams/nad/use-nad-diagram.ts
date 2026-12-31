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
import { fetchNetworkAreaDiagram } from '../../../../services/study';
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
import { getShownVoltageLevelIds, getSvgVoltageLevelIds, isFilterDeleted, toNadConfig } from './nad-diagram-utils';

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
    filterUuid: undefined,
    filterName: undefined,
    voltageLevelIds: [],
    voltageLevelToExpandIds: [],
    filterToAddUuid: undefined,
    positions: [],
    voltageLevelToOmitIds: [],
    svg: null,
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
    const nadPositionsGenerationMode = useSelector(
        (state: AppState) =>
            state.networkVisualizationsParameters?.networkAreaDiagramParameters.nadPositionsGenerationMode
    );
    const language = useSelector((state: AppState) => state[PARAM_LANGUAGE]);
    const isEditMode = useSelector((state: RootState) => selectPanelEditMode(state, panelId));

    const [diagram, setDiagram] = useState(EMPTY_DIAGRAM);
    const [loading, setLoading] = useState(true);
    const [globalError, setGlobalError] = useState<ErrorMessageDescriptor | undefined>();

    const abortControllerRef = useRef<AbortController | undefined>(undefined);

    const diagramRef = useRef(diagram);

    // The NAD config on the server, as last loaded or saved
    const savedNadRef = useRef<{ uuid: UUID; config: DiagramConfig } | undefined>(undefined);

    const updateDiagram = useCallback((updates: Partial<NetworkAreaDiagram>) => {
        diagramRef.current = { ...diagramRef.current, ...updates };
        setDiagram(diagramRef.current);
    }, []);

    const { history, recordEdit, restoreState, clearHistory } = useNadEditHistory(isEditMode);

    const getCurrentNadConfig = useCallback(() => toNadConfig(diagramRef.current), []);

    const saveNad = useCallback(() => {
        if (!savedNadRef.current) {
            return;
        }
        const { uuid } = savedNadRef.current;
        const config = getCurrentNadConfig();
        savedNadRef.current = { uuid, config };
        saveNadConfig(studyUuid, uuid, config).catch((error) => console.error('Failed to save NAD config:', error));
    }, [studyUuid, getCurrentNadConfig]);

    const debounceSaveNad = useDebounce(saveNad, NAD_CONFIG_SAVE_DEBOUNCE_MS);

    const loadNadConfig = useCallback(
        async (uuid: UUID, signal: AbortSignal) => {
            if (savedNadRef.current?.uuid === uuid) {
                return;
            }
            // Reset the view only when another NAD replaces this one, not on a reload
            if (savedNadRef.current) {
                onNadReplaced();
            }
            debounceSaveNad.clear();
            clearHistory();
            savedNadRef.current = undefined;
            updateDiagram(EMPTY_DIAGRAM);
            const config = await getNadConfig(studyUuid, uuid, signal);
            savedNadRef.current = { uuid, config };
            updateDiagram(config);
        },
        [studyUuid, onNadReplaced, debounceSaveNad, clearHistory, updateDiagram]
    );

    const processSvgData = useCallback(
        (svgData: DiagramSvg | null) => {
            const vlIdsFromSvg = getSvgVoltageLevelIds(svgData);

            console.info(`Number of voltage levels for NAD panel '${panelId}' : '${vlIdsFromSvg.length}'`);

            const { filterUuid, voltageLevelIds, voltageLevelToOmitIds, positions } = diagramRef.current;
            updateDiagram({
                svg: svgData,
                // With a filter, the diagram has no voltage levels of its own
                voltageLevelIds: filterUuid ? voltageLevelIds : [...new Set([...voltageLevelIds, ...vlIdsFromSvg])],
                voltageLevelToExpandIds: [],
                filterToAddUuid: undefined,
                voltageLevelToOmitIds: voltageLevelToOmitIds.filter((id) => !vlIdsFromSvg.includes(id)),
                positions: mergePositions(positions, svgData?.metadata ?? undefined),
            });

            // Edits are saved once drawn, to save what the server adds, like the neighbours of an expanded voltage level
            if (savedNadRef.current && !isLayoutOnlyChange(savedNadRef.current.config, diagramRef.current)) {
                debounceSaveNad();
            }
        },
        [panelId, updateDiagram, debounceSaveNad]
    );

    const fetchDiagram = useCallback(() => {
        if (!nadConfigUuid || !nadPositionsGenerationMode) {
            return;
        }

        // Abort any still pending fetch so its response can be ignored
        abortControllerRef.current?.abort();

        if (!isCurrentNodeBuilt) {
            setGlobalError(NODE_NOT_BUILT_ERROR);
            setLoading(false);
            return;
        }

        const abortController = new AbortController();
        abortControllerRef.current = abortController;
        const { signal } = abortController;

        setLoading(true);
        setGlobalError(undefined);

        loadNadConfig(nadConfigUuid, signal)
            .then(() => {
                const current = diagramRef.current;
                return fetchNetworkAreaDiagram(
                    studyUuid,
                    currentNodeId,
                    currentRootNetworkUuid,
                    {
                        nadPositionsGenerationMode,
                        voltageLevelIds: current.voltageLevelIds,
                        voltageLevelToExpandIds: current.voltageLevelToExpandIds,
                        voltageLevelToOmitIds: current.voltageLevelToOmitIds,
                        positions: current.positions,
                        filterUuid: current.filterUuid ?? current.filterToAddUuid,
                        language,
                    },
                    signal
                );
            })
            .then((svgData) => {
                if (svgData) {
                    processSvgData(svgData);
                } else {
                    setGlobalError(NODE_NOT_BUILT_ERROR);
                }
            })
            .catch((error) => {
                // A newer fetchDiagram call already aborted this request, so its response is no longer relevant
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
        nadPositionsGenerationMode,
        loadNadConfig,
        processSvgData,
    ]);

    // Fetch on mount, and whenever what the request is built from changes
    useEffect(() => {
        fetchDiagram();
    }, [fetchDiagram]);

    const reloadDiagram = useCallback(() => {
        // Clear the saved config, so that fetchDiagram loads it from the server again
        savedNadRef.current = undefined;
        fetchDiagram();
    }, [fetchDiagram]);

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
            updateDiagram(updates);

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
            updateDiagram(restored);

            if (isLayoutOnlyChange(current, restored)) {
                debounceSaveNad();
                return changedPositions(current.positions, restored.positions);
            }
            fetchDiagram();
            return [];
        },
        [restoreState, updateDiagram, debounceSaveNad, fetchDiagram]
    );

    // The diagram keeps the voltage levels it showed, as a plain list. The filter name stays, shown as deleted, until
    // the user removes or changes it. The history is cleared: its states rely on the deleted filter.
    const handleFilterDeleted = useCallback(() => {
        const current = diagramRef.current;
        clearHistory();
        updateDiagram({
            filterUuid: undefined,
            filterName: current.filterName ?? '',
            voltageLevelIds: getShownVoltageLevelIds(current),
        });
        if (current.svg) {
            // Saved now, in case the redraw fails or the node is not built
            debounceSaveNad();
        }
        fetchDiagram();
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

    const { svg, voltageLevelIds, filterUuid } = diagram;
    const shownVoltageLevelIds = useMemo(
        () => getShownVoltageLevelIds({ svg, voltageLevelIds, filterUuid }),
        [svg, voltageLevelIds, filterUuid]
    );

    return {
        diagram,
        shownVoltageLevelIds,
        isFilterDeleted: isFilterDeleted(diagram),
        hasHiddenVoltageLevels: diagram.voltageLevelToOmitIds.length > 0,
        loading,
        globalError,
        editDiagram,
        getCurrentNadConfig,
        editHistory: history,
        restoreHistoryState,
    };
};
