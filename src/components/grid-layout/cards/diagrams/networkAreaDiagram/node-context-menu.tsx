/**
 * Copyright (c) 2025, RTE (http://www.rte-france.com)
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

import React from 'react';
import { Menu, Typography, ListItemIcon, ListItemText } from '@mui/material';
import { CustomMenuItem, type MuiStyles } from '@gridsuite/commons-ui';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import { useIntl } from 'react-intl';
import { AddLocationOutlined } from '@mui/icons-material';

const styles = {
    menu: {
        minWidth: '300px',
        maxHeight: '800px',
        overflowY: 'visible',
    },
    customMenuItem: {
        // NestedMenu item manages only label prop of string type
        // It fix paddings itself then we must force this padding
        // to justify menu items texts
        paddingLeft: '12px',
    },
} as const satisfies MuiStyles;

interface MenuAnchorPosition {
    mouseX: number;
    mouseY: number;
}

interface ContextMenuProps {
    open: boolean;
    anchorPosition: MenuAnchorPosition | null;
    onClose: () => void;
    onExpandItem: (id: string) => void;
    onHideItem: (id: string) => void;
    selectedItemId: string | undefined;
    isExpandDisabled?: boolean;
}

const NodeContextMenu: React.FC<ContextMenuProps> = ({
    open,
    anchorPosition,
    onClose,
    onExpandItem,
    onHideItem,
    selectedItemId,
    isExpandDisabled,
}) => {
    const intl = useIntl();

    const handleExpandClick = () => {
        if (selectedItemId) {
            onExpandItem(selectedItemId);
        }
        onClose();
    };

    const handleHideClick = () => {
        if (selectedItemId) {
            onHideItem(selectedItemId);
        }
        onClose();
    };

    return (
        <Menu
            open={open}
            onClose={onClose}
            anchorReference="anchorPosition"
            anchorPosition={
                anchorPosition !== null ? { top: anchorPosition.mouseY, left: anchorPosition.mouseX } : undefined
            }
            sx={styles.menu}
        >
            <CustomMenuItem sx={styles.customMenuItem} onClick={handleExpandClick} disabled={isExpandDisabled}>
                <ListItemIcon>
                    <AddLocationOutlined />
                </ListItemIcon>
                <ListItemText primary={<Typography noWrap>{intl.formatMessage({ id: 'expand' })}</Typography>} />
            </CustomMenuItem>
            <CustomMenuItem sx={styles.customMenuItem} onClick={handleHideClick}>
                <ListItemIcon>
                    <VisibilityOffIcon />
                </ListItemIcon>
                <ListItemText primary={<Typography noWrap>{intl.formatMessage({ id: 'hide' })}</Typography>} />
            </CustomMenuItem>
        </Menu>
    );
};

export default NodeContextMenu;
