/**
 * Copyright (c) 2025, RTE (http://www.rte-france.com)
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

import type { UUID } from 'node:crypto';
import { DiagramConfigPosition } from '../../../../services/explore';
import { DiagramMetadata, SLDMetadata } from '@powsybl/network-viewer';

export enum DiagramType {
    VOLTAGE_LEVEL = 'voltage-level',
    SUBSTATION = 'substation',
    NETWORK_AREA_DIAGRAM = 'network-area-diagram',
}

// Create diagram parameters
type DiagramBaseParams = {
    type: DiagramType;
};

export type VoltageLevelDiagramParams = DiagramBaseParams & {
    type: DiagramType.VOLTAGE_LEVEL;
    voltageLevelId: string;
};
export type SubstationDiagramParams = DiagramBaseParams & {
    type: DiagramType.SUBSTATION;
    substationId: string;
};
// diagrams model
export type DiagramBase = {
    type: DiagramType;
    svg: Svg | null;
};

export type VoltageLevelDiagram = DiagramBase & {
    type: DiagramType.VOLTAGE_LEVEL;
    equipmentId: string;
};
export type SubstationDiagram = DiagramBase & {
    type: DiagramType.SUBSTATION;
    equipmentId: string;
};
export type NetworkAreaDiagram = DiagramBase & {
    type: DiagramType.NETWORK_AREA_DIAGRAM;
    svg: DiagramSvg | null;
    title?: string;
    nadConfigUuid: UUID | undefined;
    // Filter mode: the diagram shows what this filter matches on the current node
    filterUuid: UUID | undefined;
    // Saved, so that the filter can still be named once it is deleted
    filterName?: string;
    // While it is the diagram's filter, the diagram is drawn from its own voltage levels
    deletedFilterUuid?: UUID;
    currentNadConfigUuid?: UUID;
    voltageLevelIds: string[];
    voltageLevelToExpandIds: string[];
    // Sent once, for the next drawing to add the voltage levels of this filter
    filterToAddUuid?: UUID;
    voltageLevelToOmitIds: string[];
    positions: DiagramConfigPosition[];
};

export type Diagram = VoltageLevelDiagram | SubstationDiagram | NetworkAreaDiagram;

// diagram Svg & metadata
export interface SldAdditionalMetadata {
    id: string;
    country: string;
    substationId?: string;
}

export interface SldSvg {
    svg: string | null;
    metadata: SLDMetadata | null;
    additionalMetadata: SldAdditionalMetadata | null;
    error?: string | null;
    svgUrl?: string | null;
}

export interface VoltageLevel {
    id: string;
    substationId: UUID;
    country?: string;
    name?: string;
}

export interface DiagramAdditionalMetadata {
    nbVoltageLevels: number;
    scalingFactor: number;
    voltageLevels: VoltageLevel[];
    // The filter the diagram is drawn with, from the request or from its NAD config
    filterUuid?: UUID;
    // When the filter is the one of the NAD config, what the config adds to it
    nadConfigVoltageLevelIds?: string[];
    nadConfigVoltageLevelToOmitIds?: string[];
}

export interface DiagramSvg {
    svg: string | null;
    metadata: DiagramMetadata | null;
    additionalMetadata: DiagramAdditionalMetadata | null;
    error?: string | null;
    svgUrl?: string | null;
}

export type Svg = DiagramSvg | SldSvg;
