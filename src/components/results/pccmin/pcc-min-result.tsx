/**
 * Copyright (c) 2025, RTE (http://www.rte-france.com)
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

import { FunctionComponent, useCallback, useEffect, useMemo, useState } from 'react';
import type { ChangeEvent, MouseEvent } from 'react';
import { useSelector } from 'react-redux';
import { useIntl } from 'react-intl';
import type { DisplayedColumnsChangedEvent, GridReadyEvent, ICellRendererParams } from 'ag-grid-community';
import { Box, Button } from '@mui/material';
import {
    buildValidGlobalFilters,
    ComputingType,
    ManagedExportCsvButton,
    MuiStyles,
    OverflowableText,
    PccMinResultView,
    RunningStatus,
    snackWithFallback,
    TableType,
    useSnackMessage,
    FROM_COLUMN_TO_FIELD_PCC_MIN,
} from '@gridsuite/commons-ui';
import { downloadZipFile } from '../../../services/utils';
import { PARAM_COMPUTED_LANGUAGE } from '../../../utils/config-params';
import { exportPccMinResultsAsCsv, fetchPccMinPagedResults } from '../../../services/study/pcc-min';
import { PagedPccMinResults, PccMinResultTabProps, SinglePccMinResultInfos } from './pcc-min-result.type';
import { usePaginationSelector } from '../../../hooks/use-pagination-selector';
import { mapFieldsToColumnsFilter } from '../../../utils/aggrid-headers-utils';
import { PaginationType } from '../../../types/custom-aggrid-types';
import { PCCMIN_ANALYSIS_RESULT_SORT_STORE, PCCMIN_RESULT } from '../../../utils/store-sort-filter-fields';
import { useSelectedGlobalFilters } from '../common/global-filter/hooks/use-selected-global-filters';
import { useComputationColumnFilters } from '../common/column-filter/use-computation-column-filters';
import { PanelType } from '../../workspace/types/workspace.types';
import { useWorkspacePanelActions } from '../../workspace/hooks/use-workspace-panel-actions';
import { getColumnHeaderDisplayNames } from '../../utils/column-constant';
import { useAgGridInitialColumnFilters } from '../common/use-ag-grid-initial-column-filters';
import type { AppState } from '../../../redux/reducer.type';
import { getPccMinResultColumns } from './pcc-min-result-util';

interface PccMinResultProps extends PccMinResultTabProps {
    customTablePaginationProps?: Record<string, unknown>;
}

const resultsStyles = {
    sldLink: {
        color: 'node.background',
        maxWidth: '100%',
    },
} as const satisfies MuiStyles;

const styles = {
    gridContainer: {
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
    },
    csvExport: {
        display: 'flex',
        alignItems: 'baseline',
        marginTop: '-45px',
    },
    grid: {
        flexGrow: '1',
    },
} as const satisfies MuiStyles;

export const PccMinResult: FunctionComponent<PccMinResultProps> = ({
    studyUuid,
    nodeUuid,
    currentRootNetworkUuid,
    customTablePaginationProps,
}) => {
    const pccMinStatus = useSelector((state: AppState) => state.computingStatus[ComputingType.PCC_MIN]);
    const sortConfig = useSelector(
        (state: AppState) => state.tableSort[PCCMIN_ANALYSIS_RESULT_SORT_STORE][PCCMIN_RESULT]
    );
    const language = useSelector((state: AppState) => state[PARAM_COMPUTED_LANGUAGE]);

    const { snackError } = useSnackMessage();
    const intl = useIntl();
    const { openSLD } = useWorkspacePanelActions();

    const [result, setResult] = useState<SinglePccMinResultInfos[] | undefined>(undefined);
    const [count, setCount] = useState(0);
    const [isFetching, setIsFetching] = useState(false);
    const [csvHeaders, setCsvHeaders] = useState<string[]>([]);
    const [isCsvButtonDisabled, setIsCsvButtonDisabled] = useState(true);

    const updateResult = useCallback((results: SinglePccMinResultInfos[] | null) => {
        setResult(results ?? undefined);
    }, []);

    const { filters } = useComputationColumnFilters(TableType.PccMin, PCCMIN_RESULT);
    const globalFiltersFromState = useSelectedGlobalFilters(TableType.PccMin);
    const { pagination, dispatchPagination } = usePaginationSelector(PaginationType.PccMin, PCCMIN_RESULT);
    const { page, rowsPerPage } = pagination;

    const resetKey = `${studyUuid}-${nodeUuid}-${currentRootNetworkUuid}-${page}-${rowsPerPage}`;

    const handleVoltageLevelClick = useCallback(
        (voltageLevelId: string) => {
            openSLD({
                equipmentId: voltageLevelId,
                panelType: PanelType.SLD_VOLTAGE_LEVEL,
            });
        },
        [openSLD]
    );

    const voltageLevelIdRenderer = useCallback(
        (props: ICellRendererParams) => {
            const { value } = props;

            if (!value) {
                return null;
            }

            return (
                <Button sx={resultsStyles.sldLink} onClick={() => handleVoltageLevelClick(String(value))}>
                    <OverflowableText text={String(value)} />
                </Button>
            );
        },
        [handleVoltageLevelClick]
    );

    const columns = useMemo(() => getPccMinResultColumns(intl, voltageLevelIdRenderer), [intl, voltageLevelIdRenderer]);

    const exportCsv = useCallback(async () => {
        const filter = filters ? mapFieldsToColumnsFilter(filters, FROM_COLUMN_TO_FIELD_PCC_MIN) : null;
        const globalFilters = buildValidGlobalFilters(globalFiltersFromState);

        const response = await exportPccMinResultsAsCsv(
            studyUuid,
            nodeUuid,
            currentRootNetworkUuid,
            sortConfig,
            filter,
            globalFilters,
            csvHeaders,
            language
        );

        const blob = await response.blob();
        downloadZipFile(blob, 'pccmin_results.zip');
    }, [
        studyUuid,
        nodeUuid,
        currentRootNetworkUuid,
        sortConfig,
        filters,
        globalFiltersFromState,
        csvHeaders,
        language,
    ]);

    const handleError = useCallback(
        (error: unknown) => {
            snackWithFallback(snackError, error, { headerId: 'csvExportPccMinResultError' });
        },
        [snackError]
    );

    const handleChangePage = useCallback(
        (_event: MouseEvent<HTMLButtonElement> | null, newPage: number) => {
            dispatchPagination({ ...pagination, page: newPage });
        },
        [pagination, dispatchPagination]
    );

    const handleChangeRowsPerPage = useCallback(
        (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
            const newRowsPerPage = Number.parseInt(event.target.value, 10);
            dispatchPagination({ page: 0, rowsPerPage: newRowsPerPage });
        },
        [dispatchPagination]
    );

    const onGridReady = useAgGridInitialColumnFilters(TableType.PccMin, PCCMIN_RESULT);

    const handleGridReady = useCallback(
        (event: GridReadyEvent) => {
            onGridReady(event);
            setCsvHeaders(getColumnHeaderDisplayNames(event.api));
        },
        [onGridReady]
    );

    const handleDisplayedColumnsChanged = useCallback((event: DisplayedColumnsChangedEvent) => {
        if (event.api) {
            setCsvHeaders(getColumnHeaderDisplayNames(event.api));
        }
    }, []);

    useEffect(() => {
        if (pccMinStatus !== RunningStatus.SUCCEED || !currentRootNetworkUuid) {
            return;
        }

        let isMounted = true;
        setIsFetching(true);
        updateResult(null);

        const selector = {
            page,
            size: rowsPerPage as number,
            filter: filters ? mapFieldsToColumnsFilter(filters, FROM_COLUMN_TO_FIELD_PCC_MIN) : null,
            sort: sortConfig,
        };
        const globalFilters = buildValidGlobalFilters(globalFiltersFromState);

        fetchPccMinPagedResults({
            studyUuid,
            currentNodeUuid: nodeUuid,
            currentRootNetworkUuid,
            selector,
            globalFilters,
        })
            .then((pagedResult: PagedPccMinResults | null) => {
                if (isMounted) {
                    const { content = [], totalElements = 0 } = pagedResult || {};
                    updateResult(content);
                    setCount(totalElements);
                }
            })
            .catch((error) => snackWithFallback(snackError, error, { headerId: 'PccMinResultsError' }))
            .finally(() => {
                if (isMounted) {
                    setIsFetching(false);
                }
            });

        return () => {
            isMounted = false;
        };
    }, [
        page,
        rowsPerPage,
        snackError,
        pccMinStatus,
        updateResult,
        studyUuid,
        nodeUuid,
        currentRootNetworkUuid,
        intl,
        filters,
        sortConfig,
        globalFiltersFromState,
    ]);

    return (
        <Box sx={styles.gridContainer}>
            <Box sx={styles.csvExport}>
                <Box style={styles.grid} />
                <ManagedExportCsvButton
                    exportCsv={exportCsv}
                    resetKey={resetKey}
                    disabled={isCsvButtonDisabled}
                    onError={handleError}
                />
            </Box>

            <PccMinResultView
                result={result}
                columnDefs={columns}
                isFetching={isFetching}
                computationStatus={pccMinStatus ?? RunningStatus.IDLE}
                hasColumnFilters={Boolean(filters?.length)}
                pagination={{
                    count,
                    page,
                    rowsPerPage: rowsPerPage as number,
                    onPageChange: handleChangePage,
                    onRowsPerPageChange: handleChangeRowsPerPage,
                }}
                onCsvHeadersChange={setCsvHeaders}
                onCsvButtonDisabledChange={setIsCsvButtonDisabled}
                onGridReady={handleGridReady}
                onDisplayedColumnsChanged={handleDisplayedColumnsChanged}
                customTablePaginationProps={customTablePaginationProps}
            />
        </Box>
    );
};
