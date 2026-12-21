/**
 * Copyright (c) 2025, RTE (http://www.rte-france.com)
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

import { useCallback, useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import Box from '@mui/material/Box';
import Divider from '@mui/material/Divider';
import {
    ArrowsOutputIcon,
    CsvPicker,
    DirectoryItemSelector,
    ElementSaveDialog,
    ElementType,
    type EquipmentInfos,
    EquipmentType,
    getCsvDelimiter,
    type IElementCreationDialog,
    type IElementUpdateDialog,
    isFieldTypeOk,
    type MuiStyles,
    TABULAR_BOOLEAN,
    TABULAR_NUMBER,
    transformIfFrenchNumber,
    type TreeViewFinderNodeProps,
    useSnackMessage,
} from '@gridsuite/commons-ui';
import type { ParseConfig, ParseResult } from 'papaparse';
import IconButton from '@mui/material/IconButton';
import UploadIcon from '@mui/icons-material/Upload';
import SaveIcon from '@mui/icons-material/Save';
import SearchIcon from '@mui/icons-material/Search';
import AddLocationAltOutlinedIcon from '@mui/icons-material/AddLocationAltOutlined';
import FilterAltIcon from '@mui/icons-material/FilterAlt';
import GetAppIcon from '@mui/icons-material/GetApp';
import { FormControlLabel, Switch, type Theme, Tooltip } from '@mui/material';
import { AppState } from 'redux/reducer.type';
import { FormattedMessage, useIntl } from 'react-intl';
import type { UUID } from 'node:crypto';
import { AddLocationOutlined, UploadFile } from '@mui/icons-material';
import EquipmentSearchDialog from 'components/dialogs/equipment-search-dialog';
import TooltipIconButton from 'components/common/tooltip-icon-button';
import { useCSVDownloader } from 'react-papaparse';
import {
    DIAGRAM_CONFIG_POSITION_COLUMNS,
    DIAGRAM_CONFIG_POSITION_FIELDS,
    DiagramConfigPosition,
} from 'services/explore';
import { fetchNetworkElementInfos } from 'services/study/network';
import { EQUIPMENT_INFOS_TYPES } from 'components/utils/equipment-types';
import VoltageLevelSearchMenu from './voltage-level-search-menu';
import UndoRedoButtons from './undo-redo-buttons';
import FilterChip from './filter-chip';
import type { NadHistory } from 'components/workspace/diagrams/nad/nad-edit-history';
import { type NadEdit, NadEditType } from 'components/workspace/diagrams/nad/nad-edits';

const getControlsBackgroundColor = (theme: Theme) =>
    theme.palette.mode === 'light' ? theme.palette.grey[100] : theme.palette.background.default;

const styles = {
    actionIcon: (theme) => ({
        width: theme.spacing(3),
        height: theme.spacing(3),
    }),
    panel: (theme) => ({
        backgroundColor: getControlsBackgroundColor(theme),
        borderRadius: theme.spacing(1),
        padding: theme.spacing(0.5),
        display: 'block',
        position: 'absolute',
        top: theme.spacing(1),
        left: theme.spacing(1),
    }),
    icon: {
        fontSize: 'medium',
    },

    editModeSwitch: (theme) => ({
        position: 'absolute',
        top: theme.spacing(1),
        right: theme.spacing(1),
        height: theme.spacing(4),
        margin: 0,
        paddingLeft: theme.spacing(1),
        borderRadius: theme.spacing(1),
        backgroundColor: getControlsBackgroundColor(theme),
        '& .MuiFormControlLabel-label': {
            fontSize: theme.typography.body2.fontSize,
        },
    }),
    divider: {
        margin: '2px 4px',
    },
} as const satisfies MuiStyles;

interface DiagramControlsProps {
    onSave?: (data: IElementCreationDialog) => void;
    onUpdate?: (data: IElementUpdateDialog) => void;
    onLoad?: (elementUuid: UUID, elementType: ElementType, elementName: string) => void;
    onImportPositions?: (positions: DiagramConfigPosition[]) => void;
    getPositions: () => DiagramConfigPosition[];
    panelTitle?: string;
    isEditNadMode: boolean;
    onToggleEditNadMode?: (isEditMode: boolean) => void;
    onEdit: (edit: NadEdit) => void;
    isDiagramLoading?: boolean;
    filterUuid?: UUID;
    filterName?: string;
    isFilterDeleted: boolean;
    hasHiddenVoltageLevels: boolean;
    shownVoltageLevelIds?: string[];
    onFocusVoltageLevel?: (vlId: string) => void;
    onOpenVoltageLevel?: (vlId: string) => void;
    editHistory: NadHistory;
    onRestoreHistoryState: (target: number) => void;
}

const DiagramControls: React.FC<DiagramControlsProps> = ({
    onSave,
    onUpdate,
    onLoad,
    onImportPositions,
    getPositions,
    panelTitle,
    isEditNadMode,
    onToggleEditNadMode,
    onEdit,
    isDiagramLoading,
    filterUuid,
    filterName = '',
    isFilterDeleted,
    hasHiddenVoltageLevels,
    shownVoltageLevelIds,
    onFocusVoltageLevel,
    onOpenVoltageLevel,
    editHistory,
    onRestoreHistoryState,
}) => {
    const intl = useIntl();
    // A deleted filter keeps the filter mode actions until the user removes or changes it
    const isFilterMode = !!filterUuid;
    const [isSaveDialogOpen, setIsSaveDialogOpen] = useState(false);
    const [isLoadSelectorOpen, setIsLoadSelectorOpen] = useState(false);
    const [filterSelectorEdit, setFilterSelectorEdit] = useState<
        NadEditType.ADD_FROM_FILTER | NadEditType.APPLY_FILTER
    >();
    // The selector only takes a new array as its selection, so one is made each time it opens
    const filterSelection = useMemo(
        () =>
            filterSelectorEdit === NadEditType.APPLY_FILTER && filterUuid && !isFilterDeleted
                ? [filterUuid]
                : undefined,
        [filterSelectorEdit, filterUuid, isFilterDeleted]
    );
    const studyUuid = useSelector((state: AppState) => state.studyUuid);
    const currentNodeUuid = useSelector((state: AppState) => state.currentTreeNode?.id ?? null);
    const currentRootNetworkUuid = useSelector((state: AppState) => state.currentRootNetworkUuid);
    const language = useSelector((state: AppState) => state.computedLanguage);
    const { CSVDownloader } = useCSVDownloader();

    // Only number and boolean columns are dynamically typed, the others (voltageLevelId) remain strings
    const parseConfig = useMemo<Partial<ParseConfig<Record<string, unknown>>>>(() => {
        const getFieldType = (field: string | number) =>
            DIAGRAM_CONFIG_POSITION_FIELDS.find((positionField) => positionField.id === field)?.type;
        return {
            dynamicTyping: (field) => {
                const type = getFieldType(field);
                return type === TABULAR_NUMBER || type === TABULAR_BOOLEAN;
            },
            transform: (value, field) =>
                getFieldType(field) === TABULAR_NUMBER ? transformIfFrenchNumber(value, language) : value,
            skipEmptyLines: 'greedy',
        };
    }, [language]);

    const handleCloseSaveDialog = () => {
        setIsSaveDialogOpen(false);
    };

    const handleClickSaveIcon = () => {
        setIsSaveDialogOpen(true);
    };

    const handleCloseLoadSelector = () => {
        setIsLoadSelectorOpen(false);
    };

    const handleClickLoadIcon = () => {
        setIsLoadSelectorOpen(true);
    };

    // In filter mode, expanding only shows hidden voltage levels again, which needs the filter
    const canExpandAll = isFilterMode ? hasHiddenVoltageLevels && !isFilterDeleted : !!shownVoltageLevelIds?.length;

    const handleClickExpandAllVoltageLevelsIcon = () => {
        onEdit({ type: NadEditType.EXPAND_ALL });
    };
    const [isDialogSearchOpen, setIsDialogSearchOpen] = useState(false);
    const [searchAnchorEl, setSearchAnchorEl] = useState<HTMLElement | null>(null);

    const handleClickAddVoltageLevelIcon = () => {
        setIsDialogSearchOpen(true);
    };

    const handleClickSearchVoltageLevelIcon = (event: React.MouseEvent<HTMLElement>) => {
        setSearchAnchorEl(event.currentTarget);
    };

    const handleCloseSearch = () => {
        setSearchAnchorEl(null);
    };
    const handleSave = (data: IElementCreationDialog) => {
        if (onSave) {
            onSave(data);
        }
    };

    const handleUpdate = (data: IElementUpdateDialog) => {
        if (onUpdate) {
            onUpdate(data);
        }
    };

    const handleLoad = (elementUuid: UUID, elementType: ElementType, elementName: string) => {
        if (onLoad) {
            onLoad(elementUuid, elementType, elementName);
        }
    };

    const selectElement = (selectedElements: TreeViewFinderNodeProps[]) => {
        if (selectedElements.length > 0) {
            handleLoad(selectedElements[0].id, selectedElements[0].type!, selectedElements[0].name);
        }
        handleCloseLoadSelector();
    };

    const handleSelectFilter = (selectedElements: TreeViewFinderNodeProps[]) => {
        const [selectedFilter] = selectedElements;
        if (selectedFilter && filterSelectorEdit) {
            onEdit({ type: filterSelectorEdit, filterUuid: selectedFilter.id, filterName: selectedFilter.name });
        }
        setFilterSelectorEdit(undefined);
    };

    const handleToggleEditMode = () => {
        onToggleEditNadMode?.(!isEditNadMode);
    };

    const handleVoltageLevelLocate = useCallback(
        (voltageLevelId: string) => {
            if (onFocusVoltageLevel) {
                onFocusVoltageLevel(voltageLevelId);
            }
            handleCloseSearch();
        },
        [onFocusVoltageLevel]
    );

    const handleVoltageLevelOpen = useCallback(
        (voltageLevelId: string) => {
            if (onOpenVoltageLevel) {
                onOpenVoltageLevel(voltageLevelId);
            }
            handleCloseSearch();
        },
        [onOpenVoltageLevel]
    );

    const handleCloseSearchDialog = useCallback(() => {
        setIsDialogSearchOpen(false);
    }, []);

    const { snackWarning, snackError } = useSnackMessage();

    const onSelectionChange = useCallback(
        (equipment: EquipmentInfos) => {
            handleCloseSearchDialog();
            if (!currentNodeUuid || !currentRootNetworkUuid) {
                return;
            }
            fetchNetworkElementInfos(
                studyUuid,
                currentNodeUuid,
                currentRootNetworkUuid,
                equipment.type,
                EQUIPMENT_INFOS_TYPES.LIST.type,
                equipment.id,
                false
            )
                .then(() => {
                    onEdit({ type: NadEditType.ADD_VOLTAGE_LEVEL, voltageLevelId: equipment.id });
                })
                .catch(() => {
                    snackWarning({
                        messageId: 'NetworkEquipmentNotFound',
                        messageValues: { equipmentId: equipment.id },
                    });
                });
        },
        [handleCloseSearchDialog, currentNodeUuid, currentRootNetworkUuid, studyUuid, onEdit, snackWarning]
    );

    const handleImportCsv = useCallback(
        (results: ParseResult<Record<string, unknown>>) => {
            for (const row of results.data) {
                //valide csv
                for (const field of DIAGRAM_CONFIG_POSITION_FIELDS) {
                    const value = row[field.id];
                    if (field.required && (value === undefined || value === null || value === '')) {
                        snackError({
                            messageId: 'FieldRequired',
                            messageValues: {
                                requiredFieldNameInError: field.id,
                            },
                        });
                        return;
                    }
                    if (!isFieldTypeOk(value, field)) {
                        snackError({
                            messageId: 'WrongFieldType',
                            messageValues: {
                                field: field.id,
                                type: intl.formatMessage({ id: `fieldType.${field.type}` }),
                            },
                        });
                        return;
                    }
                }
            }
            // Columns outside of the position fields are dropped
            const positions = results.data.map((row) =>
                Object.fromEntries(DIAGRAM_CONFIG_POSITION_FIELDS.map((field) => [field.id, row[field.id]]))
            ) as unknown as DiagramConfigPosition[];
            onImportPositions?.(positions);
        },
        [intl, onImportPositions, snackError]
    );

    function renderSearchEquipment() {
        if (!currentRootNetworkUuid || !currentNodeUuid) {
            return;
        }
        return (
            <EquipmentSearchDialog
                open={isDialogSearchOpen}
                onClose={handleCloseSearchDialog}
                equipmentType={EquipmentType.VOLTAGE_LEVEL}
                onSelectionChange={onSelectionChange}
                currentNodeUuid={currentNodeUuid}
                currentRootNetworkUuid={currentRootNetworkUuid}
            />
        );
    }

    function renderEditActions() {
        return (
            <>
                <Divider orientation="vertical" flexItem sx={styles.divider} />
                {!isFilterMode && (
                    <>
                        <TooltipIconButton
                            tooltip={<FormattedMessage id={'nadReplaceWithFilter'} />}
                            sx={styles.actionIcon}
                            onClick={() => setFilterSelectorEdit(NadEditType.APPLY_FILTER)}
                            disabled={isDiagramLoading}
                        >
                            <FilterAltIcon sx={styles.icon} />
                        </TooltipIconButton>
                        <TooltipIconButton
                            tooltip={<FormattedMessage id={'addVoltageLevelsFromFilter'} />}
                            sx={styles.actionIcon}
                            onClick={() => setFilterSelectorEdit(NadEditType.ADD_FROM_FILTER)}
                            disabled={isDiagramLoading}
                        >
                            <AddLocationAltOutlinedIcon sx={styles.icon} />
                        </TooltipIconButton>
                    </>
                )}
                <TooltipIconButton
                    tooltip={<FormattedMessage id={'expandAllVoltageLevels'} />}
                    sx={styles.actionIcon}
                    onClick={handleClickExpandAllVoltageLevelsIcon}
                    disabled={isDiagramLoading || !canExpandAll}
                >
                    <ArrowsOutputIcon sx={styles.icon} />
                </TooltipIconButton>
                {!isFilterMode && (
                    <TooltipIconButton
                        tooltip={<FormattedMessage id={'addVoltageLevel'} />}
                        sx={styles.actionIcon}
                        onClick={handleClickAddVoltageLevelIcon}
                        disabled={isDiagramLoading}
                    >
                        <AddLocationOutlined sx={styles.icon} />
                    </TooltipIconButton>
                )}
                <CsvPicker<Record<string, unknown>>
                    label="uploadCSVNadVoltateLevelsPosition"
                    icon={<UploadFile sx={styles.icon} />}
                    iconButtonSx={styles.actionIcon}
                    requiredColumns={DIAGRAM_CONFIG_POSITION_COLUMNS}
                    language={language}
                    parseConfig={parseConfig}
                    onFileChange={() => {}}
                    onFileError={(error) => error && snackError({ messageTxt: error })}
                    onComplete={handleImportCsv}
                />
            </>
        );
    }

    /**
     * RENDER
     */

    return (
        <>
            <Box sx={styles.panel}>
                <Box
                    sx={{
                        display: 'flex',
                        flexDirection: 'row',
                    }}
                >
                    {isEditNadMode && (
                        <>
                            <UndoRedoButtons
                                editHistory={editHistory}
                                onRestoreHistoryState={onRestoreHistoryState}
                                disabled={isDiagramLoading}
                            />
                            <Divider orientation="vertical" flexItem sx={styles.divider} />
                        </>
                    )}
                    <TooltipIconButton
                        tooltip={<FormattedMessage id={'SaveToGridexplore'} />}
                        sx={styles.actionIcon}
                        onClick={handleClickSaveIcon}
                    >
                        <SaveIcon sx={styles.icon} />
                    </TooltipIconButton>
                    <TooltipIconButton
                        tooltip={<FormattedMessage id={'importAndReplaceFromGridExplore'} />}
                        sx={styles.actionIcon}
                        onClick={handleClickLoadIcon}
                    >
                        <UploadIcon sx={styles.icon} />
                    </TooltipIconButton>
                    <Tooltip title={<FormattedMessage id={'exportNadPositions'} />}>
                        <span>
                            <CSVDownloader
                                data={getPositions}
                                filename={`nad-${panelTitle}-positions`}
                                config={{ delimiter: getCsvDelimiter(language) }}
                            >
                                <IconButton sx={styles.actionIcon}>
                                    <GetAppIcon sx={styles.icon} />
                                </IconButton>
                            </CSVDownloader>
                        </span>
                    </Tooltip>
                    <TooltipIconButton
                        tooltip={<FormattedMessage id={'searchVoltageLevelInNad'} />}
                        sx={styles.actionIcon}
                        onClick={handleClickSearchVoltageLevelIcon}
                        disabled={isDiagramLoading || !shownVoltageLevelIds || shownVoltageLevelIds.length === 0}
                    >
                        <SearchIcon sx={styles.icon} />
                    </TooltipIconButton>
                    {isFilterMode && (
                        <>
                            <Divider orientation="vertical" flexItem sx={styles.divider} />
                            <FilterChip
                                filterName={filterName}
                                isFilterDeleted={isFilterDeleted}
                                isEditMode={isEditNadMode}
                                disabled={isDiagramLoading}
                                onChange={() => setFilterSelectorEdit(NadEditType.APPLY_FILTER)}
                                onRemove={() => onEdit({ type: NadEditType.REMOVE_FILTER, filterName })}
                            />
                        </>
                    )}
                    {isEditNadMode && renderEditActions()}
                </Box>
            </Box>
            <FormControlLabel
                sx={styles.editModeSwitch}
                labelPlacement="start"
                label={<FormattedMessage id="EditNad" />}
                control={<Switch size="small" checked={isEditNadMode} onChange={handleToggleEditMode} />}
            />
            {studyUuid && (
                <>
                    {isSaveDialogOpen && (
                        <ElementSaveDialog
                            studyUuid={studyUuid}
                            onClose={handleCloseSaveDialog}
                            onSave={handleSave}
                            OnUpdate={handleUpdate}
                            open={isSaveDialogOpen}
                            type={ElementType.DIAGRAM_CONFIG}
                            selectorTitleId={'NetworkAreaDiagram'}
                            createLabelId={'diagramConfigSave'}
                            updateLabelId={'diagramConfigUpdate'}
                            titleId={'SaveToGridexplore'}
                        />
                    )}
                    <Box
                        sx={{
                            minWidth: '12em',
                        }}
                    >
                        <DirectoryItemSelector
                            open={isLoadSelectorOpen}
                            onClose={selectElement}
                            types={[ElementType.DIAGRAM_CONFIG, ElementType.FILTER]}
                            equipmentTypes={[EquipmentType.VOLTAGE_LEVEL]}
                            title={intl.formatMessage({
                                id: 'elementSelection',
                            })}
                            multiSelect={false}
                        />
                    </Box>
                    <Box
                        sx={{
                            minWidth: '12em',
                        }}
                    >
                        <DirectoryItemSelector
                            open={!!filterSelectorEdit}
                            onClose={handleSelectFilter}
                            types={[ElementType.FILTER]}
                            equipmentTypes={[EquipmentType.VOLTAGE_LEVEL]}
                            title={intl.formatMessage({
                                id: 'elementSelection',
                            })}
                            multiSelect={false}
                            selected={filterSelection}
                        />
                    </Box>
                    {renderSearchEquipment()}
                    {shownVoltageLevelIds && (
                        <VoltageLevelSearchMenu
                            open={Boolean(searchAnchorEl)}
                            anchorEl={searchAnchorEl}
                            onClose={handleCloseSearch}
                            voltageLevels={shownVoltageLevelIds}
                            onOpen={handleVoltageLevelOpen}
                            onLocate={handleVoltageLevelLocate}
                        />
                    )}
                </>
            )}
        </>
    );
};

export default DiagramControls;
