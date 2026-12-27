/**
 * Copyright (c) 2026, RTE (http://www.rte-france.com)
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

import type { DiagramMetadata, EdgeMetadata, SelectedNode } from '@powsybl/network-viewer';
import { type Equipment, EquipmentType } from '@gridsuite/commons-ui';
import type { VoltageLevel } from '../diagram.type';

// NAD edge types of the branches that can be selected, as on the network map
const EDGE_TYPES_BY_EQUIPMENT_TYPE: Partial<Record<EquipmentType, string[]>> = {
    [EquipmentType.LINE]: ['LineEdge'],
    [EquipmentType.TIE_LINE]: ['TieLineEdge'],
    [EquipmentType.HVDC_LINE]: ['HvdcLineVscEdge', 'HvdcLineLccEdge'],
};

export interface NadSelection {
    voltageLevels: VoltageLevel[];
    // Edges having at least one of their voltage levels selected
    edges: EdgeMetadata[];
}

/**
 * Selected voltage levels and the edges connected to them.
 */
export function getNadSelection(
    metadata: DiagramMetadata,
    voltageLevels: VoltageLevel[],
    selectedNodes: SelectedNode[]
): NadSelection {
    const selectedNodeIds = new Set(selectedNodes.map((node) => node.nodeId));
    const selectedVoltageLevelIds = new Set(selectedNodes.map((node) => node.equipmentId));
    return {
        voltageLevels: voltageLevels.filter((vl) => selectedVoltageLevelIds.has(vl.id)),
        edges: metadata.edges.filter((edge) => selectedNodeIds.has(edge.node1) || selectedNodeIds.has(edge.node2)),
    };
}

/**
 * The nodes not hidden by the nominal voltage filter, which hides the elements carrying one of the hidden CSS classes.
 */
export function getShownNodeIds(metadata: DiagramMetadata, nodeIds: string[], hiddenClasses: string[]): string[] {
    const hiddenNodeIds = new Set(
        metadata.nodes
            .filter((node) => node.classes?.some((nodeClass) => hiddenClasses.includes(nodeClass)))
            .map((node) => node.svgId)
    );
    return nodeIds.filter((nodeId) => !hiddenNodeIds.has(nodeId));
}

/**
 * As on the network map: the selected branches, or the substations of the selected voltage levels.
 */
export function getNadSelectionEquipments(selection: NadSelection, equipmentType: EquipmentType): Equipment[] {
    const edgeTypes = EDGE_TYPES_BY_EQUIPMENT_TYPE[equipmentType];
    if (edgeTypes) {
        return selection.edges
            .filter((edge) => edgeTypes.includes(edge.type))
            .map((edge) => ({ id: edge.equipmentId, type: equipmentType }));
    }
    const substations = new Map<string, Equipment>();
    selection.voltageLevels.forEach((vl) => {
        const substation = substations.get(vl.substationId) ?? {
            id: vl.substationId,
            type: EquipmentType.SUBSTATION,
            voltageLevels: [],
        };
        substation.voltageLevels?.push(vl);
        substations.set(vl.substationId, substation);
    });
    return [...substations.values()];
}
