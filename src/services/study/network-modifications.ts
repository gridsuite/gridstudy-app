/**
 * Copyright (c) 2023, RTE (http://www.rte-france.com)
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

import {
    backendFetch,
    backendFetchJson,
    backendFetchText,
    BalancesAdjustmentDto,
    NetworkReductionDto,
    DeleteAttachingLineDto,
    EquipmentDeletionDto,
    EquipmentInfos,
    LineAttachToVoltageLevelCreationDto,
    LoadCreationDto,
    LoadModificationDto,
    MODIFICATION_TYPES,
    ModificationType,
    safeEncodeURIComponent,
    SubstationCreationDto,
    SubstationModificationDto,
    NetworkModificationMetadata,
    VoltageLevelModificationDto,
    ByFilterDeletionDto,
    EquipmentType,
    ModificationByAssignmentDto,
    GeneratorCreationDto,
    GeneratorModificationDto,
    ShuntCompensatorCreationDto,
    ShuntCompensatorModificationDto,
    BatteryCreationDto,
    BatteryModificationDto,
    LineCreationDto,
    LineModificationDto,
    ModificationByFormulaDto,
    TwoWindingsTransformerCreationDto,
    TwoWindingsTransformerModificationDto,
    StaticVarCompensatorCreationDto,
    StaticVarCompensatorModificationDto,
    CouplingDeviceCreationDto,
    CreateVoltageLevelTopologyDto,
    VoltageLevelSectionCreationDto,
    VscHdvLineCreationDto,
    VscHdvLineModificationDto,
    MoveVoltageLevelFeederBaysDto,
    TopologyVoltageLevelModificationDto,
    TabularModificationRow,
    TabularProperty,
    LccModificationDto,
    LccHvdcLineCreationDto,
    LinesAttachToSplittingLinesDto,
    GenerationDispatchDto,
    VariationScalingDto,
} from '@gridsuite/commons-ui';
import { getStudyUrl, getStudyUrlWithNodeUuid } from './index';
import { BRANCH_SIDE, OPERATING_STATUS_ACTION } from '../../components/network/constants';
import type { UUID } from 'node:crypto';
import { DivideLineInfo, VoltageLevelCreationInfo } from '../network-modification-types';
import type { SwitchInfos } from './network-map.type';

function getNetworkModificationUrl(studyUuid: string | null | undefined, nodeUuid: string | undefined) {
    return getStudyUrlWithNodeUuid(studyUuid, nodeUuid) + '/network-modifications';
}

export function changeNetworkModificationOrder(
    studyUuid: UUID | null,
    nodeUuid: UUID | undefined,
    itemUuid: UUID,
    insertBeforeUuid: UUID
) {
    console.info('reorder node ' + nodeUuid + ' of study ' + studyUuid + ' ...');
    const url =
        getStudyUrlWithNodeUuid(studyUuid, nodeUuid) +
        '/network-modification/' +
        itemUuid +
        '?' +
        new URLSearchParams({ insertBeforeUuid: insertBeforeUuid || '' }).toString();
    console.debug(url);
    return backendFetch(url, { method: 'put' });
}

/**
 * Move a composite sub-modification within or between composites, or between a composite and the group root.
 *
 * The four scenarios are encoded by the nullable sourceCompositeUuid / targetCompositeUuid:
 *  - both present  → sub-to-sub (same composite = reorder, different = cross-composite move)
 *  - source only   → extract from composite to root level
 *  - target only   → embed root-level modification into a composite
 *
 * @param studyUuid
 * @param nodeUuid
 * @param modificationUuid
 * @param sourceCompositeUuid  UUID of the composite that currently owns the modification; null if at root
 * @param targetCompositeUuid  UUID of the target composite; null to place at root level
 * @param insertBeforeUuid           insert before this UUID in the target collection; null to append at end
 */
export function changeCompositeSubModificationOrder(
    studyUuid: UUID | null,
    nodeUuid: UUID | undefined,
    modificationUuid: UUID,
    sourceCompositeUuid: UUID | null,
    targetCompositeUuid: UUID | null,
    insertBeforeUuid: UUID | null
) {
    console.info('move composite sub-modification ' + modificationUuid + ' in node ' + nodeUuid);
    const params = new URLSearchParams();
    if (sourceCompositeUuid) params.set('sourceCompositeUuid', sourceCompositeUuid);
    if (targetCompositeUuid) params.set('targetCompositeUuid', targetCompositeUuid);
    if (insertBeforeUuid) params.set('insertBeforeUuid', insertBeforeUuid);
    const url =
        getStudyUrlWithNodeUuid(studyUuid, nodeUuid) +
        '/composite-sub-modification/' +
        modificationUuid +
        (params.toString() ? '?' + params.toString() : '');
    console.debug(url);
    return backendFetch(url, { method: 'put' });
}

export function stashModifications(studyUuid: UUID | null, nodeUuid: UUID | undefined, modificationUuids: UUID[]) {
    const urlSearchParams = new URLSearchParams();
    urlSearchParams.append('stashed', String(true));
    urlSearchParams.append('uuids', String(modificationUuids));
    const modificationDeleteUrl = getNetworkModificationUrl(studyUuid, nodeUuid) + '?' + urlSearchParams.toString();
    console.debug(modificationDeleteUrl);
    return backendFetch(modificationDeleteUrl, {
        method: 'PUT',
    });
}

export function restoreModifications(studyUuid: UUID | null, nodeUuid: UUID | undefined, modificationUuids: UUID[]) {
    const urlSearchParams = new URLSearchParams();
    urlSearchParams.append('stashed', String(false));
    urlSearchParams.append('uuids', String(modificationUuids));
    const RestoreModificationsUrl = getNetworkModificationUrl(studyUuid, nodeUuid) + '?' + urlSearchParams.toString();

    console.debug(RestoreModificationsUrl);
    return backendFetch(RestoreModificationsUrl, {
        method: 'PUT',
    });
}

