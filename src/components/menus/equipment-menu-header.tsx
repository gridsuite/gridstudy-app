/**
 * Copyright (c) 2026, RTE (http://www.rte-france.com)
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

import { Divider, ListItemIcon, ListSubheader, Typography } from '@mui/material';
import { EQUIPMENT_TYPE_ICONS, EquipmentType, type MuiStyles } from '@gridsuite/commons-ui';

const styles = {
    header: {
        display: 'flex',
        alignItems: 'center',
        paddingX: '12px',
        backgroundColor: 'transparent',
        lineHeight: 'inherit',
        py: 1,
        mt: -1,
    },
} as const satisfies MuiStyles;

export const EquipmentMenuHeader = ({
    equipmentId,
    equipmentType,
}: {
    equipmentId: string;
    equipmentType: EquipmentType;
}) => {
    const Icon = EQUIPMENT_TYPE_ICONS[equipmentType];
    return (
        <>
            <ListSubheader sx={styles.header}>
                {Icon && (
                    <ListItemIcon>
                        <Icon />
                    </ListItemIcon>
                )}
                <Typography variant="inherit" noWrap>
                    {equipmentId}
                </Typography>
            </ListSubheader>
            <Divider />
        </>
    );
};
