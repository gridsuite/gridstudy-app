/**
 * Copyright (c) 2023, RTE (http://www.rte-france.com)
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

import { backendFetch } from '@gridsuite/commons-ui';
import type { UUID } from 'node:crypto';
import { PREFIX_STUDY_QUERIES } from './study';

function getDynamicSimulationUrl(studyUuid: UUID, rootNetworkUuid: UUID, nodeUuid: UUID) {
    return `${PREFIX_STUDY_QUERIES}/v1/studies/${encodeURIComponent(studyUuid)}/root-networks/${encodeURIComponent(
        rootNetworkUuid
    )}/nodes/${encodeURIComponent(nodeUuid)}/dynamic-simulation/`;
}

export function downloadDebugFileDynamicSimulation(
    resultUuid: UUID,
    studyUuid: UUID,
    rootNetworkUuid: UUID,
    nodeUuid: UUID
): Promise<Response> {
    console.info(`Download dynamic simulation debug file of '${resultUuid}' ...`);

    const url =
        getDynamicSimulationUrl(studyUuid, rootNetworkUuid, nodeUuid) +
        `results/${encodeURIComponent(resultUuid)}/download-debug-file`;

    console.debug(url);
    return backendFetch(url, {
        method: 'get',
        headers: { 'Content-Type': 'application/json' },
    });
}
