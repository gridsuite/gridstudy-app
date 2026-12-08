/**
 * Copyright (c) 2022, RTE (http://www.rte-france.com)
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

import { createReducer, type Draft } from '@reduxjs/toolkit';
import {
    addGlobalFilterId,
    addSelectedGlobalFiltersToTableState,
    type AuthenticationActions,
    type AuthenticationRouterErrorAction,
    clearSelectedGlobalFiltersFromTableState,
    ComputingType,
    EquipmentType,
    FilterConfig,
    getGlobalFilterId,
    GlobalFilter,
    type Identifiable,
    LOGOUT_ERROR,
    type LogoutErrorAction,
    markNotFoundGlobalFiltersAsDeletedInState,
    MAX_RECENT_GLOBAL_FILTERS,
    PARAM_DEVELOPER_MODE,
    PARAM_LANGUAGE,
    PARAM_THEME,
    RecentGlobalFilter,
    removeSelectedGlobalFiltersFromTableState,
    RESET_AUTHENTICATION_ROUTER_ERROR,
    RunningStatus,
    SHOW_AUTH_INFO_LOGIN,
    type ShowAuthenticationRouterLoginAction,
    SortWay,
    TableSortConfig,
    TableType,
    UNAUTHORIZED_USER_INFO,
    type UnauthorizedUserAction,
    USER,
    USER_VALIDATION_ERROR,
    type UserAction,
    type UserValidationErrorAction,
} from '@gridsuite/commons-ui';

import {
    ADD_GLOBAL_FILTERS,
    ADD_SORT_FOR_NEW_SPREADSHEET,
    ADD_SPREADSHEET_LOADED_NODES_IDS,
    ADD_TO_GLOBAL_FILTER_OPTIONS,
    AddGlobalFiltersAction,
    type AddSortForNewSpreadsheetAction,
    AddSpreadsheetLoadedNodesIdsAction,
    type AddToGlobalFilterOptionsAction,
    type AppActions,
    ATTEMPT_LEAVE_PARAMETERS_TAB,
    type AttemptLeaveParametersTabAction,
    CANCEL_LEAVE_PARAMETERS_TAB,
    CENTER_ON_SUBSTATION,
    type CenterOnSubstationAction,
    CLEAN_EQUIPMENTS,
    CleanEquipmentsAction,
    CLEAR_GLOBAL_FILTERS,
    ClearGlobalFiltersAction,
    CLOSE_STUDY,
    type CloseStudyAction,
    CONFIRM_LEAVE_PARAMETERS_TAB,
    COPIED_NETWORK_MODIFICATIONS,
    type CopiedNetworkModificationsAction,
    CURRENT_ROOT_NETWORK_UUID,
    CURRENT_TREE_NODE,
    type CurrentRootNetworkUuidAction,
    type CurrentTreeNodeAction,
    DELETE_EQUIPMENTS,
    type DeleteEquipmentsAction,
    ENABLE_DEVELOPER_MODE,
    type EnableDeveloperModeAction,
    HIGHLIGHT_MODIFICATION,
    HighlightModificationAction,
    INIT_OR_UPDATE_GLOBAL_FILTER,
    INIT_TABLE_DEFINITIONS,
    type InitOrUpdateGlobalFilterAction,
    type InitTableDefinitionsAction,
    LOAD_EQUIPMENTS,
    LOAD_NETWORK_MODIFICATION_TREE_SUCCESS,
    type LoadEquipmentsAction,
    type LoadNetworkModificationTreeSuccessAction,
    LOGS_RESULT_PAGINATION,
    LogsResultPaginationAction,
    MAP_DATA_LOADING,
    MAP_EQUIPMENTS_CREATED,
    MAP_EQUIPMENTS_INITIALIZED,
    type MapDataLoadingAction,
    type MapEquipmentsCreatedAction,
    type MapEquipmentsInitializedAction,
    MARK_NOT_FOUND_GLOBAL_FILTERS_AS_DELETED,
    type MarkNotFoundGlobalFiltersAsDeletedAction,
    NETWORK_MODIFICATION_HANDLE_SUBTREE,
    NETWORK_MODIFICATION_TREE_NODE_ADDED,
    NETWORK_MODIFICATION_TREE_NODE_MOVED,
    NETWORK_MODIFICATION_TREE_NODES_REMOVED,
    NETWORK_MODIFICATION_TREE_NODES_REORDER,
    NETWORK_MODIFICATION_TREE_NODES_UPDATED,
    type NetworkModificationHandleSubtreeAction,
    type NetworkModificationTreeNodeAddedAction,
    type NetworkModificationTreeNodeMovedAction,
    type NetworkModificationTreeNodesRemovedAction,
    type NetworkModificationTreeNodesReorderAction,
    type NetworkModificationTreeNodesUpdatedAction,
    NODE_SELECTION_FOR_COPY,
    type NodeSelectionForCopyAction,
    OPEN_STUDY,
    type OpenStudyAction,
    type ParameterizedComputingType,
    PCCMIN_ANALYSIS_RESULT_PAGINATION,
    PccminAnalysisResultPaginationAction,
    REMOVE_COLUMN_DEFINITION,
    REMOVE_EQUIPMENT_DATA,
    REMOVE_FROM_GLOBAL_FILTER_OPTIONS,
    REMOVE_GLOBAL_FILTERS,
    REMOVE_NODE_DATA,
    REMOVE_SPREADSHEET_LOADED_NODES_IDS,
    REMOVE_TABLE_DEFINITION,
    type RemoveColumnDefinitionAction,
    type RemoveEquipmentDataAction,
    type RemoveFromGlobalFilterOptionsAction,
    RemoveGlobalFiltersAction,
    type RemoveNodeDataAction,
    RemoveSpreadsheetLoadedNodesIdsAction,
    type RemoveTableDefinitionAction,
    RENAME_TABLE_DEFINITION,
    type RenameTableDefinitionAction,
    REORDER_TABLE_DEFINITIONS,
    type ReorderTableDefinitionsAction,
    RESET_EQUIPMENTS,
    RESET_EQUIPMENTS_BY_TYPES,
    RESET_EQUIPMENTS_POST_COMPUTATION,
    RESET_LOGS_FILTER,
    RESET_LOGS_PAGINATION,
    RESET_MAP_EQUIPMENTS,
    RESET_PCCMIN_ANALYSIS_PAGINATION,
    RESET_SECURITY_ANALYSIS_PAGINATION,
    RESET_SENSITIVITY_ANALYSIS_PAGINATION,
    RESET_SHORTCIRCUIT_ANALYSIS_PAGINATION,
    type ResetEquipmentsAction,
    type ResetEquipmentsByTypesAction,
    type ResetEquipmentsPostComputationAction,
    type ResetLogsFilterAction,
    ResetLogsPaginationAction,
    type ResetMapEquipmentsAction,
    ResetPccminAnalysisPaginationAction,
    ResetSecurityAnalysisPaginationAction,
    ResetSensitivityAnalysisPaginationAction,
    ResetShortcircuitAnalysisPaginationAction,
    SECURITY_ANALYSIS_RESULT_PAGINATION,
    SecurityAnalysisResultPaginationAction,
    SELECT_COMPUTED_LANGUAGE,
    SELECT_LANGUAGE,
    SELECT_SYNC_ENABLED,
    SELECT_THEME,
    type SelectComputedLanguageAction,
    type SelectLanguageAction,
    type SelectSyncEnabledAction,
    type SelectThemeAction,
    SENSITIVITY_ANALYSIS_RESULT_PAGINATION,
    SensitivityAnalysisResultPaginationAction,
    SET_ACTIVE_SPREADSHEET_TAB,
    SET_ADDED_SPREADSHEET_TAB,
    SET_APP_TAB_INDEX,
    SET_BASE_VOLTAGE_LIST,
    SET_CALCULATION_SELECTIONS,
    SET_COMPUTATION_STARTING,
    SET_COMPUTING_STATUS,
    SET_COMPUTING_STATUS_INFOS,
    SET_DIRTY_COMPUTATION_PARAMETERS,
    SET_LAST_COMPLETED_COMPUTATION,
    SET_MONO_ROOT_STUDY,
    SET_NODE_ACTIVITIES,
    SET_ONE_BUS_SHORTCIRCUIT_ANALYSIS_CONTEXT,
    SET_OPTIONAL_SERVICES,
    SET_PARAMS_LOADED,
    SET_RELOAD_MAP_NEEDED,
    SET_ROOT_NETWORK_INDEXATION_STATUS,
    SET_ROOT_NETWORKS,
    SET_SPREADSHEET_FETCHING,
    SetActiveSpreadsheetTabAction,
    SetAddedSpreadsheetTabAction,
    type SetAppTabIndexAction,
    SetBaseVoltageListAction,
    type SetCalculationSelectionsAction,
    type SetComputationStartingAction,
    type SetComputingStatusAction,
    type SetComputingStatusParametersAction,
    type SetDirtyComputationParametersAction,
    type SetLastCompletedComputationAction,
    type SetMonoRootStudyAction,
    SetNodeActivitiesAction,
    type SetOneBusShortcircuitAnalysisContextAction,
    type SetOptionalServicesAction,
    type SetParamsLoadedAction,
    type SetReloadMapNeededAction,
    type SetRootNetworkIndexationStatusAction,
    type SetRootNetworksAction,
    SetSpreadsheetFetchingAction,
    SHORTCIRCUIT_ANALYSIS_RESULT_PAGINATION,
    ShortcircuitAnalysisResultPaginationAction,
    TABLE_SORT,
    type TableSortAction,
    UPDATE_ALIASED_NODES_VALIDITY,
    UPDATE_COLUMN_FILTERS,
    UPDATE_COLUMNS_DEFINITION,
    UPDATE_EQUIPMENTS,
    UPDATE_NETWORK_VISUALIZATION_PARAMETERS,
    UPDATE_NODE_ALIASES,
    UPDATE_SPREADSHEET_PARTIAL_DATA,
    UPDATE_TABLE_COLUMNS,
    UPDATE_TABLE_DEFINITION,
    UpdateAliasedNodesValidityAction,
    UpdateColumnFiltersAction,
    type UpdateColumnsDefinitionsAction,
    type UpdateEquipmentsAction,
    type UpdateNetworkVisualizationParametersAction,
    UpdateNodeAliasesAction,
    type UpdateSpreadsheetPartialDataAction,
    type UpdateTableColumnsAction,
    type UpdateTableDefinitionAction,
    USE_NAME,
    type UseNameAction,
} from './actions';
import {
    getLocalStorageComputedLanguage,
    getLocalStorageLanguage,
    getLocalStorageTheme,
    saveLocalStorageLanguage,
    saveLocalStorageTheme,
} from './session-storage/local-storage';
import { getLocalStorageSyncEnabled } from './session-storage/navigation-local-storage';
import { saveLastTreeNodeUuid } from './session-storage/last-tree-node-local-storage';
import { PARAM_LIMIT_REDUCTION, PARAM_USE_NAME, PARAMS_LOADED } from '../utils/config-params';
import NetworkModificationTreeModel from '../components/graph/network-modification-tree-model';
import { getAllChildren, getNetworkModificationNode } from 'components/graph/util/model-functions';
import { OptionalServicesNames, OptionalServicesStatus } from '../components/utils/optional-services';
import {
    ALL_BUSES,
    DYNAMIC_SIMULATION_RESULT_SORT_STORE,
    LOADFLOW_CURRENT_LIMIT_VIOLATION,
    LOADFLOW_RESULT,
    LOADFLOW_RESULT_SORT_STORE,
    LOADFLOW_VOLTAGE_LIMIT_VIOLATION,
    LOGICAL_CONTROLS_BALANCES,
    LOGICAL_CONTROLS_NON_ZERO_MEASUREMENTS_ON_DISCONNECTED,
    LOGICAL_CONTROLS_ORIGIN_EXTREMITY_DEVIATIONS,
    LOGICAL_CONTROLS_OUT_OF_BOUNDS_MEASUREMENTS,
    LOGICAL_CONTROLS_RESULT_SORT_STORE,
    LOGICAL_CONTROLS_VOLTAGE_DEVIATIONS,
    LOGICAL_CONTROLS_ZERO_MEASUREMENTS_ON_CONNECTED,
    LOGS_PAGINATION_STORE_FIELD,
    ONE_BUS,
    PCCMIN_ANALYSIS_PAGINATION_STORE_FIELD,
    PCCMIN_ANALYSIS_RESULT_SORT_STORE,
    PCCMIN_RESULT,
    SECURITY_ANALYSIS_PAGINATION_STORE_FIELD,
    SECURITY_ANALYSIS_RESULT_N,
    SECURITY_ANALYSIS_RESULT_N_K,
    SECURITY_ANALYSIS_RESULT_SORT_STORE,
    SENSITIVITY_ANALYSIS_PAGINATION_STORE_FIELD,
    SENSITIVITY_ANALYSIS_RESULT_SORT_STORE,
    SENSITIVITY_AT_NODE_N,
    SENSITIVITY_AT_NODE_N_K,
    SENSITIVITY_IN_DELTA_A_N,
    SENSITIVITY_IN_DELTA_A_N_K,
    SENSITIVITY_IN_DELTA_MW_N,
    SENSITIVITY_IN_DELTA_MW_N_K,
    SHORTCIRCUIT_ANALYSIS_PAGINATION_STORE_FIELD,
    SHORTCIRCUIT_ANALYSIS_RESULT_SORT_STORE,
    SPREADSHEET_SORT_STORE,
    STATEESTIMATION_MEASUREMENTS,
    STATEESTIMATION_QUALITY_CRITERION,
    STATEESTIMATION_QUALITY_PER_REGION,
    STATEESTIMATION_RESULT_SORT_STORE,
    TABLE_SORT_STORE,
    TIMELINE,
} from '../utils/store-sort-filter-fields';
import type { UUID } from 'node:crypto';
import type { Entries } from 'type-fest';
import { CopyType } from '../components/network-modification.type';
import { CurrentTreeNode, NetworkModificationNodeData, RootNodeData } from '../components/graph/tree-node.type';
import { COMPUTING_AND_NETWORK_MODIFICATION_TYPE } from '../utils/report/report.constant';
import {
    type SpreadsheetEquipmentsByNodes,
    SpreadsheetEquipmentType,
    type SpreadsheetTabDefinition,
} from '../components/spreadsheet-view/types/spreadsheet.type';
import {
    LogsPaginationConfig,
    PaginationConfig,
    PCCMIN_ANALYSIS_TABS,
    PccminTab,
    SECURITY_ANALYSIS_TABS,
    SecurityAnalysisTab,
    SENSITIVITY_ANALYSIS_TABS,
    SensitivityAnalysisTab,
    SHORTCIRCUIT_ANALYSIS_TABS,
    ShortcircuitAnalysisTab,
} from '../types/custom-aggrid-types';
import { NodeInsertModes, RootNetworkIndexationStatus } from 'types/notification-types';
import { mapSpreadsheetEquipments } from '../utils/spreadsheet-equipments-mapper';
import { saveStudyNavigationSync } from 'redux/session-storage/navigation-local-storage';
import { VOLTAGE_LEVEL_ID } from '../components/utils/field-constants';

// Types are defined in reducer.type.ts — import them directly from there
import {
    type AppState,
    type Bus,
    EquipmentUpdateType,
    type LogsPaginationState,
    type SpreadsheetNetworkState,
    type Substation,
} from './reducer.type';

function getEquipmentTypeFromUpdateType(updateType: EquipmentUpdateType): SpreadsheetEquipmentType | undefined {
    switch (updateType) {
        case EquipmentUpdateType.LINES:
            return SpreadsheetEquipmentType.LINE;
        case EquipmentUpdateType.TIE_LINES:
            return SpreadsheetEquipmentType.TIE_LINE;
        case EquipmentUpdateType.TWO_WINDINGS_TRANSFORMERS:
            return SpreadsheetEquipmentType.TWO_WINDINGS_TRANSFORMER;
        case EquipmentUpdateType.THREE_WINDINGS_TRANSFORMERS:
            return SpreadsheetEquipmentType.THREE_WINDINGS_TRANSFORMER;
        case EquipmentUpdateType.GENERATORS:
            return SpreadsheetEquipmentType.GENERATOR;
        case EquipmentUpdateType.LOADS:
            return SpreadsheetEquipmentType.LOAD;
        case EquipmentUpdateType.BATTERIES:
            return SpreadsheetEquipmentType.BATTERY;
        case EquipmentUpdateType.BOUNDARY_LINES:
            return SpreadsheetEquipmentType.BOUNDARY_LINE;
        case EquipmentUpdateType.HVDC_LINES:
            return SpreadsheetEquipmentType.HVDC_LINE;
        case EquipmentUpdateType.LCC_CONVERTER_STATIONS:
            return SpreadsheetEquipmentType.LCC_CONVERTER_STATION;
        case EquipmentUpdateType.VSC_CONVERTER_STATIONS:
            return SpreadsheetEquipmentType.VSC_CONVERTER_STATION;
        case EquipmentUpdateType.SHUNT_COMPENSATORS:
            return SpreadsheetEquipmentType.SHUNT_COMPENSATOR;
        case EquipmentUpdateType.STATIC_VAR_COMPENSATORS:
            return SpreadsheetEquipmentType.STATIC_VAR_COMPENSATOR;
        case EquipmentUpdateType.VOLTAGE_LEVELS:
            return SpreadsheetEquipmentType.VOLTAGE_LEVEL;
        case EquipmentUpdateType.SUBSTATIONS:
            return SpreadsheetEquipmentType.SUBSTATION;
        case EquipmentUpdateType.BUSES:
            return SpreadsheetEquipmentType.BUS;
        case EquipmentUpdateType.BUSBAR_SECTIONS:
            return SpreadsheetEquipmentType.BUSBAR_SECTION;
        case EquipmentUpdateType.BRANCHES:
            return SpreadsheetEquipmentType.BRANCH;
        default:
            return;
    }
}

function buildSortedRecents(filters: GlobalFilter[]): RecentGlobalFilter[] {
    return filters
        .map((f) => ({ id: getGlobalFilterId(f), unselectedDate: f.unselectedDate! }))
        .sort((a, b) => b.unselectedDate - a.unselectedDate)
        .slice(0, MAX_RECENT_GLOBAL_FILTERS);
}

/**
 * Stores the full filter objects in globalFilterOptions, so that the ids kept in
 * tableFilters.globalFilters can be resolved right away — without waiting for the asynchronous
 * option fetches of useGlobalFilterOptions (countries, substation properties, base voltages).
 * Existing options are left untouched: the ones fetched from the network are the source of truth, and
 * ADD_TO_GLOBAL_FILTER_OPTIONS overwrites by id anything registered here from a stale collection.
 */