export function deleteModifications(studyUuid: UUID | null, nodeUuid: UUID | undefined, modificationUuids: UUID[]) {
    const urlSearchParams = new URLSearchParams();
    urlSearchParams.append('uuids', String(modificationUuids));

    const modificationDeleteUrl = getNetworkModificationUrl(studyUuid, nodeUuid) + '?' + urlSearchParams.toString();

    console.debug(modificationDeleteUrl);
    return backendFetch(modificationDeleteUrl, {
        method: 'DELETE',
    });
}

export function requestNetworkChange(studyUuid: string, nodeUuid: UUID, groovyScript: string) {
    console.info('Creating groovy script (request network change)');
    const changeUrl = getNetworkModificationUrl(studyUuid, nodeUuid);
    console.debug(changeUrl);
    return backendFetchText(changeUrl, {
        method: 'POST',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/text',
        },
        body: JSON.stringify({
            type: MODIFICATION_TYPES.GROOVY_SCRIPT.type,
            script: groovyScript,
        }),
    });
}

function changeOperatingStatus(
    studyUuid: UUID | undefined | null,
    nodeUuid: UUID | undefined,
    equipment: Partial<EquipmentInfos> | null,
    action: string
) {
    const changeOperatingStatusUrl = getNetworkModificationUrl(studyUuid, nodeUuid);
    console.debug('%s with action: %s', changeOperatingStatusUrl, action);

    let energizedVoltageLevelId;
    switch (action) {
        case OPERATING_STATUS_ACTION.ENERGISE_END_ONE:
            energizedVoltageLevelId = equipment?.voltageLevelId1;
            break;
        case OPERATING_STATUS_ACTION.ENERGISE_END_TWO:
            energizedVoltageLevelId = equipment?.voltageLevelId2;
            break;
        default:
            energizedVoltageLevelId = undefined;
    }

    return backendFetch(changeOperatingStatusUrl, {
        method: 'POST',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/text',
        },
        body: JSON.stringify({
            type: MODIFICATION_TYPES.OPERATING_STATUS_MODIFICATION.type,
            equipmentId: equipment?.id,
            energizedVoltageLevelId: energizedVoltageLevelId,
            action: action,
        }),
    });
}

export function lockoutEquipment(
    studyUuid: UUID | undefined,
    nodeUuid: UUID | undefined,
    equipment: EquipmentInfos | null
) {
    console.info('locking out equipment ' + equipment?.id + ' ...');
    return changeOperatingStatus(studyUuid, nodeUuid, equipment, OPERATING_STATUS_ACTION.LOCKOUT);
}

export function tripEquipment(
    studyUuid: UUID | undefined | null,
    nodeUuid: UUID | undefined,
    equipment: Partial<EquipmentInfos> | null
) {
    console.info('tripping equipment ' + equipment?.id + ' ...');
    return changeOperatingStatus(studyUuid, nodeUuid, equipment, OPERATING_STATUS_ACTION.TRIP);
}

export function energiseEquipmentEnd(
    studyUuid: UUID | undefined,
    nodeUuid: UUID | undefined,
    branch: EquipmentInfos | null,
    branchSide: string
) {
    console.info('energise branch ' + branch?.id + ' on side ' + branchSide + ' ...');
    return changeOperatingStatus(
        studyUuid,
        nodeUuid,
        branch,
        branchSide === BRANCH_SIDE.ONE
            ? OPERATING_STATUS_ACTION.ENERGISE_END_ONE
            : OPERATING_STATUS_ACTION.ENERGISE_END_TWO
    );
}

export function switchOnEquipment(
    studyUuid: UUID | undefined,
    nodeUuid: UUID | undefined,
    branch: EquipmentInfos | null
) {
    console.info('switching on branch ' + branch?.id + ' ...');
    return changeOperatingStatus(studyUuid, nodeUuid, branch, OPERATING_STATUS_ACTION.SWITCH_ON);
}

export function generationDispatch(
    studyUuid: UUID,
    nodeUuid: UUID,
    modificationUuid: UUID | undefined,
    dto: GenerationDispatchDto
) {
    let generationDispatchUrl = getNetworkModificationUrl(studyUuid, nodeUuid);
    if (modificationUuid) {
        console.info('Updating generation dispatch ');
        generationDispatchUrl = generationDispatchUrl + '/' + encodeURIComponent(modificationUuid);
    } else {
        console.info('Creating generation dispatch ');
    }

    return backendFetchText(generationDispatchUrl, {
        method: modificationUuid ? 'PUT' : 'POST',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(dto),
    });
}

export function generatorScaling(
    studyUuid: UUID,
    nodeUuid: UUID,
    modificationUuid: UUID | undefined,
    variationScalingDto: VariationScalingDto
) {
    const body = JSON.stringify(variationScalingDto);

    let generatorScalingUrl = getNetworkModificationUrl(studyUuid, nodeUuid);
    if (modificationUuid) {
        console.info('generator scaling update', body);
        generatorScalingUrl = generatorScalingUrl + '/' + encodeURIComponent(modificationUuid);
    }

    return backendFetch(generatorScalingUrl, {
        method: modificationUuid ? 'PUT' : 'POST',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
        },
        body,
    }).then((response) =>
        response.ok
            ? response.text()
            : response.text().then((text: string) => Promise.reject(new Error('Error generator scaling : ' + text)))
    );
}

export function createBattery(
    studyUuid: UUID,
    nodeUuid: UUID,
    modificationUuid: UUID | undefined,
    dto: BatteryCreationDto
) {
    let createBatteryUrl = getNetworkModificationUrl(studyUuid, nodeUuid);
    if (modificationUuid) {
        createBatteryUrl += '/' + encodeURIComponent(modificationUuid);
        console.info('Updating battery creation');
    } else {
        console.info('Creating battery creation');
    }
    return backendFetchText(createBatteryUrl, {
        method: modificationUuid ? 'PUT' : 'POST',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(dto),
    });
}

