/**
 * Copyright (c) 2025, RTE (http://www.rte-france.com)
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

import { useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import type { UUID } from 'node:crypto';
import { deletePanels as deletePanelsRedux, updatePanels } from '../../../redux/slices/workspace-slice';
import {
    selectActiveWorkspaceId,
    selectAssociatedPanels,
    selectExistingSLD,
    selectFocusedPanelId,
    selectPanel,
    selectPanelByType,
    selectPanels,
} from '../../../redux/slices/workspace-selectors';
import type { NADPanel, PanelState, SpreadsheetPanel } from '../types/workspace.types';
import { PanelType } from '../types/workspace.types';
import { type AppDispatch, store } from '../../../redux/store';
import { EquipmentType, snackWithFallback, useSnackMessage } from '@gridsuite/commons-ui';
import { AppState } from 'redux/reducer.type';
import {
    createNADPanel,
    createPanelBase,
    createSLDPanel,
    getDefaultAssociatedSldPositionAndSize,
    isNADPanel,
    isSLDVoltageLevelPanel,
    updateNavigationHistory,
} from './workspace-panel-utils';
import { getPanelConfig } from '../constants/workspace.constants';
import { panelBackendManager } from '../utils/panel-backend-manager';
import { getPanels, updatePanels as updatePanelsOnBackend } from '../../../services/study/workspace';
import { type DiagramConfig, getDiagramConfig } from '../../../services/explore';
import {
    deleteLocalStoragePanelStates,
    saveLocalStoragePanelZIndex,
    saveLocalStoragePanelsZIndex,
} from '../../../redux/session-storage/workspace-local-storage';

// compute the next available zIndex value
const getNextZIndex = (panels: PanelState[]): number => {
    return Math.max(0, ...panels.map((p) => p.zIndex ?? 0)) + 1;
};

type NadSource = { diagramConfigUuid: UUID } | Partial<DiagramConfig>;

export const useWorkspacePanelActions = () => {
    const dispatch = useDispatch<AppDispatch>();
    const { snackError } = useSnackMessage();
    const studyUuid = useSelector((state: AppState) => state.studyUuid);
    const workspaceId = useSelector(selectActiveWorkspaceId);

    // Core helpers
    const savePanels = useCallback(
        (panels: PanelState[], syncToBackend = true) => {
            dispatch(updatePanels(panels));
            if (syncToBackend && workspaceId) {
                panelBackendManager.debounceUpdate(studyUuid as UUID, workspaceId, panels);
            }
        },
        [dispatch, studyUuid, workspaceId]
    );

    const deletePanels = useCallback(
        (panelIds: UUID[]) => {
            dispatch(deletePanelsRedux(panelIds));
            if (workspaceId) {
                panelBackendManager.debounceDelete(studyUuid as UUID, workspaceId, panelIds);
                deleteLocalStoragePanelStates(studyUuid as UUID, workspaceId, panelIds);
            }
        },
        [dispatch, studyUuid, workspaceId]
    );

    const focusPanel = useCallback(
        (panelId: UUID) => {
            const state = store.getState();
            const panel = selectPanel(state, panelId);
            if (panel) {
                const allPanels = selectPanels(state);
                const nextZ = getNextZIndex(allPanels);
                const syncToBackend = panel.minimized === true;
                savePanels([{ ...panel, minimized: false, zIndex: nextZ }], syncToBackend);
                if (studyUuid && workspaceId) {
                    saveLocalStoragePanelZIndex(studyUuid, workspaceId, panel.id, panel.type, nextZ);
                }
            }
        },
        [savePanels, studyUuid, workspaceId]
    );

    const saveAndFocusPanel = useCallback(
        (panel: PanelState, syncToBackend = true) => {
            const allPanels = selectPanels(store.getState());
            const nextZ = getNextZIndex(allPanels);
            savePanels([{ ...panel, minimized: false, zIndex: nextZ }], syncToBackend);
            if (studyUuid && workspaceId) {
                saveLocalStoragePanelZIndex(studyUuid, workspaceId, panel.id, panel.type, nextZ);
            }
        },
        [savePanels, studyUuid, workspaceId]
    );

    const deletePanel = useCallback(
        (panelId: UUID) => {
            const state = store.getState();
            const panel = selectPanel(state, panelId);
            if (!panel) return;
            const toDelete = [panelId];
            // If deleting NAD, also delete associated SLDs
            if (panel.type === PanelType.NAD) {
                toDelete.push(...selectAssociatedPanels(state, panelId).map((p) => p.id));
            }
            deletePanels(toDelete);
        },
        [deletePanels]
    );

    // Simple panel property toggles
    const minimizePanel = useCallback(
        (panelId: UUID) => {
            const panel = selectPanel(store.getState(), panelId);
            if (!panel) return;
            savePanels([{ ...panel, minimized: !panel.minimized }]);
        },
        [savePanels]
    );

    const pinPanel = useCallback(
        (panelId: UUID) => {
            const panel = selectPanel(store.getState(), panelId);
            if (!panel) return;
            savePanels([{ ...panel, pinned: !panel.pinned }]);
        },
        [savePanels]
    );

    const maximizePanel = useCallback(
        (panelId: UUID) => {
            const panel = selectPanel(store.getState(), panelId);
            if (!panel) return;

            const updated = panel.maximized
                ? {
                      ...panel,
                      maximized: false,
                      position: panel.restorePosition || panel.position,
                      size: panel.restoreSize || panel.size,
                      restorePosition: undefined,
                      restoreSize: undefined,
                  }
                : {
                      ...panel,
                      maximized: true,
                      restorePosition: panel.position,
                      restoreSize: panel.size,
                  };

            savePanels([updated]);
        },
        [savePanels]
    );

    const updatePanelGeometry = useCallback(
        (
            panelId: UUID,
            updates: {
                position?: { x: number; y: number };
                size?: { width: number; height: number };
            },
            syncToBackend = true
        ) => {
            const panel = selectPanel(store.getState(), panelId);
            if (!panel) return;

            // Check if anything actually changed
            const positionChanged =
                updates.position &&
                (panel.position.x !== updates.position.x || panel.position.y !== updates.position.y);
            const sizeChanged =
                updates.size && (panel.size.width !== updates.size.width || panel.size.height !== updates.size.height);

            if (positionChanged || sizeChanged) {
                savePanels([{ ...panel, ...updates }], syncToBackend);
            }
        },
        [savePanels]
    );

    const openToolPanel = useCallback(
        (panelType: PanelType) => {
            const state = store.getState();
            const focusedPanelId = selectFocusedPanelId(state);
            const existing = selectPanelByType(state, panelType);

            if (existing) {
                if (focusedPanelId === existing.id && !existing.minimized) {
                    minimizePanel(existing.id);
                } else {
                    focusPanel(existing.id);
                }
            } else {
                const config = getPanelConfig(panelType);
                saveAndFocusPanel({
                    ...createPanelBase(panelType),
                    type: panelType,
                    title: config.title,
                } as PanelState);
            }
        },
        [saveAndFocusPanel, minimizePanel, focusPanel]
    );

    // SLD operations
    const openSLD = useCallback(
        ({
            equipmentId,
            panelType,
        }: {
            equipmentId: string;
            panelType: PanelType.SLD_VOLTAGE_LEVEL | PanelType.SLD_SUBSTATION;
        }) => {
            const existing = selectExistingSLD(store.getState(), equipmentId);
            if (existing) {
                focusPanel(existing.id);
            } else {
                saveAndFocusPanel(createSLDPanel({ panelType, equipmentId }));
            }
        },
        [focusPanel, saveAndFocusPanel]
    );

    const navigateSLD = useCallback(
        ({
            panelId,
            voltageLevelId,
            skipHistory = false,
        }: {
            panelId: UUID;
            voltageLevelId: string;
            skipHistory?: boolean;
        }) => {
            const panel = selectPanel(store.getState(), panelId);
            if (!panel || !isSLDVoltageLevelPanel(panel)) return;

            savePanels([
                {
                    ...panel,
                    equipmentId: voltageLevelId,
                    title: voltageLevelId,
                    navigationHistory: updateNavigationHistory(panel, voltageLevelId, skipHistory),
                },
            ]);
        },
        [savePanels]
    );

    const associateVoltageLevelWithNad = useCallback(
        ({ voltageLevelId, nadPanelId }: { voltageLevelId: string; nadPanelId: UUID }) => {
            const state = store.getState();
            const associatedPanels = selectAssociatedPanels(state, nadPanelId);
            const existingPanel = associatedPanels.find((p) => p.equipmentId === voltageLevelId);

            if (existingPanel) {
                focusPanel(existingPanel.id);
            } else {
                const defaults = getDefaultAssociatedSldPositionAndSize();
                const newPanel = createSLDPanel({
                    panelType: PanelType.SLD_VOLTAGE_LEVEL,
                    equipmentId: voltageLevelId,
                    parentNadPanelId: nadPanelId,
                    position: defaults.position,
                    size: defaults.size,
                });
                saveAndFocusPanel(newPanel);
            }
        },
        [focusPanel, saveAndFocusPanel]
    );

    const associateSldToNad = useCallback(
        ({ sldPanelId, nadPanelId }: { sldPanelId: UUID; nadPanelId: UUID }) => {
            const panel = selectPanel(store.getState(), sldPanelId);
            if (!panel || !isSLDVoltageLevelPanel(panel)) return;

            const posAndSize = getDefaultAssociatedSldPositionAndSize();
            savePanels([{ ...panel, ...posAndSize, parentNadPanelId: nadPanelId }]);
            focusPanel(nadPanelId);
        },
        [savePanels, focusPanel]
    );

    const dissociateSldFromNad = useCallback(
        (sldPanelId: UUID) => {
            const panel = selectPanel(store.getState(), sldPanelId);
            if (!panel || !isSLDVoltageLevelPanel(panel)) return;

            savePanels([{ ...panel, parentNadPanelId: undefined }]);
            focusPanel(sldPanelId);
        },
        [savePanels, focusPanel]
    );

    // NAD operations
    const showNAD = useCallback(
        (panel: NADPanel, source: NadSource, onShown?: () => void) => {
            if (!studyUuid || !workspaceId) return;
            const show = async () => {
                const nadConfig =
                    'diagramConfigUuid' in source ? await getDiagramConfig(source.diagramConfigUuid) : source;
                await updatePanelsOnBackend(studyUuid, workspaceId, [{ ...panel, nadConfig }]);
                // Read again for the NAD config id given by the backend
                const [savedPanel] = await getPanels(studyUuid, workspaceId, [panel.id]);
                saveAndFocusPanel(savedPanel, false);
                onShown?.();
            };
            show().catch((error) =>
                snackWithFallback(snackError, error, {
                    headerId: 'diagramConfigLoadError',
                    headerValues: { item: panel.title },
                })
            );
        },
        [studyUuid, workspaceId, saveAndFocusPanel, snackError]
    );

    const openNAD = useCallback(
        ({ title, source }: { title?: string; source: NadSource }) => showNAD(createNADPanel({ title }), source),
        [showNAD]
    );

    const replaceNAD = useCallback(
        ({
            panelId,
            title,
            source,
            onReplaced,
        }: {
            panelId: UUID;
            title: string;
            source: NadSource;
            onReplaced: () => void;
        }) => {
            const panel = selectPanel(store.getState(), panelId);
            if (!panel || !isNADPanel(panel)) return;

            showNAD({ ...panel, title }, source, onReplaced);
        },
        [showNAD]
    );

    const setPanelEditMode = useCallback(
        ({ panelId, editMode }: { panelId: UUID; editMode: boolean }) => {
            const panel = selectPanel(store.getState(), panelId);
            if (!panel || !!panel.editMode === editMode) return;
            // Transient UI state - don't sync to backend
            savePanels([{ ...panel, editMode }], false);
        },
        [savePanels]
    );

    const setPanelFocusMode = useCallback(
        ({ panelId, focusMode }: { panelId: UUID; focusMode: boolean }) => {
            const panel = selectPanel(store.getState(), panelId);
            if (!panel || !!panel.focusMode === focusMode) return;
            // Transient UI state - don't sync to backend
            savePanels([{ ...panel, focusMode }], false);
        },
        [savePanels]
    );

    const addToNadNavigationHistory = useCallback(
        ({ panelId, voltageLevelId }: { panelId: UUID; voltageLevelId: string }) => {
            const panel = selectPanel(store.getState(), panelId);
            if (!panel || !isNADPanel(panel)) return;

            const currentHistory = panel.navigationHistory || [];
            savePanels([{ ...panel, navigationHistory: [...currentHistory, voltageLevelId] }]);
        },
        [savePanels]
    );

    const createNadAndAssociateSld = useCallback(
        ({
            sldPanelId,
            voltageLevelId,
            voltageLevelName,
        }: {
            sldPanelId: UUID;
            voltageLevelId: string;
            voltageLevelName?: string;
        }) => {
            const sldPanel = selectPanel(store.getState(), sldPanelId);
            if (!sldPanel || !isSLDVoltageLevelPanel(sldPanel)) return;

            const newNadPanel = createNADPanel({
                title: voltageLevelName,
                position: sldPanel.position,
                size: sldPanel.size,
            });
            showNAD(newNadPanel, { voltageLevelIds: [voltageLevelId] }, () =>
                associateSldToNad({ sldPanelId, nadPanelId: newNadPanel.id })
            );
        },
        [showNAD, associateSldToNad]
    );

    // Associated SLD operations
    const hideAssociatedSlds = useCallback(
        (nadPanelId: UUID) => {
            const panels = selectAssociatedPanels(store.getState(), nadPanelId).filter((p) => !p.minimized);
            if (panels.length > 0) {
                savePanels(panels.map((p) => ({ ...p, minimized: true })));
            }
        },
        [savePanels]
    );

    const showAssociatedSlds = useCallback(
        (nadPanelId: UUID) => {
            const state = store.getState();
            const minimizedPanels = selectAssociatedPanels(state, nadPanelId).filter((p) => p.minimized);
            if (minimizedPanels.length > 0) {
                const allPanels = selectPanels(state);
                let nextZ = getNextZIndex(allPanels);
                const panelsWithZIndex = minimizedPanels.map((p) => ({
                    ...p,
                    minimized: false,
                    zIndex: nextZ++,
                }));
                savePanels(panelsWithZIndex);
                if (studyUuid && workspaceId) {
                    saveLocalStoragePanelsZIndex(studyUuid, workspaceId, panelsWithZIndex);
                }
            }
        },
        [savePanels, studyUuid, workspaceId]
    );

    // Spreadsheet operations
    const showInSpreadsheet = useCallback(
        ({ equipmentId, equipmentType }: { equipmentId: string; equipmentType: EquipmentType }) => {
            const existing = selectPanelByType(store.getState(), PanelType.SPREADSHEET) as SpreadsheetPanel | undefined;
            // Transient UI state - don't sync to backend
            saveAndFocusPanel(
                existing
                    ? {
                          ...existing,
                          targetEquipmentId: equipmentId,
                          targetEquipmentType: equipmentType,
                          minimized: false,
                      }
                    : {
                          ...createPanelBase(PanelType.SPREADSHEET),
                          type: PanelType.SPREADSHEET,
                          title: 'Spreadsheet',
                          targetEquipmentId: equipmentId,
                          targetEquipmentType: equipmentType,
                      },
                false
            );
        },
        [saveAndFocusPanel]
    );

    const clearTargetEquipment = useCallback(
        (panelId: UUID) => {
            const panel = selectPanel(store.getState(), panelId);
            if (panel?.type !== PanelType.SPREADSHEET) return;

            // Transient UI state - don't sync to backend
            savePanels([{ ...panel, targetEquipmentId: undefined, targetEquipmentType: undefined }], false);
        },
        [savePanels]
    );

    return {
        minimizePanel,
        pinPanel,
        maximizePanel,
        updatePanelGeometry,
        hideAssociatedSlds,
        showAssociatedSlds,
        deletePanel,
        deletePanels,
        openSLD,
        navigateSLD,
        associateVoltageLevelWithNad,
        associateSldToNad,
        dissociateSldFromNad,
        replaceNAD,
        setPanelEditMode,
        setPanelFocusMode,
        addToNadNavigationHistory,
        createNadAndAssociateSld,
        openToolPanel,
        openNAD,
        focusPanel,
        showInSpreadsheet,
        clearTargetEquipment,
    };
};