function registerGlobalFilterOptions(globalFilterOptions: GlobalFilter[], filters: GlobalFilter[]) {
    filters.forEach((filter) => {
        const id = getGlobalFilterId(filter);
        const alreadyExists = globalFilterOptions.some((opt) => opt.id === id);
        if (!alreadyExists) {
            globalFilterOptions.push(addGlobalFilterId(filter));
        }
    });
}

export const DEFAULT_PAGINATION: PaginationConfig = {
    page: 0,
    rowsPerPage: 25,
};

export const DEFAULT_LOGS_PAGE_COUNT = 30;

export const DEFAULT_LOGS_PAGINATION: LogsPaginationConfig = {
    page: 0,
    rowsPerPage: DEFAULT_LOGS_PAGE_COUNT,
};

export type Actions = AppActions | AuthenticationActions;

const initialLogsFilterState: Record<string, FilterConfig[]> = {
    [COMPUTING_AND_NETWORK_MODIFICATION_TYPE.NETWORK_MODIFICATION]: [],
    [COMPUTING_AND_NETWORK_MODIFICATION_TYPE.LOAD_FLOW]: [],
    [COMPUTING_AND_NETWORK_MODIFICATION_TYPE.SECURITY_ANALYSIS]: [],
    [COMPUTING_AND_NETWORK_MODIFICATION_TYPE.SENSITIVITY_ANALYSIS]: [],
    [COMPUTING_AND_NETWORK_MODIFICATION_TYPE.SHORT_CIRCUIT]: [],
    [COMPUTING_AND_NETWORK_MODIFICATION_TYPE.SHORT_CIRCUIT_ONE_BUS]: [],
    [COMPUTING_AND_NETWORK_MODIFICATION_TYPE.DYNAMIC_SIMULATION]: [],
    [COMPUTING_AND_NETWORK_MODIFICATION_TYPE.DYNAMIC_SECURITY_ANALYSIS]: [],
    [COMPUTING_AND_NETWORK_MODIFICATION_TYPE.DYNAMIC_MARGIN_CALCULATION]: [],
    [COMPUTING_AND_NETWORK_MODIFICATION_TYPE.VOLTAGE_INITIALIZATION]: [],
    [COMPUTING_AND_NETWORK_MODIFICATION_TYPE.STATE_ESTIMATION]: [],
    [COMPUTING_AND_NETWORK_MODIFICATION_TYPE.LOGICAL_CONTROLS]: [],
    [COMPUTING_AND_NETWORK_MODIFICATION_TYPE.PCC_MIN]: [],
};

