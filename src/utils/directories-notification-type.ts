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

/** What one operation updated, sent as the payload of a directory update */
export interface DirectoryUpdateInfos {
    /** directories whose content changed */
    directoryUuids: UUID[];
    /** root directories which themselves changed (created, deleted, updated, moved, subdirectories) */
    changedRoots: UUID[];
    /** the elements created, updated, moved or deleted */
    elementUuids: UUID[];
    elementNames: string[];
}

/**
 * Directories updated by an operation, as notified: those whose content changed, and the root directories which
 * themselves changed.
 */
export function getNotifiedDirectoryUuids({ directoryUuids, changedRoots }: DirectoryUpdateInfos): UUID[] {
    return [...directoryUuids, ...changedRoots];
}
