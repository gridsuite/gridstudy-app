/**
 * Copyright (c) 2025, RTE (http://www.rte-france.com)
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

import { AgGridReact } from 'ag-grid-react';
import { type ReactElement, type RefObject, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useIntl } from 'react-intl';
import { debounce } from '@mui/material';
import { useSelector } from 'react-redux';
import { AppState } from '../../../redux/reducer.type';
import { type FilterChangedEvent, type GridApi, type ModelUpdatedEvent } from 'ag-grid-community';

import {
    buildValidGlobalFilters,
    type FilterConfig,
    type GlobalFilter,
    isCriteriaFilterType,
    isFilterRange,
} from '@gridsuite/commons-ui';

type UseFilteredRowCounterInfoParams = {
    gridRef: RefObject<AgGridReact | null>;
    globalFilters: GlobalFilter[];
    columnsFilters: FilterConfig[] | undefined;
    // to be given when the global filters are applied outside the grid: number of rows before any filter is applied
    unfilteredRowCount?: number;
    disabled: boolean;
    // true while the grid data is not yet trustworthy: the global filter is still being evaluated and/or the
    // equipments are still being fetched. The counter must not finalize a count until it turns false.
    isDataPending: boolean;
};

export type UseFilteredRowCounterInfoReturn = {
    isLoading: boolean;
    isAnyFilterPresent: boolean;
    rowCountLabel: string | undefined;
    tooltipContent: ReactElement | undefined;
    registerRowCounterEvents: (params: { api: GridApi }) => void;
    displayedRows: number | null;
};

export function useFilteredRowCounterInfo({
    gridRef,
    globalFilters,
    columnsFilters,
    unfilteredRowCount,
    disabled,
    isDataPending,
}: UseFilteredRowCounterInfoParams): UseFilteredRowCounterInfoReturn {
    const intl = useIntl();
    const [displayedRows, setDisplayedRows] = useState<number | null>(null);
    const [gridTotalRows, setGridTotalRows] = useState<number | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isAnyGridFilterPresent, setIsAnyGridFilterPresent] = useState(false);

    const currentNode = useSelector((state: AppState) => state.currentTreeNode);
    const currentRootNetworkUuid = useSelector((state: AppState) => state.currentRootNetworkUuid);

    const totalRows = unfilteredRowCount ?? gridTotalRows;
    const isAnyFilterPresent =
        isAnyGridFilterPresent || (unfilteredRowCount !== undefined && buildValidGlobalFilters(globalFilters) != null);

    const isDataPendingRef = useRef(isDataPending);
    const latestRef = useRef({ currentNode, disabled });
    useEffect(() => {
        latestRef.current = { currentNode, disabled };
    }, [currentNode, disabled]);

    // Update is debounced to avoid displayed row count falsely set to 0 because of AG Grid internal behaviour which briefly set row count to 0 in between filters
    const debouncedUpdateRowCounter = useMemo(
        () =>
            debounce(() => {
                // the grid rejects every row while the data is being evaluated:
                // skip that intermediate count, the counter is refreshed once data is ready
                if (isDataPendingRef.current) {
                    return;
                }
                const latest = latestRef.current;
                if (!gridRef.current?.api || !latest.currentNode || latest.disabled) {
                    setDisplayedRows(0);
                    setGridTotalRows(0);
                    setIsLoading(false);
                    return;
                }
                const api = gridRef.current.api;
                setDisplayedRows(api.getDisplayedRowCount());
                setGridTotalRows(api.getGridOption('rowData')?.length ?? 0);
                setIsLoading(false);
            }, 600),
        [gridRef]
    );

    useEffect(() => () => debouncedUpdateRowCounter.clear(), [debouncedUpdateRowCounter]);

    useEffect(() => {
        setIsLoading(true);
    }, [currentRootNetworkUuid]);

    // A global filter evaluation makes the grid go through two filtering passes (rows dropped while pending, then
    // restored with the evaluated ids). Stay loading across both — and across the equipment fetch — so the counter
    // spins once instead of twice.
    useEffect(() => {
        isDataPendingRef.current = isDataPending;
        if (isDataPending) {
            setIsLoading(true);
        } else {
            // the updates skipped while pending are replayed here, even if AG Grid emits no further event
            debouncedUpdateRowCounter();
        }
    }, [debouncedUpdateRowCounter, isDataPending]);

    const onFilterChanged = useCallback((event: FilterChangedEvent) => {
        setIsAnyGridFilterPresent(event.api.isAnyFilterPresent());
        setIsLoading(true);
    }, []);

    const onModelUpdated = useCallback(
        (event: ModelUpdatedEvent) => {
            setIsAnyGridFilterPresent(event.api.isAnyFilterPresent());
            debouncedUpdateRowCounter();
        },
        [debouncedUpdateRowCounter]
    );

    const registerRowCounterEvents = useCallback(
        (params: { api: GridApi }) => {
            params.api.addEventListener('filterChanged', onFilterChanged);
            params.api.addEventListener('modelUpdated', onModelUpdated);

            //Initial display of counter
            debouncedUpdateRowCounter();
            setIsAnyGridFilterPresent(params.api.isAnyFilterPresent());
        },
        [debouncedUpdateRowCounter, onFilterChanged, onModelUpdated]
    );

    useEffect(() => {
        if (disabled || !currentNode || gridRef.current?.api?.isRowDataEmpty()) {
            debouncedUpdateRowCounter();
        }
    }, [currentNode, debouncedUpdateRowCounter, disabled, gridRef]);

    const isCounterLoading = isLoading || isDataPending;

    const rowCountLabel = useMemo(() => {
        if (displayedRows === 0 && isAnyFilterPresent) {
            return intl.formatMessage({ id: 'NoMatch' });
        } else {
            const plural = intl.formatMessage({ id: 'Rows' }, { count: totalRows });
            return displayedRows === totalRows ? `${totalRows} ${plural}` : `${displayedRows} / ${totalRows} ${plural}`;
        }
    }, [displayedRows, totalRows, intl, isAnyFilterPresent]);

    const filtersSummary = useMemo(() => {
        if (isCounterLoading || !isAnyFilterPresent) {
            return;
        }
        const gsFilterByType = globalFilters.reduce<Record<string, string[]>>((acc, item) => {
            acc[item.filterType] = acc[item.filterType] || [];
            acc[item.filterType].push(item.label);
            return acc;
        }, {});

        const lines: string[] = [`${intl.formatMessage({ id: 'ClickToReset' })}`];
        if (Object.keys(gsFilterByType)?.length > 0) {
            lines.push(`${intl.formatMessage({ id: 'ExternalFilters' })} : `);
            for (const [filterType, labels] of Object.entries(gsFilterByType)) {
                const formattedLabels = labels
                    .map((label) => (isCriteriaFilterType(filterType) ? label : intl.formatMessage({ id: label })))
                    .join(', ');
                lines.push(`- ${intl.formatMessage({ id: filterType })} : "${formattedLabels}"`);
            }
        }

        if (columnsFilters?.length) {
            lines.push(`${intl.formatMessage({ id: 'ColumnsFilters' })} : `);
            for (const filterModel of columnsFilters) {
                const headerName =
                    gridRef.current?.api.getColumn(filterModel.column)?.getColDef()?.headerName ?? filterModel.column;
                const value = isFilterRange(filterModel.value)
                    ? `${filterModel.value.min} ; ${filterModel.value.max}`
                    : filterModel.value;
                lines.push(
                    `- ${headerName} : ${intl.formatMessage({ id: 'filter.' + filterModel.type })} "${value}"`.replaceAll(
                        ',',
                        ', '
                    )
                );
            }
        }
        return <span style={{ whiteSpace: 'pre-line' }}>{lines.join('\n')}</span>;
    }, [globalFilters, gridRef, intl, isAnyFilterPresent, isCounterLoading, columnsFilters]);

    const tooltipContent = useMemo(
        () =>
            isAnyFilterPresent ? (
                filtersSummary
            ) : (
                <span style={{ whiteSpace: 'pre-line' }}>{intl.formatMessage({ id: 'RowCounterInfo' })}</span>
            ),
        [filtersSummary, intl, isAnyFilterPresent]
    );

    return {
        isLoading: isCounterLoading,
        isAnyFilterPresent,
        rowCountLabel,
        tooltipContent,
        registerRowCounterEvents,
        displayedRows,
    };
}
