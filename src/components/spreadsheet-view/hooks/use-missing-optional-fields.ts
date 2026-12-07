/*
 * Copyright © 2026, RTE (http://www.rte-france.com)
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

import { useMemo } from 'react';
import { shallowEqual, useSelector } from 'react-redux';
import type { AppState } from '../../../redux/reducer.type';
import type { SpreadsheetEquipmentType } from '../types/spreadsheet.type';
import { getMissingOptionalFields, isOptionalLoadingEquipmentType } from '../utils/optional-loading-options';

export function useMissingOptionalFields(equipmentType: SpreadsheetEquipmentType) {
    const optionalType = isOptionalLoadingEquipmentType(equipmentType) ? equipmentType : undefined;
    // only this type's options, so that changes on other types don't rebuild the columns
    const values = useSelector(
        (state: AppState) => (optionalType ? state.spreadsheetOptionalLoadingParameters[optionalType] : undefined),
        shallowEqual
    );
    return useMemo(
        () => (optionalType ? getMissingOptionalFields(optionalType, values) : new Map<string, string>()),
        [optionalType, values]
    );
}