export function modifyBattery(
    studyUuid: UUID,
    nodeUuid: UUID,
    modificationUuid: UUID | undefined,
    dto: BatteryModificationDto
) {
    let modificationUrl = getNetworkModificationUrl(studyUuid, nodeUuid);
    if (modificationUuid) {
        modificationUrl += '/' + encodeURIComponent(modificationUuid);
        console.info('Updating battery modification');
    } else {
        console.info('Creating battery modification');
    }
    return backendFetchText(modificationUrl, {
        method: modificationUuid ? 'PUT' : 'POST',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(dto),
    });
}

export function modifyStaticVarCompensator(
    studyUuid: UUID,
    nodeUuid: UUID,
    modificationUuid: UUID | undefined,
    dto: StaticVarCompensatorModificationDto
) {
    let modificationUrl = getNetworkModificationUrl(studyUuid, nodeUuid);
    if (modificationUuid) {
        modificationUrl += '/' + encodeURIComponent(modificationUuid);
        console.info('Updating static var compensator modification');
    } else {
        console.info('Creating static var compensator modification');
    }
    return backendFetchText(modificationUrl, {
        method: modificationUuid ? 'PUT' : 'POST',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(dto),
    });
}

export function createLoad(studyUuid: UUID, nodeUuid: UUID, modificationUuid: UUID | undefined, dto: LoadCreationDto) {
    let createLoadUrl = getNetworkModificationUrl(studyUuid, nodeUuid);

    if (modificationUuid) {
        createLoadUrl += '/' + safeEncodeURIComponent(modificationUuid);
        console.info('Updating load creation');
    } else {
        console.info('Creating load creation');
    }

    return backendFetchText(createLoadUrl, {
        method: modificationUuid ? 'PUT' : 'POST',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(dto),
    });
}

export function modifyLoad(
    studyUuid: UUID,
    nodeUuid: UUID,
    modificationUuid: UUID | undefined,
    dto: LoadModificationDto
) {
    let modifyLoadUrl = getNetworkModificationUrl(studyUuid, nodeUuid);
    if (modificationUuid) {
        modifyLoadUrl += '/' + encodeURIComponent(modificationUuid);
        console.info('Updating load modification');
    } else {
        console.info('Creating load modification');
    }

    return backendFetchText(modifyLoadUrl, {
        method: modificationUuid ? 'PUT' : 'POST',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(dto),
    });
}

export function modifyGenerator(
    studyUuid: UUID,
    nodeUuid: UUID,
    modificationUuid: UUID | undefined,
    dto: GeneratorModificationDto
) {
    let modificationUrl = getNetworkModificationUrl(studyUuid, nodeUuid);

    if (modificationUuid) {
        modificationUrl += '/' + encodeURIComponent(modificationUuid);
        console.info('Updating generator modification');
    } else {
        console.info('Creating generator modification');
    }
    return backendFetchText(modificationUrl, {
        method: modificationUuid ? 'PUT' : 'POST',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(dto),
    });
}

export function createGenerator(
    studyUuid: UUID,
    nodeUuid: UUID,
    modificationUuid: UUID | undefined,
    dto: GeneratorCreationDto
) {
    let createGeneratorUrl = getNetworkModificationUrl(studyUuid, nodeUuid);
    if (modificationUuid) {
        createGeneratorUrl += '/' + encodeURIComponent(modificationUuid);
        console.info('Updating generator creation');
    } else {
        console.info('Creating generator creation');
    }
    return backendFetchText(createGeneratorUrl, {
        method: modificationUuid ? 'PUT' : 'POST',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(dto),
    });
}

export function createShuntCompensator({
    shuntCompensatorCreationInfos,
    studyUuid,
    nodeUuid,
    modificationUuid,
    isUpdate,
}: {
    shuntCompensatorCreationInfos: ShuntCompensatorCreationDto;
    studyUuid: UUID;
    nodeUuid: UUID;
    modificationUuid?: string;
    isUpdate: boolean;
}) {
    let createShuntUrl = getNetworkModificationUrl(studyUuid, nodeUuid);
    if (modificationUuid) {
        createShuntUrl += '/' + encodeURIComponent(modificationUuid);
        console.info('Updating shunt compensator creation');
    } else {
        console.info('Creating shunt compensator creation');
    }

    return backendFetchText(createShuntUrl, {
        method: isUpdate ? 'PUT' : 'POST',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(shuntCompensatorCreationInfos),
    });
}

export function modifyShuntCompensator({
    shuntCompensatorModificationDto,
    studyUuid,
    nodeUuid,
    modificationUuid,
    isUpdate,
}: {
    shuntCompensatorModificationDto: ShuntCompensatorModificationDto;
    studyUuid: UUID;
    nodeUuid?: UUID;
    modificationUuid: string | null;
    isUpdate: boolean;
}) {
    let modificationUrl = getNetworkModificationUrl(studyUuid, nodeUuid);

    if (modificationUuid) {
        modificationUrl += '/' + encodeURIComponent(modificationUuid);
        console.info('Updating shunt compensator modification');
    } else {
        console.info('Creating shunt compensator modification');
    }

    return backendFetchText(modificationUrl, {
        method: isUpdate ? 'PUT' : 'POST',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(shuntCompensatorModificationDto),
    });
}

export function createStaticVarCompensator(
    studyUuid: string,
    nodeUuid: UUID,
    staticVarCompensatorCreationDto: StaticVarCompensatorCreationDto,
    uuid?: UUID
) {
    let createStaticVarCompensatorUrl = getNetworkModificationUrl(studyUuid, nodeUuid);

    if (uuid) {
        createStaticVarCompensatorUrl += '/' + encodeURIComponent(uuid);
        console.info('Updating static var compensator creation');
    } else {
        console.info('Creating static var compensator creation');
    }

    return backendFetchText(createStaticVarCompensatorUrl, {
        method: uuid ? 'PUT' : 'POST',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(staticVarCompensatorCreationDto),
    });
}

