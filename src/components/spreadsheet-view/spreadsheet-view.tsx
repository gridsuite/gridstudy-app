/**
 * Copyright (c) 2021, RTE (http://www.rte-france.com)
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

import { FunctionComponent, useCallback, useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import { Alert, Paper } from '@mui/material';
import SpreadsheetTabs from './spreadsheet-tabs/spreadsheet-tabs';
import { AppState } from '../../redux/reducer.type';
import type { RootState } from '../../redux/store';
import { selectPanelTargetEquipment } from '../../redux/slices/workspace-selectors';
import { SpreadsheetCollectionDto, SpreadsheetEquipmentType } from './types/spreadsheet.type';
import { CurrentTreeNode } from '../graph/tree-node.type';
import type { UUID } from 'node:crypto';
import { useNodeAliases } from './hooks/use-node-aliases';
import TabPanelLazy from 'components/results/common/tab-panel-lazy';
import { Spreadsheet } from './spreadsheet/spreadsheet';
import { FormattedMessage, useIntl } from 'react-intl';
import { getSpreadsheetConfigCollection, setSpreadsheetConfigCollection } from 'services/study/study-config';
import { initTableDefinitions, setActiveSpreadsheetTab } from 'redux/actions';
import { type MuiStyles, PopupConfirmationDialog, snackWithFallback, useSnackMessage } from '@gridsuite/commons-ui';
import { processSpreadsheetsCollectionData } from './add-spreadsheet/dialogs/add-spreadsheet-utils';
import { getActiveSpreadsheetTab, saveActiveSpreadsheetTab } from '../../redux/session-storage/active-spreadsheet-tab';

const styles = {
    invalidNode: {
        position: 'absolute',
        top: '30%',
        left: '43%',
    },
} as const satisfies MuiStyles;

interface SpreadsheetViewProps {
    panelId: UUID;
    currentNode: CurrentTreeNode;
    disabled: boolean;
}

export const SpreadsheetView: FunctionComponent<SpreadsheetViewProps> = ({ panelId, currentNode, disabled }) => {
    const dispatch = useDispatch();
    const intl = useIntl();
    const { snackError } = useSnackMessage();

    const { nodeAliases, resetNodeAliases } = useNodeAliases();

    const tablesDefinitions = useSelector((state: AppState) => state.tables.definitions);
    const activeSpreadsheetTabUuid = useSelector((state: AppState) => state.tables.activeTabUuid);
    const studyUuid = useSelector((state: AppState) => state.studyUuid);

    // Get target equipment from panel
    const targetEquipment = useSelector((state: RootState) => selectPanelTargetEquipment(state, panelId));
    const targetEquipmentId = targetEquipment?.targetEquipmentId;
    const targetEquipmentType = targetEquipment?.targetEquipmentType;

    const [resetConfirmationDialogOpen, setResetConfirmationDialogOpen] = useState(false);
    const restoredStudyUuidRef = useRef<UUID | null>(null);

    const handleSwitchTab = useCallback(
        (tabUuid: UUID) => {
            dispatch(setActiveSpreadsheetTab(tabUuid));
            if (studyUuid) {
                saveActiveSpreadsheetTab(studyUuid, tabUuid);
            }
        },
        [dispatch, studyUuid]
    );

    // Handle tab switching when equipment target changes
    useEffect(() => {
        const activeTab = tablesDefinitions.find((def) => def.uuid === activeSpreadsheetTabUuid);

        if (!studyUuid) {
            restoredStudyUuidRef.current = null;
        } else if (tablesDefinitions.length > 0 && restoredStudyUuidRef.current !== studyUuid) {
            const savedTabUuid = getActiveSpreadsheetTab(studyUuid);
            const savedTab = tablesDefinitions.find((def) => def.uuid === savedTabUuid);
            // If the saved tab is not found, the definitions may still be those of the previous study: retry later
            if (!savedTabUuid || savedTab) {
                restoredStudyUuidRef.current = studyUuid;
            }
            const targetType = targetEquipmentType as unknown as SpreadsheetEquipmentType;
            const savedTabMatchesTarget = !targetEquipmentId || !targetEquipmentType || savedTab?.type === targetType;
            if (savedTab && activeTab?.uuid !== savedTab.uuid && savedTabMatchesTarget) {
                handleSwitchTab(savedTab.uuid);
                return;
            }
        }

        if (targetEquipmentId && targetEquipmentType) {
            const targetType = targetEquipmentType as unknown as SpreadsheetEquipmentType;
            const matchingTabs = tablesDefinitions.filter((def) => def.type === targetType);

            if (matchingTabs.length > 0) {
                if (!activeTab || activeTab.type !== targetType) {
                    handleSwitchTab(matchingTabs[0].uuid);
                }
                return;
            }
        }
    }, [
        targetEquipmentId,
        targetEquipmentType,
        tablesDefinitions,
        activeSpreadsheetTabUuid,
        studyUuid,
        handleSwitchTab,
    ]);

    const getStudySpreadsheetConfigCollection = useCallback(() => {
        if (!studyUuid) {
            return;
        }

        getSpreadsheetConfigCollection(studyUuid).then((collectionData: SpreadsheetCollectionDto) => {
            const { tablesFilters, tableGlobalFilters, tableDefinitions } =
                processSpreadsheetsCollectionData(collectionData);
            dispatch(initTableDefinitions(collectionData.id, tableDefinitions, tablesFilters, tableGlobalFilters));
            resetNodeAliases(false, collectionData.nodeAliases);
        });
    }, [studyUuid, dispatch, resetNodeAliases]);

    // Reset the collection to the default one defined in the user profile
    const resetSpreadsheetCollection = useCallback(() => {
        if (!studyUuid) {
            return;
        }

        setSpreadsheetConfigCollection(studyUuid)
            .then(() => {
                getStudySpreadsheetConfigCollection();
            })
            .catch((error) => {
                snackWithFallback(snackError, error, {
                    headerId: 'spreadsheet/reset_spreadsheet_collection/error_resetting_collection',
                });
            });
        setResetConfirmationDialogOpen(false);
    }, [studyUuid, getStudySpreadsheetConfigCollection, snackError]);

    const handleResetCollectionClick = useCallback(() => {
        if (tablesDefinitions.length > 0) {
            setResetConfirmationDialogOpen(true);
        } else {
            // reset the collection directly if no tables exist
            resetSpreadsheetCollection();
        }
    }, [tablesDefinitions, resetSpreadsheetCollection]);

    return (
        <Paper style={{ display: 'flex', flexDirection: 'column', flexGrow: 1, height: '100%' }}>
            <SpreadsheetTabs
                disabled={disabled}
                selectedTabUuid={activeSpreadsheetTabUuid}
                handleSwitchTab={handleSwitchTab}
                handleResetCollectionClick={handleResetCollectionClick}
            />

            {tablesDefinitions.length === 0 ? (
                <Alert sx={styles.invalidNode} severity="warning">
                    <FormattedMessage id={'NoSpreadsheets'} />
                </Alert>
            ) : (
                nodeAliases &&
                tablesDefinitions.map((tabDef) => {
                    const isActive = activeSpreadsheetTabUuid === tabDef.uuid;
                    return (
                        <TabPanelLazy key={tabDef.uuid} selected={isActive}>
                            <Paper
                                style={{
                                    display: 'flex',
                                    flexDirection: 'column',
                                    flexGrow: 1,
                                }}
                            >
                                <Spreadsheet
                                    panelId={panelId}
                                    currentNode={currentNode}
                                    tableDefinition={tabDef}
                                    disabled={disabled}
                                    active={isActive}
                                />
                            </Paper>
                        </TabPanelLazy>
                    );
                })
            )}
            {resetConfirmationDialogOpen && (
                <PopupConfirmationDialog
                    message={intl.formatMessage({
                        id: 'spreadsheet/create_new_spreadsheet/replace_collection_confirmation',
                    })}
                    isTranslationNeeded={false}
                    openConfirmationPopup={resetConfirmationDialogOpen}
                    setOpenConfirmationPopup={setResetConfirmationDialogOpen}
                    handlePopupConfirmation={resetSpreadsheetCollection}
                />
            )}
        </Paper>
    );
};
