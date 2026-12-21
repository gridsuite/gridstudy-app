/**
 * Copyright (c) 2023, RTE (http://www.rte-france.com)
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

import { ListItemIcon, ListItemText, Menu, Typography } from '@mui/material';
import BoltIcon from '@mui/icons-material/Bolt';
import { FormattedMessage } from 'react-intl';
import { FunctionComponent, MouseEvent as ReactMouseEvent, useCallback, useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { AppState } from 'redux/reducer.type';
import { useCanModifyEquipment } from './use-can-modify-equipment';
import { EQUIPMENT_INFOS_TYPES } from '../utils/equipment-types';
import { getEventType } from '../dialogs/dynamicsimulation/event/model/event.model';
import DynamicSimulationEventMenuItem from './dynamic-simulation/dynamic-simulation-event-menu-item';
import { useOptionalServiceStatus } from '../../hooks/use-optional-service-status';
import { OptionalServicesNames, OptionalServicesStatus } from '../utils/optional-services';
import OfflineBoltOutlinedIcon from '@mui/icons-material/OfflineBoltOutlined';
import { tripEquipment } from '../../services/study/network-modifications';
import {
    ComputingType,
    CustomMenuItem,
    EquipmentType,
    type MuiStyles,
    PARAM_DEVELOPER_MODE,
    RunningStatus,
    snackWithFallback,
    useSnackMessage,
} from '@gridsuite/commons-ui';
import { fetchNetworkElementInfos } from '../../services/study/network';
import { useParameterState } from 'components/dialogs/parameters/use-parameters-state';
import { EquipmentMenuHeader } from './equipment-menu-header';
import { useNameOrId } from '../utils/equipmentInfosHandler';

interface BusMenuProps {
    busId: string;
    handleRunShortcircuitAnalysis: (busId: string, debug: boolean) => void;
    onOpenDynamicSimulationEventDialog: (
        equipmentId: string,
        equipmentType: EquipmentType,
        dialogTitle: string
    ) => void;
    position: [number, number];
    onClose: () => void;
    setModificationInProgress: (progress: boolean) => void;
}

const styles = {
    menu: {
        minWidth: '300px',
        maxHeight: '800px',
        overflowY: 'visible',
    },
    menuItem: {
        // NestedMenu item manages only label prop of string type
        // It fix paddings itself then we must force this padding
        // to justify menu items texts
        paddingLeft: '12px',
    },
} as const satisfies MuiStyles;

type EquipmentInfo = {
    id: string;
    name: string;
    operatingStatus: string;
};

export const BusMenu: FunctionComponent<BusMenuProps> = ({
    busId,
    handleRunShortcircuitAnalysis,
    onOpenDynamicSimulationEventDialog,
    position,
    onClose,
    setModificationInProgress,
}) => {
    const [isDeveloperMode] = useParameterState(PARAM_DEVELOPER_MODE);
    const { snackError } = useSnackMessage();
    const [equipmentInfos, setEquipmentInfos] = useState<EquipmentInfo>();

    // to check is node editable
    const currentNode = useSelector((state: AppState) => state.currentTreeNode);
    const currentRootNetworkUuid = useSelector((state: AppState) => state.currentRootNetworkUuid);
    const studyUuid = useSelector((state: AppState) => state.studyUuid);
    const canModifyEquipment = useCanModifyEquipment();
    const { getNameOrId } = useNameOrId();
    useEffect(() => {
        fetchNetworkElementInfos(
            studyUuid,
            currentNode?.id,
            currentRootNetworkUuid,
            EquipmentType.BUSBAR_SECTION,
            EQUIPMENT_INFOS_TYPES.OPERATING_STATUS.type,
            busId,
            false
        ).then((value: EquipmentInfo | null) => {
            if (value) {
                setEquipmentInfos(value);
            }
        });
    }, [studyUuid, currentRootNetworkUuid, currentNode?.id, busId]);

    const computationStarting = useSelector((state: AppState) => state.computationStarting);

    const shortCircuitAvailability = useOptionalServiceStatus(OptionalServicesNames.ShortCircuit);
    const dynamicSimulationAvailability = useOptionalServiceStatus(OptionalServicesNames.DynamicSimulation);

    const oneBusShortcircuitAnalysisState = useSelector(
        (state: AppState) => state.computingStatus[ComputingType.SHORT_CIRCUIT_ONE_BUS]
    );

    const handleClickRunShortcircuitAnalysis = useCallback(
        (event: ReactMouseEvent<HTMLLIElement>) => {
            onClose();
            handleRunShortcircuitAnalysis(busId, event.ctrlKey);
        },
        [busId, onClose, handleRunShortcircuitAnalysis]
    );

    const handleOpenDynamicSimulationEventDialog = useCallback(
        (equipmentId: string, equipmentType: EquipmentType, dialogTitle: string) => {
            onClose();
            onOpenDynamicSimulationEventDialog(equipmentId, equipmentType, dialogTitle);
        },
        [onClose, onOpenDynamicSimulationEventDialog]
    );

    const handleClickTrip = useCallback(() => {
        onClose();
        if (setModificationInProgress !== undefined) {
            setModificationInProgress(true);
        }
        const equipmentInfos = { id: busId };
        tripEquipment(studyUuid, currentNode?.id, equipmentInfos).catch((error) => {
            snackWithFallback(snackError, error, { headerId: 'UnableToTripBusbarSection' });
            if (setModificationInProgress !== undefined) {
                setModificationInProgress(false);
            }
        });
    }, [busId, currentNode?.id, studyUuid, onClose, setModificationInProgress, snackError]);

    return (
        <Menu
            sx={styles.menu}
            open={true}
            anchorReference="anchorPosition"
            anchorPosition={{
                top: position[1],
                left: position[0],
            }}
            onClose={onClose}
        >
            <EquipmentMenuHeader
                label={getNameOrId(equipmentInfos ?? { id: busId })}
                equipmentType={EquipmentType.BUSBAR_SECTION}
            />
            {shortCircuitAvailability === OptionalServicesStatus.Up && (
                <CustomMenuItem
                    sx={styles.menuItem}
                    onClick={handleClickRunShortcircuitAnalysis}
                    selected={false}
                    disabled={
                        computationStarting ||
                        oneBusShortcircuitAnalysisState === RunningStatus.RUNNING ||
                        oneBusShortcircuitAnalysisState === RunningStatus.PRELOADING ||
                        !canModifyEquipment
                    }
                >
                    <ListItemIcon>
                        <BoltIcon />
                    </ListItemIcon>

                    <ListItemText
                        primary={
                            <Typography noWrap>
                                <FormattedMessage id="ShortCircuitAnalysis" />
                            </Typography>
                        }
                    />
                </CustomMenuItem>
            )}
            {dynamicSimulationAvailability === OptionalServicesStatus.Up &&
                isDeveloperMode &&
                getEventType(EquipmentType.BUS) && (
                    <DynamicSimulationEventMenuItem
                        equipmentId={busId}
                        equipmentType={EquipmentType.BUS}
                        onOpenDynamicSimulationEventDialog={handleOpenDynamicSimulationEventDialog}
                        disabled={!canModifyEquipment}
                    />
                )}
            <CustomMenuItem
                sx={styles.menuItem}
                onClick={handleClickTrip}
                selected={false}
                disabled={!canModifyEquipment || equipmentInfos?.operatingStatus === 'FORCED_OUTAGE'}
            >
                <ListItemIcon>
                    <OfflineBoltOutlinedIcon />
                </ListItemIcon>

                <ListItemText
                    primary={
                        <Typography noWrap>
                            <FormattedMessage id="TripBusbarSection" />
                        </Typography>
                    }
                />
            </CustomMenuItem>
        </Menu>
    );
};