export function createLine({
    lineCreationInfos,
    studyUuid,
    nodeUuid,
    isUpdate = false,
    modificationUuid,
}: {
    lineCreationInfos: LineCreationDto;
    studyUuid: UUID;
    nodeUuid: UUID;
    modificationUuid?: string | null;
    isUpdate: boolean;
}) {
    let createLineUrl = getNetworkModificationUrl(studyUuid, nodeUuid);

    if (modificationUuid) {
        createLineUrl += '/' + encodeURIComponent(modificationUuid);
        console.info('Updating line creation');
    } else {
        console.info('Creating line creation');
    }

    return backendFetchText(createLineUrl, {
        method: isUpdate ? 'PUT' : 'POST',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(lineCreationInfos),
    });
}

export function modifyLine(
    studyUuid: UUID,
    nodeUuid: UUID,
    modificationUuid: UUID | undefined,
    dto: LineModificationDto
) {
    let modifyLineUrl = getNetworkModificationUrl(studyUuid, nodeUuid);
    if (modificationUuid) {
        modifyLineUrl += '/' + encodeURIComponent(modificationUuid);
        console.info('Updating line modification');
    } else {
        console.info('Creating line modification');
    }

    return backendFetchText(modifyLineUrl, {
        method: modificationUuid ? 'PUT' : 'POST',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(dto),
    });
}

export function createTwoWindingsTransformer(
    studyUuid: UUID,
    nodeUuid: UUID,
    modificationUuid: UUID | undefined,
    dto: TwoWindingsTransformerCreationDto
) {
    let url = getNetworkModificationUrl(studyUuid, nodeUuid);

    if (modificationUuid) {
        url += '/' + safeEncodeURIComponent(modificationUuid);
        console.info('Updating two windings transformer creation');
    } else {
        console.info('Creating two windings transformer creation');
    }

    return backendFetchText(url, {
        method: modificationUuid ? 'PUT' : 'POST',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(dto),
    });
}

export function modifyTwoWindingsTransformer(
    studyUuid: UUID,
    nodeUuid: UUID,
    modificationUuid: UUID | undefined,
    dto: TwoWindingsTransformerModificationDto
) {
    let url = getNetworkModificationUrl(studyUuid, nodeUuid);

    if (modificationUuid) {
        url += '/' + safeEncodeURIComponent(modificationUuid);
        console.info('Updating two windings transformer modification');
    } else {
        console.info('Creating two windings transformer modification');
    }

    return backendFetchText(url, {
        method: modificationUuid ? 'PUT' : 'POST',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(dto),
    });
}

export interface CreateTabularModificationProps {
    studyUuid: UUID;
    nodeUuid: UUID;
    modificationType: string;
    modifications: TabularModificationRow[];
    modificationUuid: UUID;
    tabularType:
        | ModificationType.LIMIT_SETS_TABULAR_MODIFICATION
        | ModificationType.TABULAR_MODIFICATION
        | ModificationType.TABULAR_CREATION;
    csvFilename?: string;
    properties?: TabularProperty[];
}

export function createTabularModification({
    studyUuid,
    nodeUuid,
    modificationType,
    modifications,
    modificationUuid,
    tabularType,
    csvFilename,
    properties,
}: CreateTabularModificationProps) {
    let tabularModificationUrl = getNetworkModificationUrl(studyUuid, nodeUuid);
    const isUpdate = !!modificationUuid;
    if (isUpdate) {
        tabularModificationUrl += '/' + encodeURIComponent(modificationUuid);
        console.info('Updating ' + tabularType);
    } else {
        console.info('Creating ' + tabularType);
    }

    return backendFetchText(tabularModificationUrl, {
        method: isUpdate ? 'PUT' : 'POST',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            type: tabularType,
            modificationType: modificationType,
            modifications: modifications,
            properties: properties,
            csvFilename: csvFilename,
        }),
    });
}

export function createSubstation(
    studyUuid: UUID,
    nodeUuid: UUID,
    modificationUuid: UUID | undefined,
    dto: SubstationCreationDto
) {
    const body = JSON.stringify(dto);
    let url = getNetworkModificationUrl(studyUuid, nodeUuid);
    if (modificationUuid) {
        url += '/' + encodeURIComponent(modificationUuid);
        console.info('Updating substation creation', { url, body });
    } else {
        console.info('Creating substation creation', { url, body });
    }

    return backendFetchText(url, {
        method: modificationUuid ? 'PUT' : 'POST',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
        },
        body,
    });
}

/**
 * Formats the properties of an array of properties so it can be consumed by the backend.
 * @returns {Array<{name: string, value: string, previousValue: string, added: boolean, deletionMark: boolean} | null>} - The modified properties.
 */
