/**
 * Copyright (c) 2026, RTE (http://www.rte-france.com)
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

import { Box, Divider, Typography, type Theme } from '@mui/material';
import { EQUIPMENT_TYPE_ICONS, EquipmentType, type MuiStyles } from '@gridsuite/commons-ui';

const styles = {
    header: {
        display: 'flex',
        alignItems: 'center',
        gap: 1,
        paddingX: '12px',
        paddingY: 0.5,
        color: 'text.secondary',
    },
} as const satisfies MuiStyles;

const equipmentIconStyles = (theme: Theme) => ({
    '& [fill="black"], & [fill="#1F1F1F"]': { fill: 'currentColor' },
    '& [stroke="black"], & [stroke="#1F1F1F"]': { stroke: 'currentColor' },
    '& [fill="white"]': { fill: theme.palette.background.paper },
    '& [stroke="white"]': { stroke: theme.palette.background.paper },
});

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
            <Box sx={styles.header}>
                {Icon && <Icon fontSize="small" sx={equipmentIconStyles} />}
                <Typography variant="subtitle2" noWrap>
                    {equipmentId}
                </Typography>
            </Box>
            <Divider />
        </>
    );
};
