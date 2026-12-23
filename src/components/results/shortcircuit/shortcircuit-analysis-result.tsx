/**
 * Copyright (c) 2023, RTE (http://www.rte-france.com)
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

import { useSelector } from 'react-redux';
import { useIntl } from 'react-intl';
import { Button } from '@mui/material';
import {
    DisplayedColumnsChangedEvent,
    GridReadyEvent,
    ICellRendererParams,
    RowDataUpdatedEvent,
} from 'ag-grid-community';
import {
    buildValidGlobalFilters,
    ComputingType,
    convertFilterValues,
    FROM_COLUMN_TO_FIELD,
    FROM_COLUMN_TO_FIELD_ONE_BUS,
    getShortCircuitResultColumns,
    mappingTabs,
    OverflowableText,
    RunningStatus,
    SCAFaultResult,
    SCAFeederResult,
    SCAPagedResults,
    ShortCircuitAnalysisResultView,
    ShortCircuitAnalysisType,
    snackWithFallback,
    TableType,
    useSnackMessage,
} from '@gridsuite/commons-ui';
import { AppState } from 'redux/reducer.type';
import { FunctionComponent, useCallback, useEffect, useState } from 'react';
import { fetchShortCircuitAnalysisPagedResults } from '../../../services/study/short-circuit-analysis';
import { SHORTCIRCUIT_ANALYSIS_RESULT_SORT_STORE } from 'utils/store-sort-filter-fields';
import { fetchAvailableFilterEnumValues } from '../../../services/study';
import { FilterEnumsType, PaginationType, ShortcircuitAnalysisTab } from '../../../types/custom-aggrid-types';
import { mapFieldsToColumnsFilter } from '../../../utils/aggrid-headers-utils';
import { usePaginationSelector } from 'hooks/use-pagination-selector';
import { useSelectedGlobalFilters } from '../common/global-filter/hooks/use-selected-global-filters';
import { useComputationColumnFilters } from '../common/column-filter/use-computation-column-filters';
import { useAgGridInitialColumnFilters } from '../common/use-ag-grid-initial-column-filters';
import { PanelType } from '../../workspace/types/workspace.types';
import { useWorkspacePanelActions } from '../../workspace/hooks/use-workspace-panel-actions';
import { resultsStyles } from '../common/utils';

interface IShortCircuitAnalysisGlobalResultProps {
    analysisType: ShortCircuitAnalysisType;
    analysisStatus: RunningStatus;
    result: SCAFaultResult[] | undefined;
    updateResult: (result: SCAFaultResult[] | SCAFeederResult[] | null) => void;
    customTablePaginationProps: any;
    onGridColumnsChanged: (params: GridReadyEvent) => void;
    onRowDataUpdated: (event: RowDataUpdatedEvent) => void;
    onDisplayedColumnsChanged: (event: DisplayedColumnsChangedEvent) => void;
}

export const ShortCircuitAnalysisResult: FunctionComponent<IShortCircuitAnalysisGlobalResultProps> = ({
    analysisType,
    analysisStatus,
    result,
    updateResult,
    customTablePaginationProps,
    onGridColumnsChanged,
    onRowDataUpdated,
    onDisplayedColumnsChanged,
}) => {
    const intl = useIntl();
    const { snackError } = useSnackMessage();

    const [count, setCount] = useState<number>(0);
    const [isFetching, setIsFetching] = useState<boolean>(false);
    const [filterEnums, setFilterEnums] = useState<FilterEnumsType>({});

    const studyUuid = useSelector((state: AppState) => state.studyUuid);
    const currentNode = useSelector((state: AppState) => state.currentTreeNode);
    const currentRootNetworkUuid = useSelector((state: AppState) => state.currentRootNetworkUuid);

    const isOneBusShortCircuitAnalysisType = analysisType === ShortCircuitAnalysisType.ONE_BUS;

    const fromFrontColumnToBackKeys = isOneBusShortCircuitAnalysisType
        ? FROM_COLUMN_TO_FIELD_ONE_BUS
        : FROM_COLUMN_TO_FIELD;

    const sortConfig = useSelector(
        (state: AppState) => state.tableSort[SHORTCIRCUIT_ANALYSIS_RESULT_SORT_STORE][mappingTabs(analysisType)]
    );

    const { filters } = useComputationColumnFilters(TableType.ShortcircuitAnalysis, mappingTabs(analysisType));
    const globalFiltersFromState = useSelectedGlobalFilters(TableType.ShortcircuitAnalysis);
    const { pagination, dispatchPagination } = usePaginationSelector(
        PaginationType.ShortcircuitAnalysis,
        mappingTabs(analysisType) as ShortcircuitAnalysisTab
    );
    const { page, rowsPerPage } = pagination;

    const handleChangePage = useCallback(
        (_: any, newPage: number) => {
            dispatchPagination({ ...pagination, page: newPage });
        },
        [pagination, dispatchPagination]
    );

    const handleChangeRowsPerPage = useCallback(
        (event: any) => {
            const newRowsPerPage = parseInt(event.target.value, 10);
            dispatchPagination({ page: 0, rowsPerPage: newRowsPerPage });
        },
        [dispatchPagination]
    );

    // Effects
    useEffect(() => {
        if (analysisStatus !== RunningStatus.SUCCEED) {
            return;
        }
        if (!currentRootNetworkUuid) {
            return;
        }
        let active = true; // to manage race condition
        setIsFetching(true);
        updateResult(null);

        const backSortConfig = sortConfig?.map((sort) => ({
            ...sort,
            colId: fromFrontColumnToBackKeys[sort.colId],
        }));

        const updatedFilters = filters ? convertFilterValues(filters) : null;

        const selector = {
            page,
            size: rowsPerPage as number,
            filter: updatedFilters ? mapFieldsToColumnsFilter(updatedFilters, fromFrontColumnToBackKeys) : null,
            sort: backSortConfig,
        };
        const globalFilters = buildValidGlobalFilters(globalFiltersFromState);
        fetchShortCircuitAnalysisPagedResults({
            studyUuid,
            currentNodeUuid: currentNode?.id,
            currentRootNetworkUuid,
            type: analysisType,
            selector,
            globalFilters,
        })
            .then((result: SCAPagedResults | null) => {
                if (active) {
                    const { content = [], totalElements = 0 } = result || {};
                    updateResult(content);
                    setCount(totalElements);
                }
            })
            .catch((error) => snackWithFallback(snackError, error, { headerId: 'ShortCircuitAnalysisResultsError' }))
            .finally(() => {
                if (active) {
                    setIsFetching(false);
                }
            });

        return () => {
            active = false;
        };
    }, [
        page,
        rowsPerPage,
        snackError,
        analysisType,
        analysisStatus,
        updateResult,
        studyUuid,
        currentNode?.id,
        currentRootNetworkUuid,
        intl,
        filters,
        sortConfig,
        fromFrontColumnToBackKeys,
        globalFiltersFromState,
    ]);

    useEffect(() => {
        if (analysisStatus !== RunningStatus.SUCCEED || !studyUuid || !currentNode?.id || !currentRootNetworkUuid) {
            return;
        }

        const allBusesFilterTypes = ['fault-types', 'limit-violation-types'];
        const oneBusFilterTypes = ['branch-sides'];
        const currentComputingType = isOneBusShortCircuitAnalysisType
            ? ComputingType.SHORT_CIRCUIT_ONE_BUS
            : ComputingType.SHORT_CIRCUIT;

        const filterTypes = isOneBusShortCircuitAnalysisType ? oneBusFilterTypes : allBusesFilterTypes;

        const promises = filterTypes.map((filter) =>
            fetchAvailableFilterEnumValues(
                studyUuid,
                currentNode.id,
                currentRootNetworkUuid,
                currentComputingType,
                filter
            )
        );

        Promise.all(promises)
            .then((results) => {
                if (isOneBusShortCircuitAnalysisType) {
                    const [branchSidesResult] = results;
                    setFilterEnums({
                        side: branchSidesResult,
                    });
                } else {
                    const [faultTypesResult, limitViolationTypesResult] = results;
                    setFilterEnums({
                        limitType: limitViolationTypesResult,
                        faultType: faultTypesResult,
                    });
                }
            })
            .catch((error) => snackWithFallback(snackError, error, { headerId: 'ShortCircuitAnalysisResultsError' }));
    }, [
        analysisStatus,
        intl,
        snackError,
        isOneBusShortCircuitAnalysisType,
        studyUuid,
        currentNode?.id,
        currentRootNetworkUuid,
    ]);

    const onGridReady = useAgGridInitialColumnFilters(
        TableType.ShortcircuitAnalysis,
        mappingTabs(analysisType),
        onGridColumnsChanged
    );

    const { openSLD } = useWorkspacePanelActions();
    const handleVoltageLevelClick = useCallback(
        (voltageLevelId: string) => {
            openSLD({ equipmentId: voltageLevelId, panelType: PanelType.SLD_VOLTAGE_LEVEL });
        },
        [openSLD]
    );

    // column definitions
    const voltageLevelIdRenderer = useCallback(
        (props: ICellRendererParams) => {
            const { value } = props || {};
            const onClick = () => {
                handleVoltageLevelClick(value);
            };
            if (value) {
                return (
                    <Button sx={resultsStyles.sldLink} onClick={onClick}>
                        <OverflowableText text={value} />
                    </Button>
                );
            }
            return null;
        },
        [handleVoltageLevelClick]
    );

    const columnDefs = getShortCircuitResultColumns(
        intl,
        analysisType,
        SHORTCIRCUIT_ANALYSIS_RESULT_SORT_STORE,
        TableType.ShortcircuitAnalysis,
        filterEnums,
        voltageLevelIdRenderer
    );

    return (
        <ShortCircuitAnalysisResultView
            analysisType={analysisType}
            result={result}
            columnDefs={columnDefs}
            computationStatus={analysisStatus}
            isFetching={isFetching}
            pagination={{
                count,
                page,
                rowsPerPage: rowsPerPage as number,
                onPageChange: handleChangePage,
                onRowsPerPageChange: handleChangeRowsPerPage,
            }}
            hasColumnFilters={filters.length > 0}
            onRowDataUpdated={onRowDataUpdated}
            onDisplayedColumnsChanged={onDisplayedColumnsChanged}
            onGridReady={onGridReady ?? onGridColumnsChanged}
            customTablePaginationProps={customTablePaginationProps}
        />
    );
};