export function formatPropertiesForBackend(previousProperties: any, newProperties: any) {
    if (JSON.stringify(previousProperties) === JSON.stringify(newProperties)) {
        // return null so the backend does not update the properties
        return null;
    }

    //take each attribute of previousProperties and convert it to and array of { 'name': aa, 'value': yy }
    const previousPropertiesArray = Object.entries(previousProperties).map(([name, value]) => ({ name, value }));
    const newPropertiesArray = Object.entries(newProperties).map(([name, value]) => ({ name, value }));

    const propertiesModifications: any = [];
    previousPropertiesArray.forEach((previousPropertyPair) => {
        const updatedProperty = newPropertiesArray.find((updatedObj) => updatedObj.name === previousPropertyPair.name);

        if (!updatedProperty) {
            // The property has been deleted (does not exist in the new properties array)
            propertiesModifications.push({
                ...previousPropertyPair,
                previousValue: previousPropertyPair.value,
                value: null,
                deletionMark: true,
            });
        } else if (updatedProperty.value !== previousPropertyPair.value) {
            // the property exist in both the previous and the new properties array but has been modified
            propertiesModifications.push({
                ...updatedProperty,
                added: false,
                deletionMark: false,
                previousValue: previousPropertyPair.value,
            });
        }
    });

    newPropertiesArray.forEach((newProperty) => {
        // The property has been added
        const previousProperty = previousPropertiesArray.find((oldObj) => oldObj.name === newProperty.name);
        //the propertie is new ( does not exist in the previous properties array)
        if (!previousProperty) {
            propertiesModifications.push({
                ...newProperty,
                added: true,
                deletionMark: false,
            });
        }
    });
    return propertiesModifications;
}

export function modifySubstation(
    studyUuid: UUID,
    nodeUuid: UUID,
    modificationUuid: UUID | undefined,
    dto: SubstationModificationDto
) {
    let modifyUrl = getNetworkModificationUrl(studyUuid, nodeUuid);

    if (modificationUuid) {
        modifyUrl += '/' + encodeURIComponent(modificationUuid);
        console.info('Updating substation modification');
    } else {
        console.info('Creating substation modification');
    }

    return backendFetchText(modifyUrl, {
        method: modificationUuid ? 'PUT' : 'POST',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(dto),
    });
}

export function createVoltageLevel({
    studyUuid,
    nodeUuid,
    isUpdate,
    modificationUuid,
    ...dto
}: VoltageLevelCreationInfo) {
    let createVoltageLevelUrl = getNetworkModificationUrl(studyUuid, nodeUuid);

    if (isUpdate) {
        createVoltageLevelUrl += '/' + safeEncodeURIComponent(modificationUuid);
        console.info('Updating voltage level creation');
    } else {
        console.info('Creating voltage level creation');
    }

    const body = JSON.stringify(dto);

    return backendFetchText(createVoltageLevelUrl, {
        method: isUpdate ? 'PUT' : 'POST',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
        },
        body: body,
    });
}

export function modifyVoltageLevel({
    studyUuid,
    nodeUuid,
    modificationUuid,
    ...dto
}: {
    studyUuid: UUID;
    nodeUuid: UUID;
    modificationUuid?: UUID;
} & VoltageLevelModificationDto) {
    let modificationUrl = getNetworkModificationUrl(studyUuid, nodeUuid);

    const isUpdate = !!modificationUuid;
    if (isUpdate) {
        modificationUrl += '/' + encodeURIComponent(modificationUuid);
        console.info('Updating voltage level modification');
    } else {
        console.info('Creating voltage level modification');
    }

    return backendFetchText(modificationUrl, {
        method: isUpdate ? 'PUT' : 'POST',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(dto),
    });
}

/**
 * TODO : doit servir à créer plusieurs modifications d'un coup
 * ? : de n'importe quel type ou juste topologie ?
 */
export function createVoltageLevelsModifications(
    topologyVoltageLevelModificationDtos: TopologyVoltageLevelModificationDto[],
    studyUuid: UUID,
    asComposite: boolean,
    newCompositeName?: string,
    nodeUuid?: UUID
) {
    console.info('Creating network modifications into a new composite');
    const params = new URLSearchParams();
    if (asComposite && newCompositeName) {
        params.set('name', newCompositeName);
    }
    params.set('asComposite', asComposite.toString());
    let modificationUrl =
        getNetworkModificationUrl(studyUuid, nodeUuid) +
        '/multiple' +
        (params.toString() ? '?' + params.toString() : '');
    return backendFetchText(modificationUrl, {
        method: 'POST',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(topologyVoltageLevelModificationDtos),
    });
}

export function modifyVoltageLevelTopology(
    topologyVoltageLevelModificationDto: TopologyVoltageLevelModificationDto,
    modificationUuid: string | null | undefined,
    studyUuid: UUID,
    nodeUuid?: UUID
) {
    let modificationUrl = getNetworkModificationUrl(studyUuid, nodeUuid);
    if (modificationUuid) {
        modificationUrl += '/' + encodeURIComponent(modificationUuid);
        console.info('Updating voltage level topology modification');
    } else {
        console.info('Creating voltage level topology modification');
    }
    return backendFetchText(modificationUrl, {
        method: modificationUuid ? 'PUT' : 'POST',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(topologyVoltageLevelModificationDto),
    });
}

export function divideLine({
    studyUuid,
    nodeUuid,
    modificationUuid,
    lineToSplitId,
    percent,
    mayNewVoltageLevelInfos,
    existingVoltageLevelId,
    bbsOrBusId,
    newLine1Id,
    newLine1Name,
    newLine2Id,
    newLine2Name,
}: DivideLineInfo) {
    const body = JSON.stringify({
        type: MODIFICATION_TYPES.LINE_SPLIT_WITH_VOLTAGE_LEVEL.type,
        lineToSplitId,
        percent,
        mayNewVoltageLevelInfos,
        existingVoltageLevelId,
        bbsOrBusId,
        newLine1Id,
        newLine1Name,
        newLine2Id,
        newLine2Name,
    });

    let lineSplitUrl = getNetworkModificationUrl(studyUuid, nodeUuid);

    if (modificationUuid) {
        lineSplitUrl += '/' + encodeURIComponent(modificationUuid);
        console.info('Updating line split with voltage level');
    } else {
        console.info('Creating line split with voltage level');
    }

    return backendFetchText(lineSplitUrl, {
        method: modificationUuid ? 'PUT' : 'POST',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
        },
        body,
    });
}