const initialLogsPaginationState: LogsPaginationState = {
    [COMPUTING_AND_NETWORK_MODIFICATION_TYPE.NETWORK_MODIFICATION]: { ...DEFAULT_LOGS_PAGINATION },
    [COMPUTING_AND_NETWORK_MODIFICATION_TYPE.LOAD_FLOW]: { ...DEFAULT_LOGS_PAGINATION },
    [COMPUTING_AND_NETWORK_MODIFICATION_TYPE.SECURITY_ANALYSIS]: { ...DEFAULT_LOGS_PAGINATION },
    [COMPUTING_AND_NETWORK_MODIFICATION_TYPE.SENSITIVITY_ANALYSIS]: { ...DEFAULT_LOGS_PAGINATION },
    [COMPUTING_AND_NETWORK_MODIFICATION_TYPE.SHORT_CIRCUIT]: { ...DEFAULT_LOGS_PAGINATION },
    [COMPUTING_AND_NETWORK_MODIFICATION_TYPE.SHORT_CIRCUIT_ONE_BUS]: { ...DEFAULT_LOGS_PAGINATION },
    [COMPUTING_AND_NETWORK_MODIFICATION_TYPE.DYNAMIC_SIMULATION]: { ...DEFAULT_LOGS_PAGINATION },
    [COMPUTING_AND_NETWORK_MODIFICATION_TYPE.DYNAMIC_SECURITY_ANALYSIS]: { ...DEFAULT_LOGS_PAGINATION },
    [COMPUTING_AND_NETWORK_MODIFICATION_TYPE.DYNAMIC_MARGIN_CALCULATION]: { ...DEFAULT_LOGS_PAGINATION },
    [COMPUTING_AND_NETWORK_MODIFICATION_TYPE.VOLTAGE_INITIALIZATION]: { ...DEFAULT_LOGS_PAGINATION },
    [COMPUTING_AND_NETWORK_MODIFICATION_TYPE.STATE_ESTIMATION]: { ...DEFAULT_LOGS_PAGINATION },
    [COMPUTING_AND_NETWORK_MODIFICATION_TYPE.LOGICAL_CONTROLS]: { ...DEFAULT_LOGS_PAGINATION },
    [COMPUTING_AND_NETWORK_MODIFICATION_TYPE.PCC_MIN]: { ...DEFAULT_LOGS_PAGINATION },
};

const emptySpreadsheetEquipmentsByNodes: SpreadsheetEquipmentsByNodes = {
    equipmentsByNodeId: {},
    isFetching: false,
    isInitialized: false,
};

const initialSpreadsheetNetworkState: SpreadsheetNetworkState = {
    nodesIds: [],
    equipments: {
        [SpreadsheetEquipmentType.BATTERY]: emptySpreadsheetEquipmentsByNodes,
        [SpreadsheetEquipmentType.BRANCH]: emptySpreadsheetEquipmentsByNodes,
        [SpreadsheetEquipmentType.BUS]: emptySpreadsheetEquipmentsByNodes,
        [SpreadsheetEquipmentType.BUSBAR_SECTION]: emptySpreadsheetEquipmentsByNodes,
        [SpreadsheetEquipmentType.BOUNDARY_LINE]: emptySpreadsheetEquipmentsByNodes,
        [SpreadsheetEquipmentType.GENERATOR]: emptySpreadsheetEquipmentsByNodes,
        [SpreadsheetEquipmentType.HVDC_LINE]: emptySpreadsheetEquipmentsByNodes,
        [SpreadsheetEquipmentType.LCC_CONVERTER_STATION]: emptySpreadsheetEquipmentsByNodes,
        [SpreadsheetEquipmentType.LINE]: emptySpreadsheetEquipmentsByNodes,
        [SpreadsheetEquipmentType.LOAD]: emptySpreadsheetEquipmentsByNodes,
        [SpreadsheetEquipmentType.SHUNT_COMPENSATOR]: emptySpreadsheetEquipmentsByNodes,
        [SpreadsheetEquipmentType.STATIC_VAR_COMPENSATOR]: emptySpreadsheetEquipmentsByNodes,
        [SpreadsheetEquipmentType.SUBSTATION]: emptySpreadsheetEquipmentsByNodes,
        [SpreadsheetEquipmentType.THREE_WINDINGS_TRANSFORMER]: emptySpreadsheetEquipmentsByNodes,
        [SpreadsheetEquipmentType.TIE_LINE]: emptySpreadsheetEquipmentsByNodes,
        [SpreadsheetEquipmentType.TWO_WINDINGS_TRANSFORMER]: emptySpreadsheetEquipmentsByNodes,
        [SpreadsheetEquipmentType.VOLTAGE_LEVEL]: emptySpreadsheetEquipmentsByNodes,
        [SpreadsheetEquipmentType.VSC_CONVERTER_STATION]: emptySpreadsheetEquipmentsByNodes,
    },
};

interface TablesState {
    uuid: UUID | null;
    definitions: SpreadsheetTabDefinition[];
    activeTabUuid: UUID | null;
    addedTable: UUID | null; // to track the last added table for setting the focus on it
}

const initialTablesState: TablesState = {
    uuid: null,
    definitions: [],
    activeTabUuid: null,
    addedTable: null,
};

const initialState: AppState = {
    syncEnabled: false,
    baseVoltages: null,
    appTabIndex: 0,
    attemptedLeaveParametersTabIndex: null,
    isDirtyComputationParameters: false,
    studyUuid: null,
    currentTreeNode: null,
    currentRootNetworkUuid: null,
    rootNetworks: [],
    nodeSelectionForCopy: {
        sourceStudyUuid: null,
        nodeId: null,
        nodeType: undefined,
        copyType: null,
        allChildren: null,
    },
    copiedNetworkModifications: {
        networkModifications: [],
        copyInfos: null,
    },
    tables: initialTablesState,
    nodeAliases: [],
    nodeActivities: [],
    aliasedNodesValidity: {},
    calculationSelections: {},
    mapEquipments: undefined,
    geoData: null,
    networkModificationTreeModel: new NetworkModificationTreeModel(),
    // used when switching root network, will be set to false as long as the tree has not been updated
    isNetworkModificationTreeModelUpToDate: false,
    computedLanguage: getLocalStorageComputedLanguage(),
    user: null,
    signInCallbackError: null,
    authenticationRouterError: null,
    showAuthenticationRouterLogin: false,
    mapDataLoading: false,
    isExplorerDrawerOpen: true,
    centerOnSubstation: undefined,
    isMonoRootStudy: true,
    nadNodeMovements: [],
    nadTextNodeMovements: [],
    reloadMapNeeded: true,
    isEditMode: false,
    freezeMapUpdates: false,
    isMapEquipmentsInitialized: false,
    networkAreaDiagramDepth: 0,
    spreadsheetNetwork: { ...initialSpreadsheetNetworkState },

    spreadsheetOptionalLoadingParameters: {
        [SpreadsheetEquipmentType.BRANCH]: {
            operationalLimitsGroups: false,
        },
        [SpreadsheetEquipmentType.LINE]: {
            operationalLimitsGroups: false,
            bus: false,
        },
        [SpreadsheetEquipmentType.TWO_WINDINGS_TRANSFORMER]: {
            operationalLimitsGroups: false,
        },
        [SpreadsheetEquipmentType.GENERATOR]: {
            regulatingTerminal: false,
            bus: false,
        },
        [SpreadsheetEquipmentType.BUS]: {
            networkComponents: false,
        },
        [SpreadsheetEquipmentType.BATTERY]: {
            regulatingTerminal: false,
        },
    },
    networkVisualizationsParameters: null,
    highlightedModificationUuid: null,
    computingStatus: {
        [ComputingType.LOAD_FLOW]: RunningStatus.IDLE,
        [ComputingType.SECURITY_ANALYSIS]: RunningStatus.IDLE,
        [ComputingType.SENSITIVITY_ANALYSIS]: RunningStatus.IDLE,
        [ComputingType.SHORT_CIRCUIT]: RunningStatus.IDLE,
        [ComputingType.SHORT_CIRCUIT_ONE_BUS]: RunningStatus.IDLE,
        [ComputingType.DYNAMIC_SIMULATION]: RunningStatus.IDLE,
        [ComputingType.DYNAMIC_SECURITY_ANALYSIS]: RunningStatus.IDLE,
        [ComputingType.DYNAMIC_MARGIN_CALCULATION]: RunningStatus.IDLE,
        [ComputingType.VOLTAGE_INITIALIZATION]: RunningStatus.IDLE,
        [ComputingType.STATE_ESTIMATION]: RunningStatus.IDLE,
        [ComputingType.LOGICAL_CONTROLS]: RunningStatus.IDLE,
        [ComputingType.PCC_MIN]: RunningStatus.IDLE,
    },
    computingStatusParameters: {
        [ComputingType.LOAD_FLOW]: null,
    },
    computationStarting: false,
    optionalServices: (Object.keys(OptionalServicesNames) as OptionalServicesNames[]).map((key) => ({
        name: key,
        status: OptionalServicesStatus.Pending,
    })),
    oneBusShortCircuitAnalysisContext: null,
    rootNetworkIndexationStatus: RootNetworkIndexationStatus.NOT_INDEXED,

    // params
    [PARAM_THEME]: getLocalStorageTheme(),
    [PARAM_LANGUAGE]: getLocalStorageLanguage(),
    [PARAM_USE_NAME]: true,
    [PARAM_LIMIT_REDUCTION]: 100,
    [PARAM_DEVELOPER_MODE]: false,
    [PARAMS_LOADED]: false,

    globalFilterOptions: [],
    lastCompletedComputation: null,
    [SECURITY_ANALYSIS_PAGINATION_STORE_FIELD]: {
        [SECURITY_ANALYSIS_RESULT_N]: { ...DEFAULT_PAGINATION },
        [SECURITY_ANALYSIS_RESULT_N_K]: { ...DEFAULT_PAGINATION },
    },
    [SENSITIVITY_ANALYSIS_PAGINATION_STORE_FIELD]: {
        [SENSITIVITY_IN_DELTA_MW_N]: { ...DEFAULT_PAGINATION },
        [SENSITIVITY_IN_DELTA_MW_N_K]: { ...DEFAULT_PAGINATION },
        [SENSITIVITY_IN_DELTA_A_N]: { ...DEFAULT_PAGINATION },
        [SENSITIVITY_IN_DELTA_A_N_K]: { ...DEFAULT_PAGINATION },
        [SENSITIVITY_AT_NODE_N]: { ...DEFAULT_PAGINATION },
        [SENSITIVITY_AT_NODE_N_K]: { ...DEFAULT_PAGINATION },
    },
    [SHORTCIRCUIT_ANALYSIS_PAGINATION_STORE_FIELD]: {
        [ONE_BUS]: { ...DEFAULT_PAGINATION },
        [ALL_BUSES]: { ...DEFAULT_PAGINATION },
    },
    [PCCMIN_ANALYSIS_PAGINATION_STORE_FIELD]: {
        [PCCMIN_RESULT]: { ...DEFAULT_PAGINATION },
    },

    [LOGS_PAGINATION_STORE_FIELD]: { ...initialLogsPaginationState },

    [TABLE_SORT_STORE]: {
        [SPREADSHEET_SORT_STORE]: {},
        [LOADFLOW_RESULT_SORT_STORE]: {
            [LOADFLOW_CURRENT_LIMIT_VIOLATION]: [
                {
                    colId: 'overload',
                    sort: SortWay.DESC,
                },
            ],
            [LOADFLOW_VOLTAGE_LIMIT_VIOLATION]: [
                {
                    colId: 'subjectId',
                    sort: SortWay.DESC,
                },
            ],
            [LOADFLOW_RESULT]: [
                {
                    colId: 'connectedComponentNum',
                    sort: SortWay.DESC,
                },
            ],
        },
        [SECURITY_ANALYSIS_RESULT_SORT_STORE]: {
            [SECURITY_ANALYSIS_RESULT_N]: [{ colId: 'subjectId', sort: SortWay.ASC }],
            [SECURITY_ANALYSIS_RESULT_N_K]: [
                {
                    colId: 'contingencyId',
                    sort: SortWay.ASC,
                },
            ],
        },
        [SENSITIVITY_ANALYSIS_RESULT_SORT_STORE]: {
            [SENSITIVITY_IN_DELTA_MW_N]: [{ colId: 'value', sort: SortWay.ASC }],
            [SENSITIVITY_IN_DELTA_MW_N_K]: [{ colId: 'valueAfter', sort: SortWay.ASC }],
            [SENSITIVITY_IN_DELTA_A_N]: [{ colId: 'value', sort: SortWay.ASC }],
            [SENSITIVITY_IN_DELTA_A_N_K]: [{ colId: 'valueAfter', sort: SortWay.ASC }],
            [SENSITIVITY_AT_NODE_N]: [{ colId: 'value', sort: SortWay.ASC }],
            [SENSITIVITY_AT_NODE_N_K]: [{ colId: 'valueAfter', sort: SortWay.ASC }],
        },
        [DYNAMIC_SIMULATION_RESULT_SORT_STORE]: {
            [TIMELINE]: [
                {
                    colId: 'time',
                    sort: SortWay.ASC,
                },
            ],
        },
        [SHORTCIRCUIT_ANALYSIS_RESULT_SORT_STORE]: {
            [ONE_BUS]: [{ colId: 'current', sort: SortWay.DESC }],
            [ALL_BUSES]: [{ colId: 'elementId', sort: SortWay.ASC }],
        },
        [PCCMIN_ANALYSIS_RESULT_SORT_STORE]: {
            [PCCMIN_RESULT]: [{ colId: 'busId', sort: SortWay.ASC }],
        },
        [STATEESTIMATION_RESULT_SORT_STORE]: {
            [STATEESTIMATION_MEASUREMENTS]: [
                {
                    colId: 'equipmentId',
                    sort: SortWay.ASC,
                },
            ],
            [STATEESTIMATION_QUALITY_CRITERION]: [
                {
                    colId: 'type',
                    sort: SortWay.ASC,
                },
            ],
            [STATEESTIMATION_QUALITY_PER_REGION]: [
                {
                    colId: 'name',
                    sort: SortWay.ASC,
                },
            ],
        },
        [LOGICAL_CONTROLS_RESULT_SORT_STORE]: {
            [LOGICAL_CONTROLS_BALANCES]: [{ colId: 'equipmentIdentifier', sort: SortWay.ASC }],
            [LOGICAL_CONTROLS_NON_ZERO_MEASUREMENTS_ON_DISCONNECTED]: [
                { colId: 'equipmentIdentifier', sort: SortWay.ASC },
            ],
            [LOGICAL_CONTROLS_ZERO_MEASUREMENTS_ON_CONNECTED]: [{ colId: 'equipmentIdentifier', sort: SortWay.ASC }],
            [LOGICAL_CONTROLS_ORIGIN_EXTREMITY_DEVIATIONS]: [{ colId: 'equipmentIdentifier', sort: SortWay.ASC }],
            [LOGICAL_CONTROLS_OUT_OF_BOUNDS_MEASUREMENTS]: [{ colId: 'equipmentIdentifier', sort: SortWay.ASC }],
            [LOGICAL_CONTROLS_VOLTAGE_DEVIATIONS]: [{ colId: 'equipmentIdentifier', sort: SortWay.ASC }],
        },
    },
    tableFilters: {
        columnsFilters: {
            [TableType.Logs]: { ...initialLogsFilterState },
        },
        globalFilters: {},
    },
    // Hack to avoid reload Geo Data when switching display mode to TREE then back to MAP or HYBRID
    // defaulted to true to init load geo data with HYBRID defaulted display Mode
    // TODO REMOVE LATER
};

