/*
 * Copyright © 2025, RTE (http://www.rte-france.com)
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

import { useCallback, useEffect, useState } from 'react';
import { FormattedMessage } from 'react-intl';
import { Badge, Button, Menu, Tooltip } from '@mui/material';
import { Dataset as DatasetIcon } from '@mui/icons-material';
import { type TooltipIconButtonProps } from '../../../common/tooltip-icon-button';
import { shallowEqual, useSelector, useStore } from 'react-redux';
import { snackWithFallback, useDebounce, useSnackMessage } from '@gridsuite/commons-ui';
import type { AppState } from '../../../../redux/reducer.type';
import PartialLoadingMenuItem from './PartialLoadingMenuItem';
import { updateSpreadsheetParameters } from '../../../../services/study/spreadsheet';
import { spreadsheetStyles } from '../../spreadsheet.style';
import {
    type OptionalLoadingEquipmentType,
    type OptionValues,
    OPTIONAL_LOADING_OPTIONS,
} from '../../utils/optional-loading-options';

export type PartialLoadingMenuButtonProps = {
    equipmentType: OptionalLoadingEquipmentType;
};

export default function PartialLoadingMenuButton({ equipmentType }: Readonly<PartialLoadingMenuButtonProps>) {
    const studyUuid = useSelector((state: AppState) => state.studyUuid);
    const store = useStore<AppState>();
    const { snackError } = useSnackMessage();
    const [anchorEl, setAnchorEl] = useState<HTMLElement | undefined>(undefined);

    // only this type's options, so that saves on other types don't reset the local values
    const remoteValues: OptionValues = useSelector(
        (state: AppState) => state.spreadsheetOptionalLoadingParameters[equipmentType],
        shallowEqual
    );
    const [localValues, setLocalValues] = useState<OptionValues>(remoteValues);
    useEffect(() => {
        setLocalValues(remoteValues);
    }, [remoteValues]);

    const handleClick = useCallback<NonNullable<TooltipIconButtonProps['onClick']>>((event) => {
        setAnchorEl(event.currentTarget);
    }, []);

    const handleClose = useCallback(() => {
        setAnchorEl(undefined);
    }, []);

    const saveParameters = useCallback(
        (values: OptionValues) => {
            if (studyUuid) {
                updateSpreadsheetParameters(studyUuid, { [equipmentType]: values }).catch((error) => {
                    snackWithFallback(snackError, error, { headerId: 'paramsChangingError' });
                    // back to the saved values, read from the store as they may have changed since the edit
                    setLocalValues(store.getState().spreadsheetOptionalLoadingParameters[equipmentType]);
                });
            }
        },
        [studyUuid, equipmentType, snackError, store]
    );
    const debouncedSaveParameters = useDebounce(saveParameters, 500);

    const handleOptionChange = (key: keyof OptionValues, value: boolean) => {
        const newValues = { ...localValues, [key]: value };
        setLocalValues(newValues);
        debouncedSaveParameters(newValues);
    };

    const open = anchorEl !== undefined;

    const isOptionalData = Object.values(remoteValues).some(Boolean);

    return (
        <>
            <Badge variant="dot" color="secondary" invisible={!isOptionalData} sx={{ mx: 'auto' }}>
                <Tooltip title={<FormattedMessage id="spreadsheet/tabs/lazy_loading/toolbar_button_tooltip" />}>
                    <Button sx={spreadsheetStyles.toolbarButton} size={'small'} onClick={handleClick}>
                        <DatasetIcon />
                    </Button>
                </Tooltip>
            </Badge>
            <Menu
                id="lazy-loading-menu"
                open={open}
                onClose={handleClose}
                anchorEl={anchorEl}
                variant="menu"
                slotProps={{
                    list: {
                        'aria-labelledby': 'lazy-loading-button',
                        sx: { py: 0 },
                    },
                }}
            >
                {OPTIONAL_LOADING_OPTIONS[equipmentType].map(({ key, labelId }) => (
                    <PartialLoadingMenuItem
                        key={key}
                        value={!!localValues[key]}
                        labelId={labelId}
                        onChange={(value) => handleOptionChange(key, value)}
                    />
                ))}
            </Menu>
        </>
    );
}