export function attachLine(
    studyUuid: UUID,
    nodeUuid: UUID,
    uuid: string | undefined,
    attachLineDto: LineAttachToVoltageLevelCreationDto
) {
    let lineAttachUrl = getNetworkModificationUrl(studyUuid, nodeUuid);
    if (uuid) {
        lineAttachUrl += '/' + encodeURIComponent(uuid);
        console.info('Updating line attach to voltage level');
    } else {
        console.info('Creating line attach to voltage level');
    }

    return backendFetchText(lineAttachUrl, {
        method: uuid ? 'PUT' : 'POST',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(attachLineDto),
    });
}

export function createVoltageLevelSection({
    voltageLevelSectionInfos,
    studyUuid,
    nodeUuid,
    modificationUuid,
    isUpdate,
}: {
    voltageLevelSectionInfos: VoltageLevelSectionCreationDto;
    studyUuid: UUID;
    nodeUuid?: UUID;
    modificationUuid: string | null;
    isUpdate: boolean;
}) {
    let modificationUrl = getNetworkModificationUrl(studyUuid, nodeUuid);
    if (modificationUuid) {
        modificationUrl += '/' + encodeURIComponent(modificationUuid);
        console.info('Updating voltage level topology modification');
    } else {
        console.info('Creating voltage level topology modification');
    }
    return backendFetchText(modificationUrl, {
        method: isUpdate ? 'PUT' : 'POST',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(voltageLevelSectionInfos),
    });
}

export function loadScaling(
    studyUuid: string,
    nodeUuid: UUID,
    modificationUuid: UUID | undefined,
    variationScalingDto: VariationScalingDto
) {
    const body = JSON.stringify(variationScalingDto);

    let loadScalingUrl = getNetworkModificationUrl(studyUuid, nodeUuid);
    if (modificationUuid) {
        console.info('load scaling update', body);
        loadScalingUrl = loadScalingUrl + '/' + encodeURIComponent(modificationUuid);
    }

    return backendFetch(loadScalingUrl, {
        method: modificationUuid ? 'PUT' : 'POST',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
        },
        body,
    }).then((response) =>
        response.ok
            ? response.text()
            : response.text().then((text: string) => Promise.reject(new Error('Error load scaling: ' + text)))
    );
}

export function linesAttachToSplitLines({
    linesAttachToSplittingLinesDto,
    studyUuid,
    nodeUuid,
    modificationUuid,
    isUpdate,
}: {
    linesAttachToSplittingLinesDto: LinesAttachToSplittingLinesDto;
    studyUuid: UUID;
    nodeUuid: UUID;
    modificationUuid?: string | null;
    isUpdate: boolean;
}) {
    let lineAttachUrl = getNetworkModificationUrl(studyUuid, nodeUuid);

    if (modificationUuid) {
        lineAttachUrl += '/' + encodeURIComponent(modificationUuid);
        console.info('Updating attaching lines to splitting lines');
    } else {
        console.info('Creating attaching lines to splitting lines');
    }

    return backendFetchText(lineAttachUrl, {
        method: isUpdate ? 'PUT' : 'POST',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(linesAttachToSplittingLinesDto),
    });
}

export function deleteVoltageLevelOnLine(
    studyUuid: string,
    nodeUuid: UUID,
    modificationUuid: UUID | undefined,
    lineToAttachTo1Id: string,
    lineToAttachTo2Id: string,
    replacingLine1Id: string,
    replacingLine1Name: string | null
) {
    const body = JSON.stringify({
        type: MODIFICATION_TYPES.DELETE_VOLTAGE_LEVEL_ON_LINE.type,
        lineToAttachTo1Id,
        lineToAttachTo2Id,
        replacingLine1Id,
        replacingLine1Name,
    });

    let deleteVoltageLevelOnLineUrl = getNetworkModificationUrl(studyUuid, nodeUuid);
    if (modificationUuid) {
        console.info('Updating delete voltage level on line', body);
        deleteVoltageLevelOnLineUrl += '/' + encodeURIComponent(modificationUuid);
    } else {
        console.info('Creating delete voltage level on line', body);
    }

    return backendFetchText(deleteVoltageLevelOnLineUrl, {
        method: modificationUuid ? 'PUT' : 'POST',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
        },
        body,
    });
}

export function deleteAttachingLine(
    studyUuid: UUID,
    nodeUuid: UUID,
    modificationUuid: string | undefined,
    deleteAttachingLineDto: DeleteAttachingLineDto
) {
    const body = JSON.stringify(deleteAttachingLineDto);

    let deleteVoltageLevelOnLineUrl = getNetworkModificationUrl(studyUuid, nodeUuid);
    if (modificationUuid) {
        console.info('Updating delete attaching line', body);
        deleteVoltageLevelOnLineUrl += '/' + encodeURIComponent(modificationUuid);
    } else {
        console.info('Creating delete attaching line', body);
    }

    return backendFetchText(deleteVoltageLevelOnLineUrl, {
        method: modificationUuid ? 'PUT' : 'POST',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
        },
        body,
    });
}

export function deleteEquipment(
    studyUuid: UUID,
    nodeUuid: UUID,
    modificationUuid: UUID | undefined,
    dto: EquipmentDeletionDto
) {
    let deleteEquipmentUrl = getNetworkModificationUrl(studyUuid, nodeUuid);
    if (modificationUuid) {
        deleteEquipmentUrl += '/' + encodeURIComponent(modificationUuid);
        console.info('Updating equipment deletion');
    } else {
        console.info('Creating equipment deletion');
    }

    return backendFetchText(deleteEquipmentUrl, {
        method: modificationUuid ? 'PUT' : 'POST',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(dto),
    });
}

