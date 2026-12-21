/**
 * Copyright (c) 2026, RTE (http://www.rte-france.com)
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

import { useSelector } from 'react-redux';
import type { AppState } from '../../../redux/reducer.type';
import { SpreadsheetEquipmentType } from '../types/spreadsheet.type';

export function useSpreadsheetOptionalLoadingParameters() {
    const remoteBranchOlg = useSelector(
        (state: AppState) =>
            state.spreadsheetOptionalLoadingParameters[SpreadsheetEquipmentType.BRANCH]?.operationalLimitsGroups ??
            false
    );
    const remoteBranchBus = useSelector(
        (state: AppState) => state.spreadsheetOptionalLoadingParameters[SpreadsheetEquipmentType.BRANCH]?.bus ?? false
    );
    const remoteLineOlg = useSelector(
        (state: AppState) =>
            state.spreadsheetOptionalLoadingParameters[SpreadsheetEquipmentType.LINE]?.operationalLimitsGroups ?? false
    );
    const remoteLineBus = useSelector(
        (state: AppState) => state.spreadsheetOptionalLoadingParameters[SpreadsheetEquipmentType.LINE]?.bus ?? false
    );
    const remoteTwtOlg = useSelector(
        (state: AppState) =>
            state.spreadsheetOptionalLoadingParameters[SpreadsheetEquipmentType.TWO_WINDINGS_TRANSFORMER]
                ?.operationalLimitsGroups ?? false
    );
    const remoteTwtBus = useSelector(
        (state: AppState) =>
            state.spreadsheetOptionalLoadingParameters[SpreadsheetEquipmentType.TWO_WINDINGS_TRANSFORMER]?.bus ?? false
    );
    const remoteGeneratorRegTerm = useSelector(
        (state: AppState) =>
            state.spreadsheetOptionalLoadingParameters[SpreadsheetEquipmentType.GENERATOR]?.regulatingTerminal ?? false
    );
    const remoteGeneratorBus = useSelector(
        (state: AppState) =>
            state.spreadsheetOptionalLoadingParameters[SpreadsheetEquipmentType.GENERATOR]?.bus ?? false
    );
    const remoteBatteryRegTerm = useSelector(
        (state: AppState) =>
            state.spreadsheetOptionalLoadingParameters[SpreadsheetEquipmentType.BATTERY]?.regulatingTerminal ?? false
    );
    const remoteBatteryBus = useSelector(
        (state: AppState) => state.spreadsheetOptionalLoadingParameters[SpreadsheetEquipmentType.BATTERY]?.bus ?? false
    );
    const remoteLoadBus = useSelector(
        (state: AppState) => state.spreadsheetOptionalLoadingParameters[SpreadsheetEquipmentType.LOAD]?.bus ?? false
    );
    const remoteShuntBus = useSelector(
        (state: AppState) =>
            state.spreadsheetOptionalLoadingParameters[SpreadsheetEquipmentType.SHUNT_COMPENSATOR]?.bus ?? false
    );
    const remoteSvcBus = useSelector(
        (state: AppState) =>
            state.spreadsheetOptionalLoadingParameters[SpreadsheetEquipmentType.STATIC_VAR_COMPENSATOR]?.bus ?? false
    );
    const remoteBusbarSectionBus = useSelector(
        (state: AppState) =>
            state.spreadsheetOptionalLoadingParameters[SpreadsheetEquipmentType.BUSBAR_SECTION]?.bus ?? false
    );
    const remoteBusNetworkComponents = useSelector(
        (state: AppState) =>
            state.spreadsheetOptionalLoadingParameters[SpreadsheetEquipmentType.BUS]?.networkComponents ?? false
    );

    return {
        remoteBranchOlg,
        remoteBranchBus,
        remoteLineOlg,
        remoteLineBus,
        remoteTwtOlg,
        remoteTwtBus,
        remoteGeneratorRegTerm,
        remoteGeneratorBus,
        remoteBatteryRegTerm,
        remoteBatteryBus,
        remoteLoadBus,
        remoteShuntBus,
        remoteSvcBus,
        remoteBusbarSectionBus,
        remoteBusNetworkComponents,
    };
}
