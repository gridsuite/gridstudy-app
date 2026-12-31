/**
 * Copyright (c) 2026, RTE (http://www.rte-france.com)
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

import type { UUID } from 'node:crypto';
import { backendFetch } from '@gridsuite/commons-ui';
import { PREFIX_STUDY_QUERIES } from './study';

function getStateEstimationServerUrl(studyUuid: UUID, rootNetworkUuid: UUID, nodeUuid: UUID) {
    return `${PREFIX_STUDY_QUERIES}/v1/studies/${encodeURIComponent(studyUuid)}/root-networks/${encodeURIComponent(
        rootNetworkUuid
    )}/nodes/${encodeURIComponent(nodeUuid)}/state-estimation/`;
}

export function downloadDebugFileStateEstimationServer(
    resultUuid: UUID,
    studyUuid: UUID,
    rootNetworkUuid: UUID,
    nodeUuid: UUID
): Promise<Response> {
    console.info(`Download state estimation debug file of '${resultUuid}' ...`);

    const url =
        getStateEstimationServerUrl(studyUuid, rootNetworkUuid, nodeUuid) +
        `results/${encodeURIComponent(resultUuid)}/download-debug-file`;

    console.debug(url);
    return backendFetch(url, {
        method: 'get',
        headers: { 'Content-Type': 'application/json' },
    });
}