export const reducer = createReducer(initialState, (builder) => {
    builder.addCase(SET_APP_TAB_INDEX, (state, action: SetAppTabIndexAction) => {
        state.appTabIndex = action.tabIndex;
    });

    builder.addCase(ATTEMPT_LEAVE_PARAMETERS_TAB, (state, action: AttemptLeaveParametersTabAction) => {
        state.attemptedLeaveParametersTabIndex = action.targetTabIndex;
    });

    builder.addCase(CONFIRM_LEAVE_PARAMETERS_TAB, (state) => {
        if (state.attemptedLeaveParametersTabIndex !== null) {
            state.appTabIndex = state.attemptedLeaveParametersTabIndex;
            state.attemptedLeaveParametersTabIndex = null;
        }
    });

    builder.addCase(CANCEL_LEAVE_PARAMETERS_TAB, (state) => {
        state.attemptedLeaveParametersTabIndex = null;
    });
    builder.addCase(SET_DIRTY_COMPUTATION_PARAMETERS, (state, action: SetDirtyComputationParametersAction) => {
        state.isDirtyComputationParameters = action.isDirty;
    });
    builder.addCase(OPEN_STUDY, (state, action: OpenStudyAction) => {
        state.studyUuid = action.studyRef[0];
        state.syncEnabled = getLocalStorageSyncEnabled(state.studyUuid);
    });

    builder.addCase(SET_BASE_VOLTAGE_LIST, (state, action: SetBaseVoltageListAction) => {
        state.baseVoltages = action.baseVoltages;
    });

    builder.addCase(CLOSE_STUDY, (state, _action: CloseStudyAction) => {
        state.studyUuid = null;
        state.geoData = null;
        state.networkModificationTreeModel = null;
        state.nodeActivities = [];
    });

    builder.addCase(MAP_EQUIPMENTS_CREATED, (state, action: MapEquipmentsCreatedAction) => {
        //if it's not initialised yet we take the empty one given in action
        const newMapEquipments = (state.mapEquipments ?? action.mapEquipments).newGSMapEquipmentForUpdate();
        if (action.newLines) {
            newMapEquipments.lines = action.newLines;
            newMapEquipments.completeLinesInfos([]);
        }
        if (action.newTieLines) {
            newMapEquipments.tieLines = action.newTieLines;
            newMapEquipments.completeTieLinesInfos([]);
        }
        if (action.newSubstations) {
            newMapEquipments.substations = action.newSubstations;
            newMapEquipments.completeSubstationsInfos([]);
        }
        if (action.newHvdcLines) {
            newMapEquipments.hvdcLines = action.newHvdcLines;
            newMapEquipments.completeHvdcLinesInfos([]);
        }
        state.mapEquipments = newMapEquipments;
    });

    builder.addCase(RESET_MAP_EQUIPMENTS, (state, _action: ResetMapEquipmentsAction) => {
        state.mapEquipments = undefined;
        state.isMapEquipmentsInitialized = false;
    });

    builder.addCase(UPDATE_TABLE_DEFINITION, (state, action: UpdateTableDefinitionAction) => {
        const { newTableDefinition } = action;
        const existingTableDefinition = state.tables.definitions.find(
            (tabDef) => tabDef.uuid === newTableDefinition.uuid
        );
        if (existingTableDefinition) {
            Object.assign(existingTableDefinition, newTableDefinition);
        } else {
            state.tables.definitions.push(newTableDefinition as Draft<SpreadsheetTabDefinition>);
            // Set as active if it's the unique tab or no tab is currently active
            if (state.tables.definitions.length === 1 || !state.tables.activeTabUuid) {
                state.tables.activeTabUuid = newTableDefinition.uuid;
            }
        }
    });

    builder.addCase(SET_ACTIVE_SPREADSHEET_TAB, (state, action: SetActiveSpreadsheetTabAction) => {
        state.tables.activeTabUuid = action.tabUuid;
    });

    builder.addCase(SET_ADDED_SPREADSHEET_TAB, (state, action: SetAddedSpreadsheetTabAction) => {
        state.tables.addedTable = action.tabUuid;
    });

    builder.addCase(UPDATE_TABLE_COLUMNS, (state, action: UpdateTableColumnsAction) => {
        const { spreadsheetConfigUuid, columns } = action;
        const existingTableDefinition = state.tables.definitions.find(
            (tabDef) => tabDef.uuid === spreadsheetConfigUuid
        );
        if (existingTableDefinition) {
            existingTableDefinition.columns = columns;
        }
    });

    builder.addCase(RENAME_TABLE_DEFINITION, (state, action: RenameTableDefinitionAction) => {
        const tableDefinition = state.tables.definitions.find((tabDef) => tabDef.uuid === action.tabUuid);
        if (tableDefinition) {
            tableDefinition.name = action.newName;
        }
    });

    builder.addCase(INIT_TABLE_DEFINITIONS, (state, action: InitTableDefinitionsAction) => {
        state.tables.uuid = action.collectionUuid;
        state.tables.definitions = action.tableDefinitions;
        const isValidAddedTable = state.tables.addedTable
            ? action.tableDefinitions.some((tabDef) => tabDef.uuid === state.tables.addedTable)
            : false;
        if (isValidAddedTable) {
            state.tables.activeTabUuid = state.tables.addedTable;
        } else if (action.activeTabUuid !== undefined) {
            const isValidRestoredTab = action.activeTabUuid
                ? action.tableDefinitions.some((tabDef) => tabDef.uuid === action.activeTabUuid)
                : false;
            state.tables.activeTabUuid = isValidRestoredTab
                ? action.activeTabUuid
                : (action.tableDefinitions[0]?.uuid ?? null);
        } else {
            const isValidActiveTab = state.tables.activeTabUuid
                ? action.tableDefinitions.some((tabDef) => tabDef.uuid === state.tables.activeTabUuid)
                : false;
            if (!isValidActiveTab) {
                state.tables.activeTabUuid =
                    action.tableDefinitions.length > 0 ? action.tableDefinitions[0].uuid : null;
            }
        }
        state.tables.addedTable = null;
        state.tableFilters.columnsFilters[TableType.Spreadsheet] = Object.values(action.tableDefinitions)
            .map((tabDef) => tabDef.uuid)
            .reduce(
                (acc, tabUuid) => ({
                    ...acc,
                    [tabUuid]: action?.tablesFilters?.[tabUuid] ?? [],
                }),
                {}
            );
        state[TABLE_SORT_STORE][SPREADSHEET_SORT_STORE] = Object.values(action.tableDefinitions)
            .map((tabDef) => tabDef.uuid)
            .reduce((acc, tabUuid) => {
                acc[tabUuid] = [
                    {
                        colId: action?.tablesSorts?.[tabUuid]?.[0]?.colId ?? 'id',
                        sort: action?.tablesSorts?.[tabUuid]?.[0]?.sort ?? SortWay.ASC,
                    },
                ];
                return acc;
            }, {} as TableSortConfig);
        const spreadsheetGlobalFilters = action.globalFilters ?? {};
        Object.entries(spreadsheetGlobalFilters).forEach(([tabUuid, filters]) => {
            const selectedFilters = filters.filter((f) => !f.unselectedDate);
            const recentFilters = filters.filter((f) => !!f.unselectedDate);
            state.tableFilters.globalFilters[tabUuid] = {
                selected: selectedFilters.map(getGlobalFilterId),
                recents: buildSortedRecents(recentFilters),
            };
            registerGlobalFilterOptions(state.globalFilterOptions, filters);
        });
    });

    builder.addCase(REORDER_TABLE_DEFINITIONS, (state, action: ReorderTableDefinitionsAction) => {
        const reorderedTabs = action.definitions;

        // Create a map of existing tabs to preserve their references
        const existingTabsMap = new Map(state.tables.definitions.map((tab) => [tab.uuid, tab]));

        // Use the exact same object references in the new order
        state.tables.definitions = reorderedTabs.map((newTab) => existingTabsMap.get(newTab.uuid) || newTab);
    });

    builder.addCase(REMOVE_TABLE_DEFINITION, (state, action: RemoveTableDefinitionAction) => {
        const removedTable = state.tables.definitions[action.tabIndex];

        // Create a new array without the removed tab while preserving object references
        const newDefinitions = state.tables.definitions.filter((_, idx) => idx !== action.tabIndex);

        // Replace the definitions array with the new one
        state.tables.definitions = newDefinitions;

        if (state.tableFilters.columnsFilters[TableType.Spreadsheet]) {
            delete state.tableFilters.columnsFilters[TableType.Spreadsheet][removedTable.uuid];
        }

        if (state[TABLE_SORT_STORE][SPREADSHEET_SORT_STORE]) {
            delete state[TABLE_SORT_STORE][SPREADSHEET_SORT_STORE][removedTable.name];
        }

        delete state.calculationSelections[removedTable.uuid];
    });

    builder.addCase(
        LOAD_NETWORK_MODIFICATION_TREE_SUCCESS,
        (state, action: LoadNetworkModificationTreeSuccessAction) => {
            state.networkModificationTreeModel = action.networkModificationTreeModel;
            state.isNetworkModificationTreeModelUpToDate = true;
            state.reloadMapNeeded = true;
        }
    );

    builder.addCase(
        NETWORK_MODIFICATION_TREE_NODES_REORDER,
        (state, action: NetworkModificationTreeNodesReorderAction) => {
            if (state.networkModificationTreeModel) {
                let newModel = state.networkModificationTreeModel.newSharedForUpdate();
                if (newModel.reorderChildrenNodes(action.parentNodeId, action.nodeIds)) {
                    state.networkModificationTreeModel = newModel;
                }
            }
        }
    );

    builder.addCase(NETWORK_MODIFICATION_TREE_NODE_ADDED, (state, action: NetworkModificationTreeNodeAddedAction) => {
        if (state.networkModificationTreeModel) {
            let newModel = state.networkModificationTreeModel.newSharedForUpdate();
            newModel.addChild(
                action.networkModificationTreeNode,
                action.parentNodeId,
                action.insertMode,
                action.referenceNodeId
            );
            state.networkModificationTreeModel = newModel;
            // check if added node is the new parent of the current Node
            if (
                state.currentTreeNode?.id &&
                action.networkModificationTreeNode?.childrenIds?.includes(state.currentTreeNode?.id)
            ) {
                // Then must overwrite currentTreeNode to set new parentId
                synchCurrentTreeNode(state, state.currentTreeNode?.id);
            }
        }
    });

    builder.addCase(NETWORK_MODIFICATION_TREE_NODE_MOVED, (state, action: NetworkModificationTreeNodeMovedAction) => {
        if (state.networkModificationTreeModel) {
            let newModel = state.networkModificationTreeModel.newSharedForUpdate();
            newModel.removeNodes([action.networkModificationTreeNode.id]);
            newModel.addChild(
                action.networkModificationTreeNode,
                action.parentNodeId,
                action.insertMode,
                action.referenceNodeId
            );
            state.networkModificationTreeModel = newModel;
            // check if added node is the new parent of the current Node
            if (
                state.currentTreeNode?.id &&
                action.networkModificationTreeNode?.childrenIds?.includes(state.currentTreeNode?.id)
            ) {
                // Then must overwrite currentTreeNode to set new parentId
                synchCurrentTreeNode(state, state.currentTreeNode?.id);
            }
        }
    });

    builder.addCase(NETWORK_MODIFICATION_HANDLE_SUBTREE, (state, action: NetworkModificationHandleSubtreeAction) => {
        if (state.networkModificationTreeModel) {
            let newModel = state.networkModificationTreeModel.newSharedForUpdate();
            unravelSubTree(newModel, action.parentNodeId, action.networkModificationTreeNodes);
            state.networkModificationTreeModel = newModel;
        }
    });

    builder.addCase(
        NETWORK_MODIFICATION_TREE_NODES_REMOVED,
        (state, action: NetworkModificationTreeNodesRemovedAction) => {
            if (state.networkModificationTreeModel) {
                let newModel = state.networkModificationTreeModel.newSharedForUpdate() as NetworkModificationTreeModel;

                //we assume all the deleted nodes are contiguous, so the new parent selected will be the nearest upstream node.
                //in the future, if the deleted nodes are no longer contiguous we will need another implementation
                const nextCurrentNodeUuid = newModel.treeNodes
                    .filter((node) => action.networkModificationTreeNodes.includes(node.id))
                    .map((node) => node.parentId)
                    .find((parentId) => !action.networkModificationTreeNodes.includes(parentId as UUID));

                newModel.removeNodes(action.networkModificationTreeNodes);
                state.networkModificationTreeModel = newModel;

                // check if current node is in the nodes deleted list
                if (
                    action.networkModificationTreeNodes.includes(
                        // @ts-expect-error TODO: what to do if current node null?
                        state.currentTreeNode?.id
                    )
                ) {
                    synchCurrentTreeNode(state, nextCurrentNodeUuid as UUID);
                } // check if parent node of the current node is in the nodes deleted list
                else if (
                    action.networkModificationTreeNodes.includes(
                        // @ts-expect-error TODO: what to do if current node null?
                        state.currentTreeNode?.parentId
                    )
                ) {
                    // Then must overwrite currentTreeNode to get new parentId
                    synchCurrentTreeNode(state, state.currentTreeNode?.id);
                }
            }
        }
    );

    builder.addCase(
        NETWORK_MODIFICATION_TREE_NODES_UPDATED,
        (state, action: NetworkModificationTreeNodesUpdatedAction) => {
            if (state.networkModificationTreeModel) {
                let newModel = state.networkModificationTreeModel.newSharedForUpdate();
                newModel.updateNodes(action.networkModificationTreeNodes);
                state.networkModificationTreeModel = newModel;
                // check if current node is in the nodes updated list
                if (action.networkModificationTreeNodes.find((node) => node.id === state.currentTreeNode?.id)) {
                    synchCurrentTreeNode(state, state.currentTreeNode?.id);
                    // current node has changed, then will need to reload Geo Data
                    state.reloadMapNeeded = true;
                }
            }
        }
    );

    builder.addCase(MAP_DATA_LOADING, (state, action: MapDataLoadingAction) => {
        state.mapDataLoading = action.mapDataLoading;
    });

    builder.addCase(SELECT_THEME, (state, action: SelectThemeAction) => {
        state[PARAM_THEME] = action[PARAM_THEME];
        saveLocalStorageTheme(state[PARAM_THEME]);
    });

    builder.addCase(SELECT_LANGUAGE, (state, action: SelectLanguageAction) => {
        state[PARAM_LANGUAGE] = action[PARAM_LANGUAGE];
        saveLocalStorageLanguage(state[PARAM_LANGUAGE]);
    });

    builder.addCase(SELECT_COMPUTED_LANGUAGE, (state, action: SelectComputedLanguageAction) => {
        state.computedLanguage = action.computedLanguage;
    });

    builder.addCase(SET_PARAMS_LOADED, (state, action: SetParamsLoadedAction) => {
        state[PARAMS_LOADED] = action[PARAMS_LOADED];
    });

    builder.addCase(
        UPDATE_NETWORK_VISUALIZATION_PARAMETERS,
        (state, action: UpdateNetworkVisualizationParametersAction) => {
            state.networkVisualizationsParameters = action.parameters;
        }
    );

    builder.addCase(USE_NAME, (state, action: UseNameAction) => {
        state[PARAM_USE_NAME] = action[PARAM_USE_NAME];
    });

    builder.addCase(USER, (state, action: UserAction) => {
        state.user = action.user;
    });

    builder.addCase(ENABLE_DEVELOPER_MODE, (state, action: EnableDeveloperModeAction) => {
        state[PARAM_DEVELOPER_MODE] = action[PARAM_DEVELOPER_MODE];
    });

    builder.addCase(UNAUTHORIZED_USER_INFO, (state, action: UnauthorizedUserAction) => {
        state.authenticationRouterError = action.authenticationRouterError;
    });

    builder.addCase(LOGOUT_ERROR, (state, action: LogoutErrorAction) => {
        state.authenticationRouterError = action.authenticationRouterError;
    });

    builder.addCase(USER_VALIDATION_ERROR, (state, action: UserValidationErrorAction) => {
        state.authenticationRouterError = action.authenticationRouterError;
    });

    builder.addCase(RESET_AUTHENTICATION_ROUTER_ERROR, (state, _action: AuthenticationRouterErrorAction) => {
        state.authenticationRouterError = null;
    });

    builder.addCase(SHOW_AUTH_INFO_LOGIN, (state, action: ShowAuthenticationRouterLoginAction) => {
        state.showAuthenticationRouterLogin = action.showAuthenticationRouterLogin;
    });

    builder.addCase(SET_RELOAD_MAP_NEEDED, (state, action: SetReloadMapNeededAction) => {
        state.reloadMapNeeded = action.reloadMapNeeded;
    });

    builder.addCase(MAP_EQUIPMENTS_INITIALIZED, (state, action: MapEquipmentsInitializedAction) => {
        state.isMapEquipmentsInitialized = action.newValue;
    });

    builder.addCase(CURRENT_TREE_NODE, (state, action: CurrentTreeNodeAction) => {
        state.currentTreeNode = action.currentTreeNode;
        state.reloadMapNeeded = true;
        // keep track of the selected node to restore it when the study is opened again (page reload for example)
        if (state.studyUuid && action.currentTreeNode?.id) {
            saveLastTreeNodeUuid(state.studyUuid, action.currentTreeNode.id);
        }
    });

    builder.addCase(HIGHLIGHT_MODIFICATION, (state, action: HighlightModificationAction) => {
        state.highlightedModificationUuid = action.highlightedModificationUuid;
    });

    builder.addCase(CURRENT_ROOT_NETWORK_UUID, (state, action: CurrentRootNetworkUuidAction) => {
        if (state.currentRootNetworkUuid !== action.currentRootNetworkUuid) {
            state.currentRootNetworkUuid = action.currentRootNetworkUuid;
            state.isNetworkModificationTreeModelUpToDate = false;
        }
    });

    builder.addCase(SET_ROOT_NETWORKS, (state, action: SetRootNetworksAction) => {
        state.rootNetworks = action.rootNetworks;
    });

    builder.addCase(NODE_SELECTION_FOR_COPY, (state, action: NodeSelectionForCopyAction) => {
        const nodeSelectionForCopy = action.nodeSelectionForCopy;
        if (nodeSelectionForCopy.sourceStudyUuid === state.studyUuid && nodeSelectionForCopy.nodeId) {
            if (
                nodeSelectionForCopy.copyType === CopyType.SUBTREE_COPY ||
                nodeSelectionForCopy.copyType === CopyType.SUBTREE_CUT
            ) {
                nodeSelectionForCopy.allChildren = getAllChildren(
                    state.networkModificationTreeModel,
                    nodeSelectionForCopy.nodeId
                ).map((child) => ({
                    id: child.id,
                    nodeType: child.data.nodeType,
                }));
            }
            nodeSelectionForCopy.nodeType = getNetworkModificationNode(
                state.networkModificationTreeModel,
                nodeSelectionForCopy.nodeId
            )?.data.nodeType;
        }
        state.nodeSelectionForCopy = nodeSelectionForCopy;
    });

    builder.addCase(COPIED_NETWORK_MODIFICATIONS, (state, action: CopiedNetworkModificationsAction) => {
        state.copiedNetworkModifications = action.copiedNetworkModifications;
    });

    builder.addCase(CENTER_ON_SUBSTATION, (state, action: CenterOnSubstationAction) => {
        state.centerOnSubstation = action.centerOnSubstation;
    });

    builder.addCase(SET_MONO_ROOT_STUDY, (state, action: SetMonoRootStudyAction) => {
        state.isMonoRootStudy = action.isMonoRootStudy;
    });

    builder.addCase(ADD_SPREADSHEET_LOADED_NODES_IDS, (state, action: AddSpreadsheetLoadedNodesIdsAction) => {
        state.spreadsheetNetwork.nodesIds = [...state.spreadsheetNetwork.nodesIds, ...action.nodesIds];
    });

    builder.addCase(REMOVE_SPREADSHEET_LOADED_NODES_IDS, (state, action: RemoveSpreadsheetLoadedNodesIdsAction) => {
        const newNodesIds = new Set(state.spreadsheetNetwork.nodesIds);
        for (const nodeId of action.nodesIds) {
            newNodesIds.delete(nodeId);
        }
        state.spreadsheetNetwork.nodesIds = [...newNodesIds];
    });

    builder.addCase(LOAD_EQUIPMENTS, (state, action: LoadEquipmentsAction) => {
        (
            Object.entries(action.spreadsheetEquipmentByNodes) as Entries<
                LoadEquipmentsAction['spreadsheetEquipmentByNodes']
            >
        ).forEach(([nodeId, equipments]) => {
            state.spreadsheetNetwork.equipments[action.equipmentType].equipmentsByNodeId[nodeId] = equipments;
        });
        state.spreadsheetNetwork.equipments[action.equipmentType].isInitialized = true;
    });

    builder.addCase(REMOVE_NODE_DATA, (state, action: RemoveNodeDataAction) => {
        const { equipmentsByNodeId } = state.spreadsheetNetwork.equipments[action.spreadsheetEquipmentType];

        // Remove entries in equipmentsByNodeId where the key is in nodeIdsToRemove
        const updatedEquipmentsByNodeId = Object.fromEntries(
            Object.entries(equipmentsByNodeId).filter(([nodeId]) => !action.nodesIdToRemove.includes(nodeId))
        );

        state.spreadsheetNetwork.equipments[action.spreadsheetEquipmentType].equipmentsByNodeId =
            updatedEquipmentsByNodeId;
    });

    builder.addCase(REMOVE_EQUIPMENT_DATA, (state, action: RemoveEquipmentDataAction) => {
        state.spreadsheetNetwork.equipments[action.equipmentType] = emptySpreadsheetEquipmentsByNodes;
    });

    builder.addCase(SET_SPREADSHEET_FETCHING, (state, action: SetSpreadsheetFetchingAction) => {
        state.spreadsheetNetwork.equipments[action.spreadsheetEquipmentType].isFetching = action.isFetching;
    });

    builder.addCase(UPDATE_EQUIPMENTS, (state, action: UpdateEquipmentsAction) => {
        // for now, this action receives an object containing all equipments from a substation
        // it will be modified when the notifications received after a network modification are more precise
        // updatedEquipmentType: type of equipment updated
        // equipments: list of updated equipments of type <equipmentType>
        for (const [updatedEquipmentType, equipments] of Object.entries(action.equipments) as [
            EquipmentUpdateType,
            Identifiable[],
        ][]) {
            let updatedEquipments;
            if (Array.isArray(equipments)) {
                updatedEquipments = equipments;
            } else {
                updatedEquipments = [equipments];
            }

            const equipmentType = getEquipmentTypeFromUpdateType(updatedEquipmentType);
            if (!equipmentType) {
                continue;
            }
            const currentEquipment: Record<string, Identifiable> | undefined =
                state.spreadsheetNetwork.equipments[equipmentType]?.equipmentsByNodeId[action.nodeId];

            // if the <equipmentType> equipments are not loaded into the store yet, we don't have to update them
            if (currentEquipment) {
                // Format the updated equipments to match the table format
                const formattedEquipments = mapSpreadsheetEquipments(equipmentType, updatedEquipments);

                if (equipmentType === SpreadsheetEquipmentType.BUS) {
                    // before updating with the new buses, we must delete all the existing ones corresponding
                    // to the updated voltage levels
                    const vlIdsOfBusesToDelete = new Set<string>(
                        (action.equipments as Record<EquipmentUpdateType, Identifiable[]>)[
                            EquipmentUpdateType.VOLTAGE_LEVELS
                        ].map((vl) => vl.id)
                    );
                    for (const busId in currentEquipment) {
                        if (vlIdsOfBusesToDelete.has((currentEquipment[busId] as any)[VOLTAGE_LEVEL_ID])) {
                            delete state.spreadsheetNetwork.equipments[SpreadsheetEquipmentType.BUS].equipmentsByNodeId[
                                action.nodeId
                            ][busId];
                        }
                    }
                }

                //since substations data contains voltage level ones, they have to be treated separately
                if (equipmentType === SpreadsheetEquipmentType.SUBSTATION) {
                    const [updatedSubstations, updatedVoltageLevels] = updateSubstationsAndVoltageLevels(
                        state.spreadsheetNetwork.equipments[EquipmentType.SUBSTATION].equipmentsByNodeId[
                            action.nodeId
                        ] as Record<string, Substation>,
                        state.spreadsheetNetwork.equipments[EquipmentType.VOLTAGE_LEVEL].equipmentsByNodeId[
                            action.nodeId
                        ],
                        formattedEquipments as Record<string, Substation>
                    );

                    if (updatedSubstations != null) {
                        state.spreadsheetNetwork.equipments[EquipmentType.SUBSTATION].equipmentsByNodeId[
                            action.nodeId
                        ] = updatedSubstations;
                    }
                    if (updatedVoltageLevels != null) {
                        state.spreadsheetNetwork.equipments[EquipmentType.VOLTAGE_LEVEL].equipmentsByNodeId[
                            action.nodeId
                        ] = updatedVoltageLevels;
                    }
                } else {
                    state.spreadsheetNetwork.equipments[equipmentType].equipmentsByNodeId[action.nodeId] =
                        updateEquipments(currentEquipment, formattedEquipments);
                }
            }
        }
    });

    builder.addCase(DELETE_EQUIPMENTS, (state, action: DeleteEquipmentsAction) => {
        action.equipments.forEach(({ equipmentType: equipmentToDeleteType, equipmentId: equipmentToDeleteId }) => {
            if (
                // If we delete a line or a two windings transformer we also have to delete it from branch type
                (equipmentToDeleteType === SpreadsheetEquipmentType.LINE ||
                    equipmentToDeleteType === SpreadsheetEquipmentType.TWO_WINDINGS_TRANSFORMER) &&
                state.spreadsheetNetwork.equipments[SpreadsheetEquipmentType.BRANCH]?.equipmentsByNodeId[action.nodeId]
            ) {
                delete state.spreadsheetNetwork.equipments[SpreadsheetEquipmentType.BRANCH].equipmentsByNodeId[
                    action.nodeId
                ][equipmentToDeleteId];
            } else if (equipmentToDeleteType === SpreadsheetEquipmentType.VOLTAGE_LEVEL) {
                const currentSubstations = state.spreadsheetNetwork.equipments[SpreadsheetEquipmentType.SUBSTATION]
                    .equipmentsByNodeId[action.nodeId] as Record<string, Substation> | null;
                if (currentSubstations != null) {
                    state.spreadsheetNetwork.equipments[SpreadsheetEquipmentType.SUBSTATION].equipmentsByNodeId[
                        action.nodeId
                    ] = updateSubstationAfterVLDeletion(currentSubstations, equipmentToDeleteId);
                }
                // since we don't receive deleted buses ids in the notifications
                // we have to check buses connected to the deleted voltage level and delete them
                const currentBuses = state.spreadsheetNetwork.equipments[SpreadsheetEquipmentType.BUS]
                    .equipmentsByNodeId[action.nodeId] as Record<string, Bus> | null;
                if (currentBuses != null) {
                    state.spreadsheetNetwork.equipments[SpreadsheetEquipmentType.BUS].equipmentsByNodeId[
                        action.nodeId
                    ] = updateBusesAfterVLDeletion(currentBuses, equipmentToDeleteId);
                }
            }
            if (state.spreadsheetNetwork.equipments[equipmentToDeleteType]?.equipmentsByNodeId[action.nodeId]) {
                delete state.spreadsheetNetwork.equipments[equipmentToDeleteType].equipmentsByNodeId[action.nodeId][
                    equipmentToDeleteId
                ];
            }
        });
    });

    builder.addCase(RESET_EQUIPMENTS, (state, _action: ResetEquipmentsAction) => {
        state.spreadsheetNetwork = {
            ...initialSpreadsheetNetworkState,
        };
    });
    builder.addCase(RESET_EQUIPMENTS_BY_TYPES, (state, action: ResetEquipmentsByTypesAction) => {
        action.equipmentTypes.forEach((equipmentType) => {
            state.spreadsheetNetwork.equipments[equipmentType] = emptySpreadsheetEquipmentsByNodes;
        });
    });

    builder.addCase(RESET_EQUIPMENTS_POST_COMPUTATION, (state, _action: ResetEquipmentsPostComputationAction) => {
        state.spreadsheetNetwork = {
            nodesIds: [],
            equipments: {
                ...initialSpreadsheetNetworkState.equipments,
                [EquipmentType.SUBSTATION]: state.spreadsheetNetwork.equipments[EquipmentType.SUBSTATION],
                [EquipmentType.VOLTAGE_LEVEL]: state.spreadsheetNetwork.equipments[EquipmentType.VOLTAGE_LEVEL],
                [EquipmentType.HVDC_LINE]: state.spreadsheetNetwork.equipments[EquipmentType.HVDC_LINE],
            },
        };
    });

    builder.addCase(CLEAN_EQUIPMENTS, (state, action: CleanEquipmentsAction) => {
        if (
            action.equipmentType !== SpreadsheetEquipmentType.BRANCH &&
            action.equipmentType !== SpreadsheetEquipmentType.LINE &&
            action.equipmentType !== SpreadsheetEquipmentType.TWO_WINDINGS_TRANSFORMER &&
            action.equipmentType !== SpreadsheetEquipmentType.GENERATOR &&
            action.equipmentType !== SpreadsheetEquipmentType.BUS
        ) {
            return;
        }
        let propsToClean;
        switch (action.equipmentType) {
            case SpreadsheetEquipmentType.GENERATOR: {
                const options = state.spreadsheetOptionalLoadingParameters[SpreadsheetEquipmentType.GENERATOR];
                propsToClean = {};
                if (!options.regulatingTerminal) {
                    propsToClean = {
                        regulationType: undefined,
                        regulatingTerminalVlName: undefined,
                        regulatingTerminalConnectableId: undefined,
                        regulatingTerminalConnectableType: undefined,
                        regulatingTerminalVlId: undefined,
                    };
                }
                if (!options.bus) {
                    propsToClean = { ...propsToClean, bus: undefined };
                }
                break;
            }
            case SpreadsheetEquipmentType.LINE: {
                const options = state.spreadsheetOptionalLoadingParameters[SpreadsheetEquipmentType.LINE];
                propsToClean = {};
                if (!options.operationalLimitsGroups) {
                    propsToClean = {
                        operationalLimitsGroup1: undefined,
                        operationalLimitsGroup1Names: undefined,
                        operationalLimitsGroup2: undefined,
                        operationalLimitsGroup2Names: undefined,
                    };
                }
                if (!options.bus) {
                    propsToClean = { ...propsToClean, bus1: undefined, bus2: undefined };
                }
                break;
            }
            case SpreadsheetEquipmentType.TWO_WINDINGS_TRANSFORMER:
            case SpreadsheetEquipmentType.BRANCH:
                propsToClean = {
                    operationalLimitsGroup1: undefined,
                    operationalLimitsGroup1Names: undefined,
                    operationalLimitsGroup2: undefined,
                    operationalLimitsGroup2Names: undefined,
                };
                break;
            case SpreadsheetEquipmentType.BUS:
                propsToClean = {
                    synchronousComponentNum: undefined,
                    connectedComponentNum: undefined,
                };
        }
        state.spreadsheetNetwork.nodesIds.forEach((nodeId: UUID) => {
            state.spreadsheetNetwork.equipments[action.equipmentType].equipmentsByNodeId[nodeId] = Object.values(
                state.spreadsheetNetwork.equipments[action.equipmentType].equipmentsByNodeId[nodeId]
            ).reduce(
                (acc, eq) => {
                    acc[eq.id] = {
                        ...eq,
                        ...propsToClean,
                    };
                    return acc;
                },
                {} as Record<string, any> // Has to be typed as any until we define specific types for all DTOs
            );
        });
    });

    builder.addCase(SET_COMPUTING_STATUS, (state, action: SetComputingStatusAction) => {
        state.computingStatus[action.computingType] = action.runningStatus;
    });

    builder.addCase(
        SET_COMPUTING_STATUS_INFOS,
        (state, action: SetComputingStatusParametersAction<ParameterizedComputingType>) => {
            state.computingStatusParameters[action.computingType] = action.computingStatusParameters;
        }
    );

    builder.addCase(SET_COMPUTATION_STARTING, (state, action: SetComputationStartingAction) => {
        state.computationStarting = action.computationStarting;
    });

    builder.addCase(SET_OPTIONAL_SERVICES, (state, action: SetOptionalServicesAction) => {
        state.optionalServices = action.optionalServices;
    });

    builder.addCase(
        SET_ONE_BUS_SHORTCIRCUIT_ANALYSIS_CONTEXT,
        (state, action: SetOneBusShortcircuitAnalysisContextAction) => {
            const { type: _, ...context } = action;
            state.oneBusShortCircuitAnalysisContext = context;
        }
    );

    builder.addCase(SET_ROOT_NETWORK_INDEXATION_STATUS, (state, action: SetRootNetworkIndexationStatusAction) => {
        state.rootNetworkIndexationStatus = action.rootNetworkIndexationStatus;
    });

    builder.addCase(ADD_TO_GLOBAL_FILTER_OPTIONS, (state, action: AddToGlobalFilterOptionsAction) => {
        action.globalFilters.forEach((filter) => {
            const existingIndex = state.globalFilterOptions.findIndex((obj) => obj.id === filter.id);
            if (existingIndex >= 0) {
                state.globalFilterOptions[existingIndex] = filter;
            } else {
                state.globalFilterOptions.push(filter);
            }
        });
    });

    builder.addCase(REMOVE_FROM_GLOBAL_FILTER_OPTIONS, (state, action: RemoveFromGlobalFilterOptionsAction) => {
        state.globalFilterOptions = state.globalFilterOptions.filter((opt) => opt.id !== action.id);
        // We also need to remove it from the selected and recent filters for each table.
        for (const key of Object.keys(state.tableFilters.globalFilters)) {
            const tableState = state.tableFilters.globalFilters[key];
            tableState.selected = tableState.selected?.filter((id) => id !== action.id) ?? [];
            tableState.recents = tableState.recents?.filter((r) => r.id !== action.id) ?? [];
        }
    });

    builder.addCase(SET_LAST_COMPLETED_COMPUTATION, (state, action: SetLastCompletedComputationAction) => {
        state.lastCompletedComputation = action.lastCompletedComputation;
    });

    builder.addCase(SECURITY_ANALYSIS_RESULT_PAGINATION, (state, action: SecurityAnalysisResultPaginationAction) => {
        state[SECURITY_ANALYSIS_PAGINATION_STORE_FIELD][action.paginationTab] =
            action[SECURITY_ANALYSIS_PAGINATION_STORE_FIELD];
    });

    builder.addCase(RESET_SECURITY_ANALYSIS_PAGINATION, (state, _action: ResetSecurityAnalysisPaginationAction) => {
        // Reset all security analysis tabs to page 0 but keep their rowsPerPage
        SECURITY_ANALYSIS_TABS.forEach((tab) => {
            const currentPagination = state[SECURITY_ANALYSIS_PAGINATION_STORE_FIELD][tab];
            state[SECURITY_ANALYSIS_PAGINATION_STORE_FIELD][tab] = {
                page: 0,
                rowsPerPage: currentPagination.rowsPerPage,
            };
        });
    });

    builder.addCase(
        SENSITIVITY_ANALYSIS_RESULT_PAGINATION,
        (state, action: SensitivityAnalysisResultPaginationAction) => {
            state[SENSITIVITY_ANALYSIS_PAGINATION_STORE_FIELD][action.paginationTab] =
                action[SENSITIVITY_ANALYSIS_PAGINATION_STORE_FIELD];
        }
    );

    builder.addCase(
        RESET_SENSITIVITY_ANALYSIS_PAGINATION,
        (state, _action: ResetSensitivityAnalysisPaginationAction) => {
            // Reset all sensitivity analysis tabs to page 0 but keep their rowsPerPage
            SENSITIVITY_ANALYSIS_TABS.forEach((tab) => {
                const currentPagination = state[SENSITIVITY_ANALYSIS_PAGINATION_STORE_FIELD][tab];
                state[SENSITIVITY_ANALYSIS_PAGINATION_STORE_FIELD][tab] = {
                    page: 0,
                    rowsPerPage: currentPagination.rowsPerPage,
                };
            });
        }
    );

    builder.addCase(
        SHORTCIRCUIT_ANALYSIS_RESULT_PAGINATION,
        (state, action: ShortcircuitAnalysisResultPaginationAction) => {
            state[SHORTCIRCUIT_ANALYSIS_PAGINATION_STORE_FIELD][action.paginationTab] =
                action[SHORTCIRCUIT_ANALYSIS_PAGINATION_STORE_FIELD];
        }
    );

    builder.addCase(
        RESET_SHORTCIRCUIT_ANALYSIS_PAGINATION,
        (state, _action: ResetShortcircuitAnalysisPaginationAction) => {
            // Reset all shortcircuit analysis tabs to page 0 but keep their rowsPerPage
            SHORTCIRCUIT_ANALYSIS_TABS.forEach((tab) => {
                const currentPagination = state[SHORTCIRCUIT_ANALYSIS_PAGINATION_STORE_FIELD][tab];
                state[SHORTCIRCUIT_ANALYSIS_PAGINATION_STORE_FIELD][tab] = {
                    page: 0,
                    rowsPerPage: currentPagination.rowsPerPage,
                };
            });
        }
    );
    builder.addCase(PCCMIN_ANALYSIS_RESULT_PAGINATION, (state, action: PccminAnalysisResultPaginationAction) => {
        state[PCCMIN_ANALYSIS_PAGINATION_STORE_FIELD][action.paginationTab] =
            action[PCCMIN_ANALYSIS_PAGINATION_STORE_FIELD];
    });

    builder.addCase(RESET_PCCMIN_ANALYSIS_PAGINATION, (state, _action: ResetPccminAnalysisPaginationAction) => {
        // Reset all PccMin tabs to page 0, keep rowsPerPage
        for (const tab of PCCMIN_ANALYSIS_TABS) {
            const currentPagination = state[PCCMIN_ANALYSIS_PAGINATION_STORE_FIELD][tab];
            state[PCCMIN_ANALYSIS_PAGINATION_STORE_FIELD][tab] = {
                page: 0,
                rowsPerPage: currentPagination.rowsPerPage,
            };
        }
    });

    builder.addCase(RESET_LOGS_FILTER, (state, _action: ResetLogsFilterAction) => {
        state.tableFilters.columnsFilters[TableType.Logs] = {
            ...initialLogsFilterState,
        };
    });

    builder.addCase(LOGS_RESULT_PAGINATION, (state, action: LogsResultPaginationAction) => {
        state[LOGS_PAGINATION_STORE_FIELD][action.paginationTab] = action[LOGS_PAGINATION_STORE_FIELD];
    });

    builder.addCase(RESET_LOGS_PAGINATION, (state, _action: ResetLogsPaginationAction) => {
        // Reset all logs tabs to page 0 but keep their rowsPerPage
        Object.keys(COMPUTING_AND_NETWORK_MODIFICATION_TYPE).forEach((key) => {
            const reportType =
                COMPUTING_AND_NETWORK_MODIFICATION_TYPE[key as keyof typeof COMPUTING_AND_NETWORK_MODIFICATION_TYPE];
            const currentPagination = state[LOGS_PAGINATION_STORE_FIELD][reportType];
            state[LOGS_PAGINATION_STORE_FIELD][reportType] = {
                page: 0,
                rowsPerPage: currentPagination.rowsPerPage,
            };
        });
    });

    builder.addCase(UPDATE_SPREADSHEET_PARTIAL_DATA, (state, action: UpdateSpreadsheetPartialDataAction) => {
        state.spreadsheetOptionalLoadingParameters = action.newOptions;
    });

    builder.addCase(TABLE_SORT, (state, action: TableSortAction) => {
        state.tableSort[action.table] ??= {}; //  init on the fly
        state.tableSort[action.table][action.tab] = action.sort;
    });

    builder.addCase(ADD_SORT_FOR_NEW_SPREADSHEET, (state, action: AddSortForNewSpreadsheetAction) => {
        const { tabUuid, value } = action.payload;
        state.tableSort[SPREADSHEET_SORT_STORE][tabUuid] = value;
    });

    builder.addCase(UPDATE_COLUMNS_DEFINITION, (state, action: UpdateColumnsDefinitionsAction) => {
        const { colData } = action;

        // Retrieve the table definition by index
        const tableDefinition = state.tables.definitions.find((tabDef) => tabDef.uuid === colData.uuid);

        if (tableDefinition) {
            const existingColumnIndex = tableDefinition.columns.findIndex((col) => col.uuid === colData.value.uuid);

            if (existingColumnIndex !== -1) {
                // Update existing column
                tableDefinition.columns[existingColumnIndex] = colData.value;
            } else {
                // Add new column if not found
                tableDefinition.columns.push(colData.value);
            }
        }
    });

    builder.addCase(REMOVE_COLUMN_DEFINITION, (state, action: RemoveColumnDefinitionAction) => {
        const { uuid, value } = action.definition;
        const tableDefinition = state.tables.definitions.find((tabDef) => tabDef.uuid === uuid);
        const tableSort = state.tableSort[SPREADSHEET_SORT_STORE];
        const tableFilter = state.tableFilters.columnsFilters[TableType.Spreadsheet];

        if (tableDefinition) {
            tableDefinition.columns = tableDefinition.columns.filter((col) => col.id !== value);
        }
        // remove sort and filter for the removed column
        if (tableDefinition && tableSort[tableDefinition.name]) {
            tableSort[tableDefinition.name] = tableSort[tableDefinition.name].filter(
                (sort: { colId: string }) => sort.colId !== value
            );
        }
        if (tableDefinition && tableFilter?.[tableDefinition.uuid]) {
            tableFilter[tableDefinition.uuid] = tableFilter[tableDefinition.uuid].filter(
                (filter) => filter.column !== value
            );
        }
    });

    builder.addCase(INIT_OR_UPDATE_GLOBAL_FILTER, (state, action: InitOrUpdateGlobalFilterAction) => {
        // Replace global filters state only if different to avoid unnecessary re-render and re-fetch
        const currentState = state.tableFilters.globalFilters[action.tabUuid];

        // Selected filters
        const selectedFilters = action.filters.filter((f) => !f.unselectedDate);
        const newSelectedIds = selectedFilters.map(getGlobalFilterId);
        const currentSelectedIds = currentState?.selected;
        const areSelectedEqual =
            newSelectedIds.length === currentSelectedIds?.length &&
            newSelectedIds.every((id) => currentSelectedIds.includes(id)) &&
            currentSelectedIds.every((id) => newSelectedIds.includes(id));

        // Recent filters
        const recentFilters = action.filters.filter((f) => !!f.unselectedDate);
        const newRecents = buildSortedRecents(recentFilters);
        const currentRecents = currentState?.recents;
        const areRecentsEqual =
            newRecents.length === currentRecents?.length &&
            newRecents.every(
                (r, i) => r.id === currentRecents[i]?.id && r.unselectedDate === currentRecents[i]?.unselectedDate
            );

        // Update only if different
        if (!areSelectedEqual || !areRecentsEqual) {
            state.tableFilters.globalFilters[action.tabUuid] ??= { selected: [], recents: [] };
            if (!areSelectedEqual) {
                state.tableFilters.globalFilters[action.tabUuid].selected = newSelectedIds;
            }
            if (!areRecentsEqual) {
                state.tableFilters.globalFilters[action.tabUuid].recents = newRecents;
            }
        }

        registerGlobalFilterOptions(state.globalFilterOptions, action.filters);
    });

    builder.addCase(SET_CALCULATION_SELECTIONS, (state, action: SetCalculationSelectionsAction) => {
        state.calculationSelections = {
            ...state.calculationSelections,
            [action.tabUuid]: action.selections,
        };
    });

    builder.addCase(SELECT_SYNC_ENABLED, (state, action: SelectSyncEnabledAction) => {
        state.syncEnabled = action.syncEnabled;
    });

    builder.addCase(UPDATE_NODE_ALIASES, (state, action: UpdateNodeAliasesAction) => {
        state.nodeAliases = action.nodeAliases;
    });
    builder.addCase(SET_NODE_ACTIVITIES, (state, action: SetNodeActivitiesAction) => {
        state.nodeActivities = action.nodeActivities;
    });
    builder.addCase(UPDATE_ALIASED_NODES_VALIDITY, (state, action: UpdateAliasedNodesValidityAction) => {
        state.aliasedNodesValidity = action.aliasedNodesValidity;
    });
    builder.addCase(UPDATE_COLUMN_FILTERS, (state, action: UpdateColumnFiltersAction) => {
        const { filterType, filterSubType, filters } = action;
        state.tableFilters.columnsFilters[filterType] ??= {};
        state.tableFilters.columnsFilters[filterType][filterSubType] = filters;

        // Reset pagination to page 0 when column filters change
        switch (filterType) {
            case TableType.SecurityAnalysis:
                state[SECURITY_ANALYSIS_PAGINATION_STORE_FIELD][filterSubType as SecurityAnalysisTab].page = 0;
                break;
            case TableType.SensitivityAnalysis:
                state[SENSITIVITY_ANALYSIS_PAGINATION_STORE_FIELD][filterSubType as SensitivityAnalysisTab].page = 0;
                break;
            case TableType.ShortcircuitAnalysis:
                state[SHORTCIRCUIT_ANALYSIS_PAGINATION_STORE_FIELD][filterSubType as ShortcircuitAnalysisTab].page = 0;
                break;
            case TableType.PccMin:
                state[PCCMIN_ANALYSIS_PAGINATION_STORE_FIELD][filterSubType as PccminTab].page = 0;
                break;
        }
    });

    builder.addCase(ADD_GLOBAL_FILTERS, (state, action: AddGlobalFiltersAction) => {
        const { tableId, filterIds } = action;

        state.tableFilters.globalFilters[tableId] = addSelectedGlobalFiltersToTableState(
            state.tableFilters.globalFilters[tableId],
            filterIds
        );
    });

    builder.addCase(REMOVE_GLOBAL_FILTERS, (state, action: RemoveGlobalFiltersAction) => {
        const { tableId, filterIds } = action;

        state.tableFilters.globalFilters[tableId] = removeSelectedGlobalFiltersFromTableState(
            state.tableFilters.globalFilters[tableId],
            filterIds,
            state.globalFilterOptions
        );
    });

    builder.addCase(CLEAR_GLOBAL_FILTERS, (state, action: ClearGlobalFiltersAction) => {
        const { tableId } = action;
        state.tableFilters.globalFilters[tableId] = clearSelectedGlobalFiltersFromTableState(
            state.tableFilters.globalFilters[tableId],
            state.globalFilterOptions
        );
    });
    builder.addCase(
        MARK_NOT_FOUND_GLOBAL_FILTERS_AS_DELETED,
        (state, action: MarkNotFoundGlobalFiltersAsDeletedAction) => {
            const { globalFilters, tableId } = action;
            const result = markNotFoundGlobalFiltersAsDeletedInState(
                state.globalFilterOptions,
                state.tableFilters.globalFilters[tableId],
                globalFilters
            );

            state.globalFilterOptions = result.globalFilterOptions;
            if (result.tableState) {
                state.tableFilters.globalFilters[tableId] = result.tableState;
            }
        }
    );
});

