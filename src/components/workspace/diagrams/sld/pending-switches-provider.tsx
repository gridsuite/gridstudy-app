/**
 * Copyright (c) 2026, RTE (http://www.rte-france.com)
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

import { type PropsWithChildren, useCallback, useLayoutEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { Box, Checkbox, FormControlLabel } from '@mui/material';
import { FormattedMessage, useIntl } from 'react-intl';
import type { UUID } from 'node:crypto';
import {
    EquipmentType,
    MODIFICATION_TYPES,
    type MuiStyles,
    snackWithFallback,
    TopologyVoltageLevelModificationDto,
    useSnackMessage,
} from '@gridsuite/commons-ui';
import type { AppState } from '../../../../redux/reducer.type';
import { createVoltageLevelsModifications } from '../../../../services/study/network-modifications';
import { fetchSwitchesOfVoltageLevel } from '../../../../services/study/network';
import { useIsEditBlocked } from '../../../node-activity/hooks/use-node-activity';
import { PanelFocusMode } from '../../core/panel-focus-mode';
import {
    type DiagramNodes,
    groupByVoltageLevel,
    noPendingSwitches,
    type PendingSwitch,
    PendingSwitchesContext,
} from './use-pending-switches';
import { SwitchInfos } from '../../../../services/study/network-map.type';

const styles = {
    container: { display: 'flex', flexDirection: 'column', height: '100%' },
    content: { flex: 1, minHeight: 0 },
} as const satisfies MuiStyles;

type PendingSwitchesProviderProps = PropsWithChildren<{
    panelId: UUID;
    studyUuid: UUID;
}>;

/**
 * Keeps the switches changed on the diagrams of a panel until their validation, the panel being in focus mode.
 * Validating them creates one voltage level topology modification per voltage level,
 * containing only the changed switches, or all the switches of the voltage level with the full topology option.
 */
