/**
 * Copyright (c) 2024, RTE (http://www.rte-france.com)
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import {
    CONTINGENCY_LIST_EQUIPMENTS,
    ElementType,
    EquipmentType,
    FILTER_EQUIPMENTS,
    SelectInput,
    UniqueNameInput,
    PARAM_DEVELOPER_MODE,
} from '@gridsuite/commons-ui';
import { Stack } from '@mui/material';
import { DESTINATION_FOLDER, EQUIPMENT_TYPE_FIELD, NAME } from 'components/utils/field-constants';
import { FC, useMemo } from 'react';
import { SELECTION_TYPES } from '../selection-types';
import { SelectionCreationPanelDirectorySelector } from './contingency-filter-creation-directory-selector';
import { SelectionCreationPanelFormSchema } from '../selection-creation-schema';
import { useWatch } from 'react-hook-form';
import { useParameterState } from 'components/dialogs/parameters/use-parameters-state';

interface ContingencyFilterCreationListProps {
    pendingState: boolean;
    selectionType: SELECTION_TYPES.CONTIGENCY_LIST | SELECTION_TYPES.FILTER;
    compact?: boolean;
}

const selectionTypeToElementType = (selectionType: SELECTION_TYPES.CONTIGENCY_LIST | SELECTION_TYPES.FILTER) => {
    if (selectionType === SELECTION_TYPES.CONTIGENCY_LIST) {
        return ElementType.CONTINGENCY_LIST;
    }

    return ElementType.FILTER;
};

export const ContingencyFilterCreationFields: FC<ContingencyFilterCreationListProps> = (props) => {
    const { selectionType, pendingState, compact = false } = props;
    const destinationFolderWatcher = useWatch<SelectionCreationPanelFormSchema, typeof DESTINATION_FOLDER>({
        name: `${DESTINATION_FOLDER}`,
    });

    const [isDeveloperMode] = useParameterState(PARAM_DEVELOPER_MODE);

    const CONTINGENCY_EQUIPMENTS_WITHOUT_SWITCH = Object.fromEntries(
        Object.entries(CONTINGENCY_LIST_EQUIPMENTS).filter(([key]) => key !== EquipmentType.SWITCH)
    );

    const EQUIPMENTS_EXCLUDED_IN_NON_DEV_MODE = [EquipmentType.BOUNDARY_LINE, EquipmentType.THREE_WINDINGS_TRANSFORMER];

    const CONTINGENCY_EQUIPMENTS_FOR_NON_DEV_MODE = Object.fromEntries(
        Object.entries(CONTINGENCY_EQUIPMENTS_WITHOUT_SWITCH).filter(
            ([key]) => !EQUIPMENTS_EXCLUDED_IN_NON_DEV_MODE.includes(key as EquipmentType)
        )
    );

    const FILTER_EQUIPMENTS_WITHOUT_SWITCH = Object.fromEntries(
        Object.entries(FILTER_EQUIPMENTS).filter(([key]) => key !== EquipmentType.SWITCH)
    );

    const filteredContingencyEquipments = isDeveloperMode
        ? CONTINGENCY_EQUIPMENTS_WITHOUT_SWITCH
        : CONTINGENCY_EQUIPMENTS_FOR_NON_DEV_MODE;
    const equipmentTypesOptions = useMemo(() => {
        return Object.values(
            selectionType === SELECTION_TYPES.FILTER ? FILTER_EQUIPMENTS_WITHOUT_SWITCH : filteredContingencyEquipments
        ).map((equipment: { id: string; label: string }) => {
            return {
                id: equipment.id,
                label: equipment.label,
            };
        });
    }, [filteredContingencyEquipments, selectionType, FILTER_EQUIPMENTS_WITHOUT_SWITCH]);

    return (
        <Stack spacing={compact ? 1 : 2}>
            <SelectInput
                name={EQUIPMENT_TYPE_FIELD}
                options={equipmentTypesOptions}
                label={'EquipmentType'}
                fullWidth
                size={compact ? 'small' : 'medium'}
                disableClearable={true}
                disabled={pendingState}
            />

            <UniqueNameInput
                name={NAME}
                label={'Name'}
                elementType={selectionTypeToElementType(selectionType)}
                activeDirectory={destinationFolderWatcher?.folderId}
                autoFocus
                formProps={{
                    variant: 'standard',
                    size: compact ? 'small' : 'medium',
                    disabled: pendingState,
                }}
            />
            <SelectionCreationPanelDirectorySelector pendingState={pendingState} compact={compact} />
        </Stack>
    );
};