function updateSubstationAfterVLDeletion(
    currentSubstations: Record<string, Substation>,
    VLToDeleteId: string
): Record<string, Substation> {
    const substationToUpdateId = Object.values(currentSubstations).find((sub) =>
        sub.voltageLevels.some((vl) => vl.id === VLToDeleteId)
    )?.id;
    if (substationToUpdateId) {
        currentSubstations[substationToUpdateId].voltageLevels = currentSubstations[
            substationToUpdateId
        ].voltageLevels.filter((vl) => vl.id !== VLToDeleteId);
    }

    return currentSubstations;
}

function updateBusesAfterVLDeletion(currentBuses: Record<string, Bus>, VLToDeleteId: string): Record<string, Bus> {
    for (const busId in currentBuses) {
        if (currentBuses[busId][VOLTAGE_LEVEL_ID] === VLToDeleteId) {
            delete currentBuses[busId];
        }
    }
    return currentBuses;
}

function updateSubstationsAndVoltageLevels(
    currentSubstations: Record<string, Substation>,
    currentVoltageLevels: Record<string, Identifiable>,
    newOrUpdatedSubstations: Record<string, Substation>
) {
    const updatedSubstations = updateEquipments(currentSubstations, newOrUpdatedSubstations);

    let updatedVoltageLevels = null;

    // if voltage levels are not loaded yet, we don't need to update them
    if (currentVoltageLevels != null) {
        const newOrUpdatedVoltageLevels = Object.values(newOrUpdatedSubstations).reduce(
            (acc, currentSub) => {
                currentSub.voltageLevels.forEach((vl) => {
                    acc[vl.id] = vl;
                });
                return acc;
            },
            {} as Record<string, Identifiable>
        );

        updatedVoltageLevels = updateEquipments(currentVoltageLevels, newOrUpdatedVoltageLevels);
    }

    return [updatedSubstations, updatedVoltageLevels];
}

