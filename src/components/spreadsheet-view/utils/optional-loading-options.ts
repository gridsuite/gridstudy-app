/*
 * Copyright © 2026, RTE (http://www.rte-france.com)
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

import { SpreadsheetEquipmentType, type SpreadsheetOptionalLoadingParameters } from '../types/spreadsheet.type';

export type OptionalLoadingEquipmentType = keyof SpreadsheetOptionalLoadingParameters;

type OptionKey = {
    [T in OptionalLoadingEquipmentType]: keyof SpreadsheetOptionalLoadingParameters[T];
}[OptionalLoadingEquipmentType];

export type OptionValues = Partial<Record<OptionKey, boolean>>;

type PartialLoadingOption = {
    key: OptionKey;
    labelId: string;
    // equipment fields only loaded when this option is enabled
    fields: string[];
};

const OLG_OPTION: PartialLoadingOption = {
    key: 'operationalLimitsGroups',
    labelId: 'spreadsheet/tabs/lazy_loading/labels/operationalLimitsGroups',
    fields: [
        'operationalLimitsGroup1',
        'operationalLimitsGroup1Names',
        'operationalLimitsGroup2',
        'operationalLimitsGroup2Names',
    ],
};

const BUS_OPTION_BASE: Omit<PartialLoadingOption, 'fields'> = {
    key: 'bus',
    labelId: 'spreadsheet/tabs/lazy_loading/labels/bus',
};
const INJECTION_BUS_OPTION: PartialLoadingOption = { ...BUS_OPTION_BASE, fields: ['bus'] };
const BRANCH_BUS_OPTION: PartialLoadingOption = { ...BUS_OPTION_BASE, fields: ['bus1', 'bus2'] };
const REGULATING_TERMINAL_OPTION: PartialLoadingOption = {
    key: 'regulatingTerminal',
    labelId: 'spreadsheet/tabs/lazy_loading/labels/regulatingTerminal',
    fields: [
        'regulationType',
        'regulatingTerminalVlName',
        'regulatingTerminalConnectableId',
        'regulatingTerminalConnectableType',
        'regulatingTerminalVlId',
    ],
};
const NETWORK_COMPONENTS_OPTION: PartialLoadingOption = {
    key: 'networkComponents',
    labelId: 'spreadsheet/tabs/lazy_loading/labels/networkComponentsInformation',
    fields: ['synchronousComponentNum', 'connectedComponentNum'],
};

export const OPTIONAL_LOADING_OPTIONS: Record<OptionalLoadingEquipmentType, PartialLoadingOption[]> = {
    [SpreadsheetEquipmentType.BRANCH]: [OLG_OPTION, BRANCH_BUS_OPTION],
    [SpreadsheetEquipmentType.LINE]: [OLG_OPTION, BRANCH_BUS_OPTION],
    [SpreadsheetEquipmentType.TWO_WINDINGS_TRANSFORMER]: [OLG_OPTION, BRANCH_BUS_OPTION],
    [SpreadsheetEquipmentType.GENERATOR]: [REGULATING_TERMINAL_OPTION, INJECTION_BUS_OPTION],
    [SpreadsheetEquipmentType.BATTERY]: [REGULATING_TERMINAL_OPTION, INJECTION_BUS_OPTION],
    [SpreadsheetEquipmentType.LOAD]: [INJECTION_BUS_OPTION],
    [SpreadsheetEquipmentType.SHUNT_COMPENSATOR]: [INJECTION_BUS_OPTION],
    [SpreadsheetEquipmentType.STATIC_VAR_COMPENSATOR]: [INJECTION_BUS_OPTION],
    [SpreadsheetEquipmentType.BUSBAR_SECTION]: [INJECTION_BUS_OPTION],
    [SpreadsheetEquipmentType.BUS]: [NETWORK_COMPONENTS_OPTION],
};

export function isOptionalLoadingEquipmentType(type: SpreadsheetEquipmentType): type is OptionalLoadingEquipmentType {
    return type in OPTIONAL_LOADING_OPTIONS;
}

// Fields not loaded for this equipment type, mapped to the label of the option loading them
export function getMissingOptionalFields(
    equipmentType: OptionalLoadingEquipmentType,
    values: OptionValues | undefined
): Map<string, string> {
    return new Map(
        OPTIONAL_LOADING_OPTIONS[equipmentType]
            .filter(({ key }) => !values?.[key])
            .flatMap(({ fields, labelId }) => fields.map((field) => [field, labelId] as const))
    );
}