export function deleteEquipmentByFilter(
    studyUuid: string,
    nodeUuid: string,
    modificationUuid: string | undefined,
    dto: ByFilterDeletionDto
) {
    let deleteEquipmentUrl = getNetworkModificationUrl(studyUuid, nodeUuid);

    if (modificationUuid) {
        deleteEquipmentUrl += '/' + encodeURIComponent(modificationUuid);
        console.info('Updating by filter deletion');
    } else {
        console.info('Creating by filter deletion');
    }

    return backendFetch(deleteEquipmentUrl, {
        method: modificationUuid ? 'PUT' : 'POST',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(dto),
    });
}

export function fetchNetworkModifications(
    studyUuid: UUID | null,
    nodeUuid: string,
    onlyStashed: boolean
): Promise<NetworkModificationMetadata[]> {
    console.info('Fetching network modifications (metadata) for nodeUuid : ', nodeUuid);
    const urlSearchParams = new URLSearchParams();
    urlSearchParams.append('onlyStashed', onlyStashed.toString());
    urlSearchParams.append('onlyMetadata', 'true');
    const modificationsGetUrl = getNetworkModificationUrl(studyUuid, nodeUuid) + '?' + urlSearchParams.toString();
    console.debug(modificationsGetUrl);
    return backendFetchJson(modificationsGetUrl);
}

export function fetchNetworkModificationsToExport(studyUuid: UUID | null, nodeUuid: string) {
    console.info('Fetching network modifications to export for nodeUuid : ', nodeUuid);
    const modificationsGetUrl = getNetworkModificationUrl(studyUuid, nodeUuid) + '/export';
    console.debug(modificationsGetUrl);
    return backendFetchJson(modificationsGetUrl);
}

export function updateSwitchState(studyUuid: string, nodeUuid: UUID | undefined, switchId: string, open: boolean) {
    console.info('updating switch ' + switchId + ' ...');
    const updateSwitchUrl = getNetworkModificationUrl(studyUuid, nodeUuid);
    console.debug(updateSwitchUrl);
    return backendFetch(updateSwitchUrl, {
        method: 'POST',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/text',
        },
        body: JSON.stringify({
            type: MODIFICATION_TYPES.EQUIPMENT_ATTRIBUTE_MODIFICATION.type,
            equipmentType: EquipmentType.SWITCH,
            equipmentId: switchId,
            equipmentAttributeName: 'open',
            equipmentAttributeValue: open,
        }),
    });
}

export function updateVoltageLevelSwitchStates(
    studyUuid: UUID,
    nodeUuid: UUID | undefined,
    voltageLevelId: string,
    switches: SwitchInfos[]
) {
    return modifyVoltageLevelTopology(
        {
            type: MODIFICATION_TYPES.VOLTAGE_LEVEL_TOPOLOGY_MODIFICATION.type,
            equipmentId: voltageLevelId,
            equipmentAttributeModificationList: switches.map(({ id, open }) => ({
                type: MODIFICATION_TYPES.EQUIPMENT_ATTRIBUTE_MODIFICATION.type,
                equipmentType: EquipmentType.SWITCH,
                equipmentId: id,
                equipmentAttributeName: 'open',
                equipmentAttributeValue: open,
            })),
        },
        null,
        studyUuid,
        nodeUuid
    );
}

export function createLcc(
    studyUuid: UUID,
    nodeUuid: UUID,
    modificationUuid: UUID | undefined,
    dto: LccHvdcLineCreationDto
) {
    let createLccUrl = getNetworkModificationUrl(studyUuid, nodeUuid);
    if (modificationUuid) {
        createLccUrl += '/' + safeEncodeURIComponent(modificationUuid);
        console.info('Updating lcc hvdc line creation');
    } else {
        console.info('Creating lcc hvdc line creation');
    }
    return backendFetchText(createLccUrl, {
        method: modificationUuid ? 'PUT' : 'POST',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(dto),
    });
}

export function modifyLccHvdcLine(
    studyUuid: UUID,
    nodeUuid: UUID,
    modificationUuid: UUID | undefined,
    dto: LccModificationDto
) {
    let modifyLccUrl = getNetworkModificationUrl(studyUuid, nodeUuid);
    if (modificationUuid) {
        modifyLccUrl += '/' + safeEncodeURIComponent(modificationUuid);
        console.info('Updating lcc hvdc line modification');
    } else {
        console.info('Creating lcc hvdc line modification');
    }
    return backendFetchText(modifyLccUrl, {
        method: modificationUuid ? 'PUT' : 'POST',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(dto),
    });
}

export function createVscHvdcLine(
    studyUuid: UUID,
    nodeUuid: UUID,
    modificationUuid: UUID | undefined,
    dto: VscHdvLineCreationDto
) {
    let createVscUrl = getNetworkModificationUrl(studyUuid, nodeUuid);
    if (modificationUuid) {
        createVscUrl += '/' + encodeURIComponent(modificationUuid);
        console.info('Updating vsc hvdc line creation');
    } else {
        console.info('Creating vsc hvdc line creation');
    }
    return backendFetchText(createVscUrl, {
        method: modificationUuid ? 'PUT' : 'POST',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(dto),
    });
}

export function modifyVscHvdcLine(
    studyUuid: UUID,
    nodeUuid: UUID,
    modificationUuid: UUID | undefined,
    dto: VscHdvLineModificationDto
) {
    let updateVscUrl = getNetworkModificationUrl(studyUuid, nodeUuid);
    if (modificationUuid) {
        updateVscUrl += '/' + encodeURIComponent(modificationUuid);
        console.info('Updating vsc hvdc line modification');
    } else {
        console.info('Creating vsc hvdc line modification');
    }
    return backendFetchText(updateVscUrl, {
        method: modificationUuid ? 'PUT' : 'POST',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(dto),
    });
}

export function modifyByFormula(
    studyUuid: string,
    nodeUuid: UUID,
    modificationByFormulaDto: ModificationByFormulaDto,
    uuid?: UUID
) {
    let modificationUrl = getNetworkModificationUrl(studyUuid, nodeUuid);

    if (uuid) {
        modificationUrl += '/' + encodeURIComponent(uuid);
        console.info('Updating by formula modification');
    } else {
        console.info('Creating by formula modification');
    }

    return backendFetchText(modificationUrl, {
        method: uuid ? 'PUT' : 'POST',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(modificationByFormulaDto),
    });
}

