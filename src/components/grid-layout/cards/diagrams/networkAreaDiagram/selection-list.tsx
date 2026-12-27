/**
 * Copyright (c) 2026, RTE (http://www.rte-france.com)
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

import { memo, useState } from 'react';
import { Box, Checkbox, Divider, List, ListItemButton, ListItemText } from '@mui/material';
import { FormattedMessage } from 'react-intl';
import type { MuiStyles } from '@gridsuite/commons-ui';
import { useNameOrId } from 'components/utils/equipmentInfosHandler';
import type { VoltageLevel } from '../diagram.type';

const styles = {
    container: (theme) => ({
        // as high as the form, the list scrolls
        position: 'relative',
        width: theme.spacing(18),
        minHeight: theme.spacing(22),
        borderRight: 1,
        borderColor: 'divider',
    }),
    content: {
        position: 'absolute',
        inset: 0,
        display: 'flex',
        flexDirection: 'column',
    },
    // a list item button grows by default
    selectAll: {
        flex: 'none',
    },
    list: {
        overflow: 'auto',
    },
    checkbox: (theme) => ({
        padding: 0,
        marginRight: theme.spacing(1),
    }),
    itemText: {
        marginY: 0,
    },
} as const satisfies MuiStyles;

interface SelectionListItemProps {
    readonly voltageLevelId: string;
    readonly label: string;
    readonly isSelected: boolean;
    readonly onSelect: (voltageLevelIds: string[], selected: boolean) => void;
}

// Memoized: when the selection changes, only the items whose selection changed are rendered again
const SelectionListItem = memo(function SelectionListItem({
    voltageLevelId,
    label,
    isSelected,
    onSelect,
}: SelectionListItemProps) {
    return (
        <ListItemButton onClick={() => onSelect([voltageLevelId], !isSelected)}>
            <Checkbox size="small" sx={styles.checkbox} checked={isSelected} tabIndex={-1} disableRipple />
            <ListItemText primary={label} slotProps={{ primary: { noWrap: true } }} sx={styles.itemText} />
        </ListItemButton>
    );
});

interface SelectionListProps {
    readonly voltageLevels: VoltageLevel[];
    readonly onSelectVoltageLevels: (voltageLevelIds: string[], selected: boolean) => void;
}

// Selected voltage levels, which can be deselected and selected back
export default function SelectionList({ voltageLevels, onSelectVoltageLevels }: SelectionListProps) {
    const { getNameOrId } = useNameOrId();
    // Voltage levels selected since the list is shown, still listed once deselected
    const [listedVoltageLevels, setListedVoltageLevels] = useState<VoltageLevel[]>([]);
    const listedIds = new Set(listedVoltageLevels.map((vl) => vl.id));
    const newVoltageLevels = voltageLevels.filter((vl) => !listedIds.has(vl.id));
    // updated while rendering, the selection changing in the diagram
    if (newVoltageLevels.length > 0) {
        setListedVoltageLevels(
            [...listedVoltageLevels, ...newVoltageLevels].sort((vl1, vl2) =>
                getNameOrId(vl1).localeCompare(getNameOrId(vl2))
            )
        );
    }
    const selectedIds = new Set(voltageLevels.map((vl) => vl.id));
    const listedSelectedCount = listedVoltageLevels.filter((vl) => selectedIds.has(vl.id)).length;
    const isAllSelected = listedSelectedCount === listedVoltageLevels.length;

    return (
        <Box sx={styles.container}>
            <Box sx={styles.content}>
                <ListItemButton
                    dense
                    sx={styles.selectAll}
                    onClick={() =>
                        onSelectVoltageLevels(
                            listedVoltageLevels.map((vl) => vl.id),
                            !isAllSelected
                        )
                    }
                >
                    <Checkbox
                        size="small"
                        sx={styles.checkbox}
                        checked={isAllSelected}
                        indeterminate={listedSelectedCount > 0 && !isAllSelected}
                        tabIndex={-1}
                        disableRipple
                    />
                    <ListItemText primary={<FormattedMessage id="SelectAll" />} sx={styles.itemText} />
                </ListItemButton>
                <Divider />
                <List dense disablePadding sx={styles.list}>
                    {listedVoltageLevels.map((vl) => (
                        <SelectionListItem
                            key={vl.id}
                            voltageLevelId={vl.id}
                            label={getNameOrId(vl)}
                            isSelected={selectedIds.has(vl.id)}
                            onSelect={onSelectVoltageLevels}
                        />
                    ))}
                </List>
            </Box>
        </Box>
    );
}
