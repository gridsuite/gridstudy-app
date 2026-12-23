/**
 * Copyright (c) 2025, RTE (http://www.rte-france.com)
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

import { memo, useMemo, useRef } from 'react';
import { rowIndexColumnDefinition } from '../columns/common-column-definitions';
import { SpreadsheetTabDefinition } from '../types/spreadsheet.type';
import { CurrentTreeNode, isSecurityModificationNode } from 'components/graph/tree-node.type';
import { AgGridReact } from 'ag-grid-react';
import { SpreadsheetContent } from './spreadsheet-content/spreadsheet-content';
import { SpreadsheetToolbar } from './spreadsheet-toolbar/spreadsheet-toolbar';
import { mapColumns } from '../columns/utils/column-mapper';
import { useFilteredRowCounterInfo } from '../../utils/row-counter/use-filtered-row-counter';
import { useSelectedGlobalFilters } from '../../results/common/global-filter/hooks/use-selected-global-filters';
import { useSpreadsheetGlobalFilter } from './spreadsheet-content/hooks/use-spreadsheet-gs-filter';
import type { UUID } from 'node:crypto';
import { ComputingType, TableType, useSnackMessage } from '@gridsuite/commons-ui';
import { CustomColDef } from '../../../types/custom-aggrid-types';
import { useSelector } from 'react-redux';
import { AppState } from 'redux/reducer.type';
import { useMissingOptionalFields } from '../hooks/use-missing-optional-fields';

interface SpreadsheetProps {
    panelId: UUID;
    currentNode: CurrentTreeNode;
    tableDefinition: SpreadsheetTabDefinition;
    disabled: boolean;
    active: boolean;
}

export const Spreadsheet = memo(({ panelId, currentNode, tableDefinition, disabled, active }: SpreadsheetProps) => {
    const gridRef = useRef<AgGridReact>(null);
    const { snackError } = useSnackMessage();
    const isEquipmentFetching = useSelector(
        (state: AppState) => state.spreadsheetNetwork.equipments[tableDefinition?.type]?.isFetching ?? false
    );
    const loadFlowStatus = useSelector((state: AppState) => state.computingStatus[ComputingType.LOAD_FLOW]);
    const nodesByAlias = useSelector((state: AppState) => state.aliasedNodesValidity);
    const isSecurityNode = isSecurityModificationNode(currentNode);
    const missingOptionalFields = useMissingOptionalFields(tableDefinition?.type);

    const columnsDefinitions = useMemo(
        () =>
            mapColumns(tableDefinition, snackError, {
                currentNode: { loadFlowStatus, isSecurityNode },
                nodesByAlias,
                missingOptionalFields,
            }),
        [tableDefinition, snackError, loadFlowStatus, isSecurityNode, nodesByAlias, missingOptionalFields]
    );

    const { isExternalFilterPresent, doesFormulaFilteringPass, isGlobalFilterPending } = useSpreadsheetGlobalFilter(
        gridRef,
        tableDefinition?.uuid,
        tableDefinition?.type
    );

    const globalFilters = useSelectedGlobalFilters(tableDefinition?.uuid);
    const columnsFilters = useSelector(
        (state: AppState) => state.tableFilters.columnsFilters[TableType.Spreadsheet]?.[tableDefinition?.uuid]
    );

    const rowCounterInfos = useFilteredRowCounterInfo({
        gridRef,
        globalFilters,
        columnsFilters,
        disabled,
        // the row counter stays loading until both the equipment fetch and the global filter evaluation are done
        isDataPending: isEquipmentFetching || isGlobalFilterPending,
    });

    const displayedColsDefs = useMemo(() => {
        const columns = tableDefinition?.columns;
        const visibleColDefs =
            columns?.map((column) => {
                return columnsDefinitions.reduce((acc, curr) => {
                    if (curr.colId === column.id) {
                        return curr;
                    }
                    return acc;
                }, {} as CustomColDef);
            }) || [];

        // Return row index column first, followed by visible columns
        // Pass the table UUID to the rowIndexColumnDefinition
        return [rowIndexColumnDefinition(tableDefinition?.uuid || '', tableDefinition?.type), ...visibleColDefs];
    }, [columnsDefinitions, tableDefinition?.columns, tableDefinition?.uuid, tableDefinition?.type]);

    return (
        <>
            <SpreadsheetToolbar
                gridRef={gridRef}
                tableDefinition={tableDefinition}
                rowCounterInfos={rowCounterInfos}
                columns={displayedColsDefs}
                disabled={disabled}
            />

            <SpreadsheetContent
                panelId={panelId}
                gridRef={gridRef}
                currentNode={currentNode}
                tableDefinition={tableDefinition}
                columns={displayedColsDefs}
                disabled={disabled}
                registerRowCounterEvents={rowCounterInfos.registerRowCounterEvents}
                active={active}
                isExternalFilterPresent={isExternalFilterPresent}
                doesFormulaFilteringPass={doesFormulaFilteringPass}
                isGlobalFilterPending={isGlobalFilterPending}
            />
        </>
    );
});
