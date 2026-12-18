/**
 * Copyright (c) 2022, RTE (http://www.rte-france.com)
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

import type { UUID } from 'node:crypto';

export const directoriesNotificationType = {
    UPDATE_DIRECTORY: 'UPDATE_DIRECTORY',
};

/**
 * Directories updated by an operation, as notified: those whose content changed, and the root directories which
 * themselves changed.
 */
export function getNotifiedDirectoryUuids(headers: Record<string, string | undefined>): UUID[] {
    return [...JSON.parse(headers.directoryUuids ?? '[]'), ...JSON.parse(headers.changedRoots ?? '[]')];
}
