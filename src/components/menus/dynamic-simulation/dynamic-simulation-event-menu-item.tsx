/**
 * Copyright (c) 2023, RTE (http://www.rte-france.com)
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import { contextMenuStyles } from 'components/menus/menu-utils';
import { getEventType } from '../../dialogs/dynamicsimulation/event/model/event.model';
import { EQUIPMENT_TYPE_LABEL_KEYS } from '../../graph/util/model-constants';
import ListItemIcon from '@mui/material/ListItemIcon';
import OfflineBoltOutlinedIcon from '@mui/icons-material/OfflineBoltOutlined';
import ListItemText from '@mui/material/ListItemText';
import Typography from '@mui/material/Typography';
import { useIntl } from 'react-intl';
import { EquipmentType, CustomMenuItem } from '@gridsuite/commons-ui';

interface DynamicSimulationEventMenuItemProps {
    equipmentId: string;
    equipmentType: EquipmentType;
    onOpenDynamicSimulationEventDialog: (
        equipmentId: string,
        equipmentType: EquipmentType,
        dialogTitle: string
    ) => void;
    disabled: boolean;
}

const DynamicSimulationEventMenuItem = (props: DynamicSimulationEventMenuItemProps) => {
    const intl = useIntl();
    const { equipmentId, equipmentType, onOpenDynamicSimulationEventDialog, disabled } = props;
    return (
        <CustomMenuItem
            sx={contextMenuStyles.menuItem}
            onClick={() =>
                onOpenDynamicSimulationEventDialog(
                    equipmentId,
                    equipmentType,
                    `${getEventType(equipmentType)}${EQUIPMENT_TYPE_LABEL_KEYS[equipmentType]}`
                )
            }
            disabled={disabled}
        >
            <ListItemIcon>
                <OfflineBoltOutlinedIcon />
            </ListItemIcon>
            <ListItemText
                primary={
                    <Typography noWrap>
                        {intl.formatMessage({
                            id: `${getEventType(equipmentType)}${EQUIPMENT_TYPE_LABEL_KEYS[equipmentType]}`,
                        })}
                        {' ('}
                        {intl.formatMessage({
                            id: 'DynamicSimulation',
                        })}
                        {')'}
                    </Typography>
                }
            />
        </CustomMenuItem>
    );
};

export default DynamicSimulationEventMenuItem;
