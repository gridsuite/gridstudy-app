/**
 * Copyright (c) 2026, RTE (http://www.rte-france.com)
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

import type { UUID } from 'node:crypto';
import { backendFetchJson } from '@gridsuite/commons-ui';
import { fetchLogMatches } from './index';

jest.mock('@gridsuite/commons-ui', () => ({
    ...jest.requireActual('@gridsuite/commons-ui'),
    backendFetchJson: jest.fn(),
}));

const STUDY = '11111111-1111-1111-1111-111111111111' as UUID;
const NODE = '22222222-2222-2222-2222-222222222222' as UUID;
const ROOT = '33333333-3333-3333-3333-333333333333' as UUID;
const REPORT = '44444444-4444-4444-4444-444444444444' as UUID;

const fetchJson = jest.mocked(backendFetchJson);

const SEARCH_TERMS = [
    'French',
    '|x|',
    '2 French branch(es) have r > |x| (may cause numerical issues)',
    'A&B',
    'A+B',
    '100%',
    '%41',
    '#test',
    'a=b',
    '{test}',
    'répartition',
    'A\\B',
];

function lastRawUrl() {
    return String(fetchJson.mock.calls.at(-1)?.[0]);
}

function lastUrl() {
    return new URL(lastRawUrl(), 'http://localhost');
}

function rawSearchTerm() {
    return /[?&]searchTerm=([^&#]*)/.exec(lastRawUrl())?.[1];
}

beforeEach(() => {
    fetchJson.mockReset();
    fetchJson.mockResolvedValue([]);
});

describe('fetchLogMatches', () => {
    it.each(SEARCH_TERMS)('encodes the search term exactly once: %s', async (searchTerm) => {
        await fetchLogMatches(STUDY, NODE, ROOT, REPORT, ['INFO'], '', false, searchTerm, 30);

        expect(fetchJson).toHaveBeenCalledTimes(1);
        expect(lastUrl().searchParams.get('searchTerm')).toBe(searchTerm);
        expect(rawSearchTerm()).toMatch(/^(?:[A-Za-z0-9_.!~*'()-]|%[0-9A-Fa-f]{2}|\+)*$/);
        expect(lastUrl().searchParams.get('reportId')).toBe(REPORT);
        expect(lastUrl().searchParams.get('pageSize')).toBe('30');
    });

    it('encodes the search term for global logs without a report ID', async () => {
        await fetchLogMatches(STUDY, NODE, ROOT, null, [], '', true, '|x|', 30);

        expect(lastUrl().searchParams.has('reportId')).toBe(false);
        expect(lastUrl().searchParams.get('searchTerm')).toBe('|x|');
        expect(rawSearchTerm()).toMatch(/^(?:[A-Za-z0-9_.!~*'()-]|%[0-9A-Fa-f]{2}|\+)*$/);
    });

    it('preserves the other search parameters', async () => {
        const messageFilter = 'A&B';
        const searchTerm = '|x|';

        await fetchLogMatches(STUDY, NODE, ROOT, REPORT, ['INFO', 'WARN'], messageFilter, false, searchTerm, 50);

        const { pathname, searchParams } = lastUrl();

        expect(pathname).toContain(`/studies/${STUDY}/root-networks/${ROOT}/nodes/${NODE}/report/logs/search`);
        expect(searchParams.get('reportId')).toBe(REPORT);
        expect(searchParams.getAll('severityLevels')).toEqual(['INFO', 'WARN']);
        expect(searchParams.get('message')).toBe(messageFilter);
        expect(searchParams.get('searchTerm')).toBe(searchTerm);
        expect(searchParams.get('pageSize')).toBe('50');
        expect(rawSearchTerm()).toMatch(/^(?:[A-Za-z0-9_.!~*'()-]|%[0-9A-Fa-f]{2}|\+)*$/);
    });

    it('returns the search match positions unchanged', async () => {
        const matches = [{ page: 0, rowIndex: 4 }];
        fetchJson.mockResolvedValue(matches);

        await expect(fetchLogMatches(STUDY, NODE, ROOT, REPORT, [], '', false, 'French', 30)).resolves.toEqual(matches);
    });
});