export const PendingSwitchesProvider = ({ panelId, studyUuid, children }: PendingSwitchesProviderProps) => {
    const { snackError } = useSnackMessage();
    const currentNodeId = useSelector((state: AppState) => state.currentTreeNode?.id);
    const currentRootNetworkUuid = useSelector((state: AppState) => state.currentRootNetworkUuid);
    const computationStarting = useSelector((state: AppState) => state.computationStarting);
    const isEditBlocked = useIsEditBlocked(currentNodeId);
    const [pendingSwitches, setPendingSwitches] = useState(noPendingSwitches);
    const [isValidating, setIsValidating] = useState(false);
    const [withFullTopology, setWithFullTopology] = useState(false);
    const [asComposite, setAsComposite] = useState(false);
    // The nodes drawn by each diagram of the panel
    const [drawnNodes, setDrawnNodes] = useState<DiagramNodes[]>([]);
    const intl = useIntl();

    const togglePendingSwitch = useCallback((pendingSwitch: PendingSwitch) => {
        // The viewer computes the new state from the svg, so clicking a pending switch again cancels it
        setPendingSwitches((prev) => {
            const next = new Map(prev);
            if (prev.get(pendingSwitch.id)?.open === pendingSwitch.open) {
                next.delete(pendingSwitch.id);
            } else {
                next.set(pendingSwitch.id, pendingSwitch);
            }
            return next;
        });
    }, []);

    const discardVoltageLevelSwitches = useCallback((voltageLevelId: string) => {
        setPendingSwitches(
            (prev) => new Map([...prev].filter(([, pendingSwitch]) => pendingSwitch.voltageLevelId !== voltageLevelId))
        );
    }, []);

    const addDrawnNodes = useCallback((nodes: DiagramNodes) => setDrawnNodes((prev) => [...prev, nodes]), []);

    const removeDrawnNodes = useCallback(
        (nodes: DiagramNodes) => setDrawnNodes((prev) => prev.filter((diagramNodes) => diagramNodes !== nodes)),
        []
    );

    // With the full topology, the untouched switches of the voltage level are sent with their current state
    const getSwitchStates = async (voltageLevelId: string, switches: PendingSwitch[]) => {
        if (!withFullTopology || !currentNodeId || !currentRootNetworkUuid) {
            return switches;
        }
        const voltageLevelSwitches = await fetchSwitchesOfVoltageLevel(
            studyUuid,
            currentNodeId,
            currentRootNetworkUuid,
            voltageLevelId
        );
        return voltageLevelSwitches.map(
            (voltageLevelSwitch) => pendingSwitches.get(voltageLevelSwitch.id) ?? voltageLevelSwitch
        );
    };

    const validatePendingSwitches = async () => {
        setIsValidating(true);
        // converts the switch data to network modification dtos
        try {
            const topologyVoltageLevelModificationDtos: TopologyVoltageLevelModificationDto[] = [];
            for (const [voltageLevelId, switches] of groupByVoltageLevel(pendingSwitches)) {
                try {
                    const switchStates: SwitchInfos[] = await getSwitchStates(voltageLevelId, switches);
                    topologyVoltageLevelModificationDtos.push({
                        type: MODIFICATION_TYPES.VOLTAGE_LEVEL_TOPOLOGY_MODIFICATION.type,
                        equipmentId: voltageLevelId,
                        equipmentAttributeModificationList: switchStates.map(({ id, open }) => ({
                            type: MODIFICATION_TYPES.EQUIPMENT_ATTRIBUTE_MODIFICATION.type,
                            equipmentType: EquipmentType.SWITCH,
                            equipmentId: id,
                            equipmentAttributeName: 'open',
                            equipmentAttributeValue: open,
                        })),
                    });
                } catch (error) {
                    snackWithFallback(snackError, error, {
                        headerId: 'updateSwitchStateError',
                        headerValues: { diagramTitle: voltageLevelId },
                    });
                    break;
                }
            }
            await createVoltageLevelsModifications(
                topologyVoltageLevelModificationDtos,
                studyUuid,
                asComposite,
                intl.formatMessage({ id: 'defaultTopologicCompositeName' }),
                currentNodeId
            );

            // TODO : À QUOI ÇA SERT ? LAISSER ICI ?
            for (const [, switches] of groupByVoltageLevel(pendingSwitches)) {
                setPendingSwitches((prev) => {
                    const next = new Map(prev);
                    switches.forEach((pendingSwitch) =>
                        next.set(pendingSwitch.id, { ...pendingSwitch, applied: true })
                    );
                    return next;
                });
            }
        } catch (error) {
            snackWithFallback(snackError, error, {
                headerId: 'errCreateModificationsMsg',
            });
        } finally {
            setIsValidating(false);
        }
    };

    useLayoutEffect(() => {
        const drawnNodeById = new Map(drawnNodes.flat().map((node) => [node.equipmentId, node]));
        const isKept = ({ id, open, applied }: PendingSwitch) => {
            const drawnNode = drawnNodeById.get(id);
            if (drawnNode) {
                return drawnNode.open !== open;
            }
            return !applied;
        };
        setPendingSwitches((prev) => {
            const next = new Map([...prev].filter(([, pendingSwitch]) => isKept(pendingSwitch)));
            return next.size === prev.size ? prev : next;
        });
    }, [pendingSwitches, drawnNodes]);

    const isUpdatingSwitches = isValidating || [...pendingSwitches.values()].some(({ applied }) => applied);

    return (
        <PendingSwitchesContext.Provider
            value={{
                pendingSwitches,
                isUpdatingSwitches,
                togglePendingSwitch,
                discardVoltageLevelSwitches,
                addDrawnNodes,
                removeDrawnNodes,
            }}
        >
            <Box sx={styles.container}>
                <Box sx={styles.content}>{children}</Box>
                {pendingSwitches.size > 0 && (
                    <PanelFocusMode
                        panelId={panelId}
                        isValidating={isValidating}
                        canValidate={!isUpdatingSwitches && !computationStarting && !isEditBlocked}
                        onValidate={validatePendingSwitches}
                        onDiscard={() => setPendingSwitches(noPendingSwitches)}
                    >
                        <FormControlLabel
                            control={
                                <Checkbox
                                    size="small"
                                    checked={withFullTopology}
                                    disabled={isValidating}
                                    onChange={(event) => setWithFullTopology(event.target.checked)}
                                />
                            }
                            label={<FormattedMessage id="fullTopology" />}
                        />
                        <FormControlLabel
                            control={
                                <Checkbox
                                    size="small"
                                    checked={asComposite}
                                    disabled={isValidating}
                                    onChange={(event) => setAsComposite(event.target.checked)}
                                />
                            }
                            label={<FormattedMessage id="asComposite" />}
                        />
                    </PanelFocusMode>
                )}
            </Box>
        </PendingSwitchesContext.Provider>
    );
};
