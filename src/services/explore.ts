/**
 * Copyright (c) 2023, RTE (http://www.rte-france.com)
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

import { ContingencyList } from './study/contingency-list';
import type { UUID } from 'node:crypto';
import { backendFetch, backendFetchJson, ElementType, TABULAR_NUMBER, TabularField } from '@gridsuite/commons-ui';
import { SpreadsheetCollection, SpreadsheetConfig } from 'components/spreadsheet-view/types/spreadsheet.type';

const PREFIX_EXPLORE_SERVER_QUERIES = import.meta.env.VITE_API_GATEWAY + '/explore';

export function createParameter(
    newParameter: any,
    name: string,
    parameterType: ElementType,
    description: string,
    parentDirectoryUuid: UUID
) {
    let urlSearchParams = new URLSearchParams();
    urlSearchParams.append('name', name);
    urlSearchParams.append('type', parameterType);
    urlSearchParams.append('description', description);
    urlSearchParams.append('parentDirectoryUuid', parentDirectoryUuid);
    return backendFetch(PREFIX_EXPLORE_SERVER_QUERIES + '/v1/explore/parameters?' + urlSearchParams.toString(), {
        method: 'post',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newParameter),
    });
}

export function updateParameter(
    id: UUID,
    newParameter: any,
    name: string,
    parameterType: ElementType,
    description: string
) {
    let urlSearchParams = new URLSearchParams();
    urlSearchParams.append('name', name);
    urlSearchParams.append('type', parameterType);
    urlSearchParams.append('description', description);
    return backendFetch(
        PREFIX_EXPLORE_SERVER_QUERIES + '/v1/explore/parameters/' + id + '?' + urlSearchParams.toString(),
        {
            method: 'put',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(newParameter),
        }
    );
}

export function createCompositeModifications(
    name: string,
    description: string,
    parentDirectoryUuid: UUID,
    selectedModificationsUuid: UUID[],
    rootNetworkTags: string[]
) {
    let urlSearchParams = new URLSearchParams();
    urlSearchParams.append('name', name);
    urlSearchParams.append('description', description);
    urlSearchParams.append('parentDirectoryUuid', parentDirectoryUuid);
    rootNetworkTags.forEach((rootNetworkTag) => urlSearchParams.append('rootNetworkTags', rootNetworkTag));
    return backendFetch(
        PREFIX_EXPLORE_SERVER_QUERIES + '/v1/explore/composite-modifications?' + urlSearchParams.toString(),
        {
            method: 'post',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(selectedModificationsUuid),
        }
    );
}

export function updateCompositeModifications(
    id: UUID,
    name: string,
    description: string,
    selectedModificationsUuid: UUID[]
) {
    let urlSearchParams = new URLSearchParams();
    urlSearchParams.append('name', name);
    urlSearchParams.append('description', description);
    return backendFetch(
        PREFIX_EXPLORE_SERVER_QUERIES + '/v1/explore/composite-modifications/' + id + '?' + urlSearchParams.toString(),
        {
            method: 'put',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(selectedModificationsUuid),
        }
    );
}

export function createSpreadsheetModel(
    name: string,
    description: string,
    parentDirectoryUuid: UUID,
    spreadsheetConfig: SpreadsheetConfig
) {
    let urlSearchParams = new URLSearchParams();
    urlSearchParams.append('name', name);
    urlSearchParams.append('description', description);
    urlSearchParams.append('parentDirectoryUuid', parentDirectoryUuid);
    return backendFetch(
        PREFIX_EXPLORE_SERVER_QUERIES + '/v1/explore/spreadsheet-configs?' + urlSearchParams.toString(),
        {
            method: 'post',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(spreadsheetConfig),
        }
    );
}

export function updateSpreadsheetModel(
    id: UUID,
    name: string,
    description: string,
    spreadsheetConfig: SpreadsheetConfig
) {
    let urlSearchParams = new URLSearchParams();
    urlSearchParams.append('name', name);
    urlSearchParams.append('description', description);
    return backendFetch(
        PREFIX_EXPLORE_SERVER_QUERIES + '/v1/explore/spreadsheet-configs/' + id + '?' + urlSearchParams.toString(),
        {
            method: 'put',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(spreadsheetConfig),
        }
    );
}

export function saveSpreadsheetCollection(
    spreadsheetCollection: SpreadsheetCollection,
    name: string,
    description: string,
    parentDirectoryUuid: UUID
) {
    let urlSearchParams = new URLSearchParams();
    urlSearchParams.append('name', name);
    urlSearchParams.append('description', description);
    urlSearchParams.append('parentDirectoryUuid', parentDirectoryUuid);

    return backendFetch(
        PREFIX_EXPLORE_SERVER_QUERIES + '/v1/explore/spreadsheet-config-collections?' + urlSearchParams.toString(),
        {
            method: 'post',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(spreadsheetCollection),
        }
    );
}

export function updateSpreadsheetCollection(
    id: UUID,
    spreadsheetCollection: SpreadsheetCollection,
    name: string,
    description: string
) {
    let urlSearchParams = new URLSearchParams();
    urlSearchParams.append('name', name);
    urlSearchParams.append('description', description);

    return backendFetch(
        PREFIX_EXPLORE_SERVER_QUERIES +
            '/v1/explore/spreadsheet-config-collections/' +
            id +
            '?' +
            urlSearchParams.toString(),
        {
            method: 'put',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(spreadsheetCollection),
        }
    );
}

/**
 * Create Contingency List
 * @returns {Promise<Response>}
 */
