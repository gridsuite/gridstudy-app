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
const BUS_LABEL_ID = 'spreadsheet/tabs/lazy_loading/labels/bus';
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

export const OPTIONAL_LOADING_OPTIONS: Record<OptionalLoadingEquipmentType, PartialLoadingOption[]> = {
    [SpreadsheetEquipmentType.BRANCH]: [OLG_OPTION],
    [SpreadsheetEquipmentType.LINE]: [OLG_OPTION, { key: 'bus', labelId: BUS_LABEL_ID, fields: ['bus1', 'bus2'] }],
    [SpreadsheetEquipmentType.TWO_WINDINGS_TRANSFORMER]: [OLG_OPTION],
    [SpreadsheetEquipmentType.GENERATOR]: [
        REGULATING_TERMINAL_OPTION,
        { key: 'bus', labelId: BUS_LABEL_ID, fields: ['bus'] },
    ],
    [SpreadsheetEquipmentType.BATTERY]: [REGULATING_TERMINAL_OPTION],
    [SpreadsheetEquipmentType.BUS]: [
        {
            key: 'networkComponents',
            labelId: 'spreadsheet/tabs/lazy_loading/labels/networkComponentsInformation',
            fields: ['synchronousComponentNum', 'connectedComponentNum'],
        },
    ],
};

export function isOptionalLoadingEquipmentType(type: SpreadsheetEquipmentType): type is OptionalLoadingEquipmentType {
    return type in OPTIONAL_LOADING_OPTIONS;
}

// Fields not loaded for this equipment type, mapped to the label of the option loading them
export function getMissingOptionalFields(
    equipmentType: SpreadsheetEquipmentType,
    values: OptionValues | undefined
): Map<string, string> {
    if (!isOptionalLoadingEquipmentType(equipmentType)) {
        return new Map();
    }
    return new Map(
        OPTIONAL_LOADING_OPTIONS[equipmentType]
            .filter(({ key }) => !values?.[key])
            .flatMap(({ fields, labelId }) => fields.map((field) => [field, labelId] as const))
    );
}
