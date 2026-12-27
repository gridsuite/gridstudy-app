/**
 * Copyright (c) 2026, RTE (http://www.rte-france.com)
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

import { useState } from 'react';
import { Chip, Paper, Popper, type PopperProps, Tooltip } from '@mui/material';
import HighlightAltIcon from '@mui/icons-material/HighlightAlt';
import { FormattedMessage } from 'react-intl';
import type { MuiStyles } from '@gridsuite/commons-ui';
import SelectionCreationPanel from 'components/network/selection-creation-panel/selection-creation-panel';
import { getNadSelectionEquipments, type NadSelection } from './nad-selection';
import SelectionList from './selection-list';

const styles = {
    popper: (theme) => ({
        zIndex: theme.zIndex.modal,
    }),
} as const satisfies MuiStyles;

const POPPER_MODIFIERS: PopperProps['modifiers'] = [{ name: 'offset', options: { offset: [0, 8] } }];

interface SelectionChipProps {
    readonly selection: NadSelection;
    readonly onSelectVoltageLevels: (voltageLevelIds: string[], selected: boolean) => void;
    readonly onClear: () => void;
}

// Selected voltage levels, from which a filter, a contingency list or a diagram can be created
export default function SelectionChip({ selection, onSelectVoltageLevels, onClear }: SelectionChipProps) {
    const { voltageLevels } = selection;
    const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);

    return (
        <>
            {/* kept while the popper is open, even once everything is deselected */}
            {(voltageLevels.length > 0 || !!anchorEl) && (
                <Tooltip title={<FormattedMessage id="createNewSelection" />}>
                    <Chip
                        size="small"
                        color="primary"
                        icon={<HighlightAltIcon />}
                        label={
                            <FormattedMessage id="nadSelectedVoltageLevels" values={{ count: voltageLevels.length }} />
                        }
                        onClick={(event) => setAnchorEl(anchorEl ? null : event.currentTarget)}
                        onDelete={() => {
                            setAnchorEl(null);
                            onClear();
                        }}
                    />
                </Tooltip>
            )}
            {/* not modal, so that the selection can still be changed in the diagram,
                and in the diagram panel, so that it stays under the other panels.
                Its content is unmounted once closed, so the form and the list are reset */}
            <Popper
                open={!!anchorEl}
                anchorEl={anchorEl}
                placement="bottom-start"
                modifiers={POPPER_MODIFIERS}
                disablePortal
                sx={styles.popper}
            >
                <Paper elevation={8}>
                    <SelectionCreationPanel
                        getEquipments={(equipmentType) => getNadSelectionEquipments(selection, equipmentType)}
                        nominalVoltages={[...new Set(voltageLevels.map((vl) => vl.nominalV))]}
                        onCancel={() => setAnchorEl(null)}
                        compact
                        selectionList={
                            <SelectionList
                                voltageLevels={voltageLevels}
                                onSelectVoltageLevels={onSelectVoltageLevels}
                            />
                        }
                    />
                </Paper>
            </Popper>
        </>
    );
}