export function createContingencyList(
    newContingencyList: ContingencyList,
    contingencyListName: string,
    description: string,
    parentDirectoryUuid: string
) {
    console.info('Creating a new contingency list...');
    let urlSearchParams = new URLSearchParams();
    urlSearchParams.append('description', description);
    urlSearchParams.append('parentDirectoryUuid', parentDirectoryUuid);

    const createContingencyListUrl =
        PREFIX_EXPLORE_SERVER_QUERIES +
        '/v1/explore/identifier-contingency-lists/' +
        encodeURIComponent(contingencyListName) +
        '?' +
        urlSearchParams.toString();
    return backendFetch(createContingencyListUrl, {
        method: 'post',
        body: JSON.stringify(newContingencyList),
    });
}

export interface DiagramConfigPosition {
    voltageLevelId: string;
    xPosition?: number;
    yPosition?: number;
    xLabelPosition?: number;
    yLabelPosition?: number;
}

export const DIAGRAM_CONFIG_POSITION_FIELDS: (TabularField & { id: keyof DiagramConfigPosition })[] = [
    { id: 'voltageLevelId', required: true },
    { id: 'xPosition', required: true, type: TABULAR_NUMBER },
    { id: 'yPosition', required: true, type: TABULAR_NUMBER },
    { id: 'xLabelPosition', required: true, type: TABULAR_NUMBER },
    { id: 'yLabelPosition', required: true, type: TABULAR_NUMBER },
];

export const DIAGRAM_CONFIG_POSITION_COLUMNS = DIAGRAM_CONFIG_POSITION_FIELDS.map((field) => field.id);

export interface DiagramConfig {
    // Without the voltage levels of the filter
    voltageLevelIds: string[];
    voltageLevelToOmitIds: string[];
    positions: DiagramConfigPosition[];
    // Filter mode: the diagram shows what this filter matches on the current node
    filterUuid?: UUID;
    // Kept without its uuid once the filter is deleted, to still name it
    filterName?: string;
}

export function getDiagramConfig(id: UUID): Promise<DiagramConfig> {
    console.info('Fetching diagram config ' + id);
    return backendFetchJson(PREFIX_EXPLORE_SERVER_QUERIES + '/v1/explore/diagram-config/' + id);
}

export function createDiagramConfig(
    newDiagramConfig: DiagramConfig,
    diagramConfigName: string,
    description: string,
    parentDirectoryUuid: string
) {
    console.info('Creating a new diagram config...');
    let urlSearchParams = new URLSearchParams();
    urlSearchParams.append('name', diagramConfigName);
    urlSearchParams.append('description', description);
    urlSearchParams.append('parentDirectoryUuid', parentDirectoryUuid);

    const createDiagramConfigUrl =
        PREFIX_EXPLORE_SERVER_QUERIES + '/v1/explore/diagram-config?' + urlSearchParams.toString();
    return backendFetch(createDiagramConfigUrl, {
        method: 'post',
        body: JSON.stringify(newDiagramConfig),
        headers: { 'Content-Type': 'application/json' },
    });
}

export function updateDiagramConfig(id: UUID, diagramConfig: DiagramConfig, name: string, description: string) {
    console.info('Updating diagram config ' + name);
    let urlSearchParams = new URLSearchParams();
    urlSearchParams.append('name', name);
    urlSearchParams.append('description', description);

    const createDiagramConfigUrl =
        PREFIX_EXPLORE_SERVER_QUERIES + '/v1/explore/diagram-config/' + id + '?' + urlSearchParams.toString();
    return backendFetch(createDiagramConfigUrl, {
        method: 'put',
        body: JSON.stringify(diagramConfig),
        headers: { 'Content-Type': 'application/json' },
    });
}

export function saveWorkspaceConfig(name: string, description: string, parentDirectoryUuid: UUID, workspaceId: UUID) {
    console.info('Creating a new workspace...');
    let urlSearchParams = new URLSearchParams();
    urlSearchParams.append('name', name);
    urlSearchParams.append('description', description);
    urlSearchParams.append('parentDirectoryUuid', parentDirectoryUuid);
    urlSearchParams.append('workspaceId', workspaceId);

    return backendFetch(PREFIX_EXPLORE_SERVER_QUERIES + '/v1/explore/workspaces?' + urlSearchParams.toString(), {
        method: 'post',
        headers: { 'Content-Type': 'application/json' },
    });
}

export function updateWorkspaceConfig(id: UUID, name: string, description: string, workspaceId: UUID) {
    console.info('Updating workspace ' + name);
    let urlSearchParams = new URLSearchParams();
    urlSearchParams.append('name', name);
    urlSearchParams.append('description', description);
    urlSearchParams.append('workspaceId', workspaceId);

    return backendFetch(
        PREFIX_EXPLORE_SERVER_QUERIES + '/v1/explore/workspaces/' + id + '?' + urlSearchParams.toString(),
        {
            method: 'put',
            headers: { 'Content-Type': 'application/json' },
        }
    );
}

/**
 * Moves a composite modification of the node out of the study into a directory of GridExplore,
 * and replaces it in the node by a reference to the newly shared composite modification.
 */
export function shareCompositeModification(
    studyUuid: UUID | null,
    nodeUuid: UUID | undefined,
    modificationUuid: UUID,
    name: string,
    description: string,
    parentDirectoryUuid: UUID
) {
    let urlSearchParams = new URLSearchParams();
    urlSearchParams.append('name', name);
    urlSearchParams.append('description', description);
    urlSearchParams.append('parentDirectoryUuid', parentDirectoryUuid);
    console.info('Sharing composite modification');
    const url =
        `${PREFIX_EXPLORE_SERVER_QUERIES}/v1/explore/studies/${studyUuid}` +
        `/nodes/${nodeUuid}/network-modifications/${modificationUuid}` +
        `/share?${urlSearchParams.toString()}`;
    return backendFetch(url, { method: 'POST' });
}
