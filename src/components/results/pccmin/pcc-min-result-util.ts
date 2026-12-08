/**
 * Copyright (c) 2026, RTE (http://www.rte-france.com)
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

import type { ColDef } from 'ag-grid-community';
import type { IntlShape } from 'react-intl';
import {
    ColumnContext,
    CustomAggridComparatorFilter,
    FROM_COLUMN_TO_FIELD_PCC_MIN,
    makeAgGridCustomHeaderColumn,
    numericFilterParams,
    TableType,
    textFilterParams,
} from '@gridsuite/commons-ui';
import { PCCMIN_ANALYSIS_RESULT_SORT_STORE, PCCMIN_RESULT } from '../../../utils/store-sort-filter-fields';

export const getPccMinResultColumns = (intl: IntlShape, voltageLevelIdRenderer: ColDef['cellRenderer']): ColDef[] => {
    const sortParams: ColumnContext['sortParams'] = {
        table: PCCMIN_ANALYSIS_RESULT_SORT_STORE,
        tab: PCCMIN_RESULT,
    };

    const filterParams = {
        type: TableType.PccMin,
        tab: PCCMIN_RESULT,
    };

    const createFilterContext = (
        filterDefinition: Pick<
            Required<ColumnContext>['filterComponentParams']['filterParams'],
            'dataType' | 'comparators'
        >,
        numeric = false,
        fractionDigits?: number
    ) => ({
        sortParams,
        ...filterParams,
        ...(numeric ? { numeric: true, fractionDigits } : {}),
        filterComponent: CustomAggridComparatorFilter,
        filterComponentParams: {
            filterParams: {
                ...filterDefinition,
                ...filterParams,
            },
        },
    });

    const columnsMeta = [
        { colId: 'busId', headerKey: 'Bus', filterDef: textFilterParams },
        {
            colId: 'voltageLevelId',
            headerKey: 'busVoltageLevel',
            filterDef: textFilterParams,
            cellRenderer: voltageLevelIdRenderer,
        },
        { colId: 'limitingEquipment', headerKey: 'Contingency', filterDef: textFilterParams },
        {
            colId: 'pccMinTri',
            headerKey: 'PccMinTri',
            filterDef: numericFilterParams,
            numeric: true,
            fractionDigits: 2,
        },
        {
            colId: 'iccMinTri',
            headerKey: 'IccMinTri',
            filterDef: numericFilterParams,
            numeric: true,
            fractionDigits: 2,
        },
        {
            colId: 'r',
            headerKey: 'rOhm',
            filterDef: numericFilterParams,
            numeric: true,
            fractionDigits: 2,
        },
        {
            colId: 'x',
            headerKey: 'xOhm',
            filterDef: numericFilterParams,
            numeric: true,
            fractionDigits: 2,
        },
    ];

    return columnsMeta.map(
        ({ colId, headerKey, filterDef, numeric, fractionDigits, cellRenderer }) =>
            makeAgGridCustomHeaderColumn({
                colId,
                field: FROM_COLUMN_TO_FIELD_PCC_MIN[colId],
                headerName: intl.formatMessage({ id: headerKey }),
                context: createFilterContext(filterDef, numeric, fractionDigits),
                minWidth: numeric ? undefined : 180,
                cellRenderer,
            }) as ColDef
    );
};
