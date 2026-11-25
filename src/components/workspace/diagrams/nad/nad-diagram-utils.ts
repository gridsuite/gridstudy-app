/**
 * Copyright (c) 2026, RTE (http://www.rte-france.com)
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

import type { DiagramSvg, NetworkAreaDiagram } from '../../../grid-layout/cards/diagrams/diagram.type';

export const isFilterDeleted = ({
    filterUuid,
    deletedFilterUuid,
}: Pick<NetworkAreaDiagram, 'filterUuid' | 'deletedFilterUuid'>) => !!filterUuid && filterUuid === deletedFilterUuid;

export const getActiveFilterUuid = (diagram: Pick<NetworkAreaDiagram, 'filterUuid' | 'deletedFilterUuid'>) =>
    isFilterDeleted(diagram) ? undefined : diagram.filterUuid;

export const getSvgVoltageLevelIds = (svg: DiagramSvg | null) =>
    svg?.additionalMetadata?.voltageLevels.map((vl) => vl.id) ?? [];

// Its own voltage levels, or with an active filter those its filter matches on the current node
export const getShownVoltageLevelIds = (
    diagram: Pick<NetworkAreaDiagram, 'svg' | 'voltageLevelIds' | 'filterUuid' | 'deletedFilterUuid'>
) => (getActiveFilterUuid(diagram) ? getSvgVoltageLevelIds(diagram.svg) : diagram.voltageLevelIds);

// The filter of the NAD config the diagram is drawn from, when the panel has none of its own yet: then its list is
// what the config adds to the filter
export const getNadConfigFilter = (
    diagram: Pick<NetworkAreaDiagram, 'filterUuid' | 'nadConfigUuid' | 'currentNadConfigUuid'>,
    svg: DiagramSvg,
    alreadyAdopted: boolean
): Pick<NetworkAreaDiagram, 'filterUuid' | 'voltageLevelIds' | 'voltageLevelToOmitIds'> | undefined => {
    const metadata = svg.additionalMetadata;
    if (
        alreadyAdopted ||
        diagram.filterUuid ||
        !diagram.nadConfigUuid ||
        diagram.currentNadConfigUuid ||
        !metadata?.filterUuid ||
        !metadata.nadConfigVoltageLevelIds
    ) {
        return undefined;
    }
    return {
        filterUuid: metadata.filterUuid,
        voltageLevelIds: metadata.nadConfigVoltageLevelIds,
        voltageLevelToOmitIds: metadata.nadConfigVoltageLevelToOmitIds ?? [],
    };
};
