/**
 * Copyright (c) 2026, RTE (http://www.rte-france.com)
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

import type { DiagramSvg, NetworkAreaDiagram } from '../../../grid-layout/cards/diagrams/diagram.type';
import type { DiagramConfig } from '../../../../services/explore';

// Without what only lives in the panel
export const toNadConfig = ({
    voltageLevelIds,
    voltageLevelToOmitIds,
    positions,
    filterUuid,
    filterName,
}: NetworkAreaDiagram): DiagramConfig => ({
    voltageLevelIds,
    voltageLevelToOmitIds,
    positions,
    filterUuid,
    filterName,
});

// Only its name is kept, empty if it was never saved
export const isFilterDeleted = ({ filterUuid, filterName }: DiagramConfig) => !filterUuid && filterName !== undefined;

export const getSvgVoltageLevelIds = (svg: DiagramSvg | null) =>
    svg?.additionalMetadata?.voltageLevels.map((vl) => vl.id) ?? [];

// Its own voltage levels, or with a filter those it matches on the current node
export const getShownVoltageLevelIds = ({
    svg,
    voltageLevelIds,
    filterUuid,
}: Pick<NetworkAreaDiagram, 'svg' | 'voltageLevelIds' | 'filterUuid'>) =>
    filterUuid ? getSvgVoltageLevelIds(svg) : voltageLevelIds;