function updateEquipments(
    currentEquipments: Record<string, Identifiable>,
    newOrUpdatedEquipments: Record<string, Identifiable>
) {
    Object.entries(newOrUpdatedEquipments).forEach(([id, equipment]) => {
        currentEquipments[id] = equipment;
    });
    return currentEquipments;
}

function synchCurrentTreeNode(state: Draft<AppState>, nextCurrentNodeUuid?: UUID) {
    const nextCurrentNode = state.networkModificationTreeModel?.treeNodes.find(
        (node: CurrentTreeNode) => node?.id === nextCurrentNodeUuid
    );

    //  we need to overwrite state.currentTreeNode to consider label change for example.
    if (nextCurrentNode) {
        state.currentTreeNode = { ...nextCurrentNode };
        /**
         * we need to sync the current tree node uuid to localStorage
         * to avoid having deleted node selected in other tabs for example.
         */
        if (state.studyUuid) {
            saveLastTreeNodeUuid(state.studyUuid, nextCurrentNode.id);

            if (state.syncEnabled) {
                saveStudyNavigationSync(state.studyUuid, { treeNodeUuid: nextCurrentNode.id });
            }
        }
    }
}

function unravelSubTree(
    treeModel: NetworkModificationTreeModel,
    subtreeParentId: UUID,
    node: NetworkModificationNodeData | RootNodeData | null
) {
    if (node) {
        if (treeModel.treeNodes.find((el) => el.id === node.id)) {
            treeModel.removeNodes([node.id]);
        }
        treeModel.addChild(node, subtreeParentId, NodeInsertModes.NewBranch, subtreeParentId, true);

        if (node.children.length > 0) {
            node.children.forEach((child) => {
                unravelSubTree(treeModel, node.id, child);
            });
        }
    }
}