export function modifyByAssignment(
    studyUuid: string,
    nodeUuid: UUID,
    modificationUuid: string | undefined,
    dto: ModificationByAssignmentDto
) {
    let modificationUrl = getNetworkModificationUrl(studyUuid, nodeUuid);

    if (modificationUuid) {
        modificationUrl += '/' + safeEncodeURIComponent(modificationUuid);
        console.info('Updating modification by assignment');
    } else {
        console.info('Creating modification by assignment');
    }

    return backendFetchText(modificationUrl, {
        method: modificationUuid ? 'PUT' : 'POST',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(dto),
    });
}

export function createCouplingDevice({
    couplingDeviceCreationDto,
    studyUuid,
    nodeUuid,
    modificationUuid,
    isUpdate,
}: {
    couplingDeviceCreationDto: CouplingDeviceCreationDto;
    studyUuid: UUID;
    nodeUuid: UUID;
    modificationUuid?: string | null;
    isUpdate: boolean;
}) {
    let modifyUrl = getNetworkModificationUrl(studyUuid, nodeUuid);

    if (modificationUuid) {
        modifyUrl += '/' + encodeURIComponent(modificationUuid);
        console.info('Updating coupling device');
    } else {
        console.info('Creating coupling device');
    }

    return backendFetchText(modifyUrl, {
        method: isUpdate ? 'PUT' : 'POST',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(couplingDeviceCreationDto),
    });
}

export function balancesAdjustment(
    studyUuid: UUID,
    nodeUuid: UUID,
    modificationUuid: string | undefined,
    balancesAdjustmentDto: BalancesAdjustmentDto
) {
    const body = JSON.stringify(balancesAdjustmentDto);

    let balancesAdjustmentUrl = getNetworkModificationUrl(studyUuid, nodeUuid);
    if (modificationUuid) {
        console.info('Updating balances adjustment ', body);
        balancesAdjustmentUrl = balancesAdjustmentUrl + '/' + encodeURIComponent(modificationUuid);
    } else {
        console.info('Creating balances adjustment ', body);
    }

    return backendFetchText(balancesAdjustmentUrl, {
        method: modificationUuid ? 'PUT' : 'POST',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
        },
        body,
    });
}

export function networkReduction(
    studyUuid: UUID,
    nodeUuid: UUID,
    modificationUuid: string | undefined,
    networkReductionDto: NetworkReductionDto
) {
    let networkReductionUrl = getNetworkModificationUrl(studyUuid, nodeUuid);
    if (modificationUuid) {
        networkReductionUrl += '/' + encodeURIComponent(modificationUuid);
    }

    return backendFetchText(networkReductionUrl, {
        method: modificationUuid ? 'PUT' : 'POST',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(networkReductionDto),
    });
}

export function createVoltageLevelTopology({
    CreateVoltageLevelTopologyDto,
    studyUuid,
    nodeUuid,
    modificationUuid,
    isUpdate,
}: {
    CreateVoltageLevelTopologyDto: CreateVoltageLevelTopologyDto;
    studyUuid: UUID;
    nodeUuid: UUID;
    modificationUuid?: string | null;
    isUpdate: boolean;
}) {
    let modifyUrl = getNetworkModificationUrl(studyUuid, nodeUuid);

    if (modificationUuid) {
        modifyUrl += '/' + encodeURIComponent(modificationUuid);
        console.info('Updating voltage level topology');
    } else {
        console.info('Creating voltage level topology');
    }
    return backendFetchText(modifyUrl, {
        method: isUpdate ? 'PUT' : 'POST',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(CreateVoltageLevelTopologyDto),
    });
}

export function moveVoltageLevelFeederBays({
    moveVoltageLevelFeederBaysDto,
    studyUuid,
    nodeUuid,
    modificationUuid,
    isUpdate,
}: {
    moveVoltageLevelFeederBaysDto: MoveVoltageLevelFeederBaysDto;
    studyUuid: UUID;
    nodeUuid: UUID;
    modificationUuid?: string | null;
    isUpdate: boolean;
}) {
    let modifyUrl = getNetworkModificationUrl(studyUuid, nodeUuid);

    if (modificationUuid) {
        modifyUrl += '/' + encodeURIComponent(modificationUuid);
        console.info('Updating voltage level topology');
    } else {
        console.info('Creating voltage level topology');
    }
    return backendFetchText(modifyUrl, {
        method: isUpdate ? 'PUT' : 'POST',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(moveVoltageLevelFeederBaysDto),
    });
}

export function assembleModificationsIntoComposite(
    studyUuid: UUID | null,
    nodeUuid: UUID | undefined,
    modificationUuids: UUID[]
): Promise<UUID> {
    const url = `${getStudyUrlWithNodeUuid(studyUuid, nodeUuid)}/composite-modification`;
    return backendFetchJson(url, {
        method: 'POST',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(modificationUuids),
    });
}

export enum SharedModificationsWriteAccess {
    NO_SHARED_MODIFICATION = 'NO_SHARED_MODIFICATION',
    ALL_WRITABLE = 'ALL_WRITABLE',
    SOME_WRITABLE = 'SOME_WRITABLE',
    NONE_WRITABLE = 'NONE_WRITABLE',
}

export function getSharedModificationsWriteAccess(studyUuid: UUID): Promise<SharedModificationsWriteAccess> {
    const sharedModificationsWriteAccessUrl = getStudyUrl(studyUuid) + '/network-modifications/references/write-access';
    console.debug(sharedModificationsWriteAccessUrl);
    return backendFetchJson(sharedModificationsWriteAccessUrl);
}
