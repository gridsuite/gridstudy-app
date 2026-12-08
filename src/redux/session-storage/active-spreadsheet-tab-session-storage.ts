/**
 * Copyright (c) 2026, RTE (http://www.rte-france.com)
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

import type { UUID } from 'node:crypto';
import { APP_NAME } from '../../utils/config-params';

const SESSION_STORAGE_ACTIVE_SPREADSHEET_TAB_KEY_PREFIX = APP_NAME.toUpperCase() + '_ACTIVE_SPREADSHEET_TAB_';

function getActiveSpreadsheetTabKey(studyUuid: UUID) {
    return SESSION_STORAGE_ACTIVE_SPREADSHEET_TAB_KEY_PREFIX + studyUuid;
}

export function saveActiveSpreadsheetTabToSessionStorage(studyUuid: UUID, tabUuid: UUID) {
    try {
        sessionStorage.setItem(getActiveSpreadsheetTabKey(studyUuid), tabUuid);
    } catch (error) {
        console.warn('Failed to save active spreadsheet tab:', error);
    }
}

export function consumeActiveSpreadsheetTabFromSessionStorage(studyUuid: UUID): UUID | null {
    try {
        const key = getActiveSpreadsheetTabKey(studyUuid);
        const tabUuid = sessionStorage.getItem(key);
        sessionStorage.removeItem(key);
        const navigationEntry = performance.getEntriesByType('navigation')[0] as
            PerformanceNavigationTiming | undefined;

        return navigationEntry?.type === 'reload' ? (tabUuid as UUID | null) : null;
    } catch (error) {
        console.warn('Failed to restore active spreadsheet tab:', error);
        return null;
    }
}
