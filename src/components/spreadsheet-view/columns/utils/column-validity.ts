/*
 * Copyright © 2026, RTE (http://www.rte-france.com)
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import { RunningStatus } from '@gridsuite/commons-ui';
import { ColumnDefinition, SpreadsheetEquipmentType } from '../../types/spreadsheet.type';
import { extractFormulaPaths, FormulaPath } from './formula-references';

// Equipment fields whose values are only valid when a loadflow has succeeded.
// - equipmentTypes: undefined means the group applies to all equipment types
// - securityNodeOnly: true means the group only applies when on a security analysis node
const LOADFLOW_DEPENDENT_FIELD_GROUPS: {
    fields: string[];
    equipmentTypes?: SpreadsheetEquipmentType[];
    securityNodeOnly?: boolean;
}[] = [
    { fields: ['p', 'p1', 'p2', 'p3', 'q', 'q1', 'q2', 'q3', 'generation', 'load'] },
    { fields: ['v', 'angle'], equipmentTypes: [SpreadsheetEquipmentType.BUS] },
    {
        fields: ['ratioTapChanger.tapPosition', 'phaseTapChanger.tapPosition'],
        equipmentTypes: [SpreadsheetEquipmentType.TWO_WINDINGS_TRANSFORMER, SpreadsheetEquipmentType.BRANCH],
        securityNodeOnly: true,
    },
    { fields: ['sectionCount'], equipmentTypes: [SpreadsheetEquipmentType.SHUNT_COMPENSATOR], securityNodeOnly: true },
];

const getInvalidFields = (equipmentType: SpreadsheetEquipmentType, isSecurityNode: boolean): Set<string> =>
    new Set(
        LOADFLOW_DEPENDENT_FIELD_GROUPS.filter(
            (group) =>
                (!group.equipmentTypes || group.equipmentTypes.includes(equipmentType)) &&
                (!group.securityNodeOnly || isSecurityNode)
        ).flatMap((group) => group.fields)
    );

export type NodeValidity = {
    loadFlowStatus: RunningStatus;
    isSecurityNode: boolean;
};

// A row mixes values from the current node and from the aliased ones, each with its own loadflow
export type SpreadsheetValidity = {
    currentNode: NodeValidity;
    nodesByAlias: Record<string, NodeValidity>;
    // fields that are not loaded, with the label of the option that loads them
    missingOptionalFields: Map<string, string>;
};

type NodeRead = { node: NodeValidity; field: string };

const resolvePath = ([head, ...rest]: FormulaPath, validity: SpreadsheetValidity): NodeRead => {
    const aliasedNode = rest.length > 0 ? validity.nodesByAlias[head] : undefined;
    return aliasedNode
        ? { node: aliasedNode, field: rest.join('.') }
        : { node: validity.currentNode, field: [head, ...rest].join('.') };
};

// Field paths read by a column, directly or through the columns it depends on
const getFieldPaths = (
    col: ColumnDefinition,
    columnsById: Map<string, ColumnDefinition>,
    visited = new Set<string>() // guards against cyclic dependencies
): FormulaPath[] => {
    visited.add(col.id);
    const dependencies = new Set(col.dependencies ?? []);
    return extractFormulaPaths(col.formula).flatMap((path) => {
        // a dependency name resolves to that column's value, not to the field of the same name
        if (!dependencies.has(path[0])) {
            return [path];
        }
        const dependency = columnsById.get(path[0]);
        return dependency && !visited.has(dependency.id) ? getFieldPaths(dependency, columnsById, visited) : [];
    });
};

export const computeColumnsValidity = (
    columns: ColumnDefinition[],
    equipmentType: SpreadsheetEquipmentType,
    validity: SpreadsheetValidity
) => {
    const invalidOnSecurityNode = getInvalidFields(equipmentType, true);
    const invalidOnOtherNode = getInvalidFields(equipmentType, false);
    const readsUnreliableValue = ({ node, field }: NodeRead) =>
        node.loadFlowStatus !== RunningStatus.SUCCEED &&
        (node.isSecurityNode ? invalidOnSecurityNode : invalidOnOtherNode).has(field);
    // 'operationalLimitsGroup1.id' needs the 'operationalLimitsGroup1' field
    const getMissingOptionLabel = ({ field }: NodeRead) =>
        validity.missingOptionalFields.get(field.split('.')[0]) ?? [];

    const columnsById = new Map(columns.map((col) => [col.id, col]));
    const invalidColumnIds = new Set<string>();
    // labels of the disabled optional loading options each column needs
    const missingOptionalDataByColumnId = new Map<string, Set<string>>();
    columns.forEach((col) => {
        const fields = getFieldPaths(col, columnsById).map((path) => resolvePath(path, validity));
        if (fields.some(readsUnreliableValue)) {
            invalidColumnIds.add(col.id);
        }
        missingOptionalDataByColumnId.set(col.id, new Set(fields.flatMap(getMissingOptionLabel)));
    });
    return { invalidColumnIds, missingOptionalDataByColumnId };
};
