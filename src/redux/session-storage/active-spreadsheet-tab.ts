/**
 * Copyright (c) 2026, RTE (http://www.rte-france.com)
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

import { LOCAL_STORAGE_KEY_PREFIX } from '../../utils/config-params';
import type { UUID } from 'node:crypto';

const ACTIVE_SPREADSHEET_TAB_KEY = `${LOCAL_STORAGE_KEY_PREFIX}:active-spreadsheet-tab`;

export function saveActiveSpreadsheetTab(studyUuid: UUID, workspaceUuid: UUID, spreadsheetTabUuid: UUID): void {
    try {
        sessionStorage.setItem(`${ACTIVE_SPREADSHEET_TAB_KEY}:${studyUuid}:${workspaceUuid}`, spreadsheetTabUuid);
    } catch (err) {
        console.warn('Failed to save current spreadsheet tab uuid:', err);
    }
}

export function getActiveSpreadsheetTab(studyUuid: UUID, workspaceUuid: UUID): UUID | null {
    try {
        const stored = sessionStorage.getItem(`${ACTIVE_SPREADSHEET_TAB_KEY}:${studyUuid}:${workspaceUuid}`);
        return stored ? (stored as UUID) : null;
    } catch (err) {
        console.warn('Failed to read current spreadsheet tab uuid:', err);
        return null;
    }
}
