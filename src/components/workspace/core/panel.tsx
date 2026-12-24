/**
 * Copyright (c) 2025, RTE (http://www.rte-france.com)
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

import { memo, useCallback, useRef } from 'react';
import { Box, Theme, useTheme } from '@mui/material';
import { Rnd, type RndDragCallback, type RndResizeCallback } from 'react-rnd';
import { useSelector } from 'react-redux';
import {
    selectIsFocusModeActive,
    selectPanel,
    selectPanelEditMode,
    selectPanelFocusMode,
} from '../../../redux/slices/workspace-selectors';
import { useWorkspacePanelActions } from '../hooks/use-workspace-panel-actions';
import type { RootState } from '../../../redux/store';
import { PANEL_CONTENT_REGISTRY } from '../panel-contents/panel-content-registry';
import { PanelHeader } from './panel-header';
import type { UUID } from 'node:crypto';
import { getPanelConfig } from '../constants/workspace.constants';
import type { AppState } from '../../../redux/reducer.type';
import { getSnapZone, type SnapRect } from './utils/snap-utils';
import { calculatePanelDimensions, positionToRelative, sizeToRelative } from './utils/coordinate-utils';
import PanelErrorBoundary from './panel-error-boundary';
import { getPanelBorder } from './utils/panel-border';

const RESIZE_HANDLE_SIZE = 12;

const styles = {
    panel: {
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        borderRadius: 4,
        overflow: 'hidden',
        '& .panel-resize-handle': {
            visibility: 'hidden',
        },
        '&:hover': {
            '& .panel-resize-handle, .panel-header-close-button': {
                visibility: 'visible',
            },
        },
    },
    content: (theme: Theme) => ({
        flexGrow: 1,
        overflow: 'hidden',
        position: 'relative',
        backgroundColor: theme.palette.mode === 'light' ? theme.palette.background.paper : '#292e33',
    }),
    resizeHandles: {
        bottomRight: { width: RESIZE_HANDLE_SIZE, height: RESIZE_HANDLE_SIZE, right: 0, bottom: 0 },
        bottomLeft: { width: RESIZE_HANDLE_SIZE, height: RESIZE_HANDLE_SIZE, left: 0, bottom: 0 },
        topRight: { width: RESIZE_HANDLE_SIZE, height: RESIZE_HANDLE_SIZE, right: 0, top: 0 },
        topLeft: { width: RESIZE_HANDLE_SIZE, height: RESIZE_HANDLE_SIZE, left: 0, top: 0 },
    },
} as const;

interface PanelProps {
    panelId: UUID;
    containerRect: DOMRect;
    snapPreview: SnapRect | null;
    onSnapPreview: (panelId: UUID, preview: SnapRect | null) => void;
    isFocused: boolean;
}

// Only the panel in focus mode rises above the backdrop, the other ones stay below it whatever their z-index
const getZIndex = (theme: Theme, zIndex: number, isFocusMode: boolean, isFocusModeActive: boolean) => {
    if (isFocusMode) {
        return theme.zIndex.modal - 1;
    }
    return isFocusModeActive ? Math.min(zIndex, theme.zIndex.modal - 3) : zIndex;
};

export const Panel = memo(({ panelId, containerRect, snapPreview, onSnapPreview, isFocused }: PanelProps) => {
    const theme = useTheme();
    const panelRef = useRef<HTMLDivElement>(null);
    const { updatePanelGeometry, focusPanel } = useWorkspacePanelActions();
    const panel = useSelector((state: RootState) => selectPanel(state, panelId));
    const studyUuid = useSelector((state: AppState) => state.studyUuid);
    const currentRootNetworkUuid = useSelector((state: AppState) => state.currentRootNetworkUuid);
    const currentNode = useSelector((state: AppState) => state.currentTreeNode);
    const isEditing = useSelector((state: RootState) => selectPanelEditMode(state, panelId));
    const isFocusMode = useSelector((state: RootState) => selectPanelFocusMode(state, panelId));
    const isFocusModeActive = useSelector(selectIsFocusModeActive);

    const handleDrag = useCallback(
        (e: MouseEvent) => {
            onSnapPreview(panelId, getSnapZone(e.clientX, e.clientY, containerRect));
        },
        [containerRect, onSnapPreview, panelId]
    );

    const handleDragStop: RndDragCallback = useCallback(
        (_e, data) => {
            if (snapPreview) {
                updatePanelGeometry(panelId, {
                    position: { x: snapPreview.x, y: snapPreview.y },
                    size: { width: snapPreview.width, height: snapPreview.height },
                });
            } else {
                // Convert pixel position back to relative values
                const relativePosition = positionToRelative({ x: data.x, y: data.y }, containerRect);
                updatePanelGeometry(panelId, { position: relativePosition });
            }
            onSnapPreview(panelId, null);
        },
        [updatePanelGeometry, panelId, snapPreview, onSnapPreview, containerRect]
    );

    const handleResizeStop: RndResizeCallback = useCallback(
        (_e, _direction, ref, _delta, position) => {
            // Convert pixel values back to relative values
            const relativePosition = positionToRelative(position, containerRect);
            const relativeSize = sizeToRelative(
                {
                    width: Number.parseInt(ref.style.width, 10),
                    height: Number.parseInt(ref.style.height, 10),
                },
                containerRect
            );
            updatePanelGeometry(panelId, { position: relativePosition, size: relativeSize });
        },
        [updatePanelGeometry, panelId, containerRect]
    );

    const ensureFocused = useCallback(() => {
        if (!isFocused) {
            focusPanel(panelId);
        }
    }, [focusPanel, panelId, isFocused]);

    if (!panel) {
        return null;
    }

    const config = getPanelConfig(panel.type);
    const minWidth = config.minSize?.width || 300;
    const minHeight = config.minSize?.height || 200;

    // Calculate panel dimensions and position
    const dimensions = panel.maximized
        ? { x: 0, y: 0, width: containerRect.width, height: containerRect.height }
        : calculatePanelDimensions(panel.position, panel.size, containerRect, { width: minWidth, height: minHeight });

    // tabIndex={-1} makes the panel focusable by click (but not with the Tab key): the hotkeys of the panel content only
    // work when the focus is inside the panel, so clicking on its title bar or on an empty area has to give it the focus
    return (
        <Rnd
            position={{ x: dimensions.x, y: dimensions.y }}
            size={{ width: dimensions.width, height: dimensions.height }}
            onDrag={handleDrag as any}
            onDragStop={handleDragStop}
            onResizeStart={ensureFocused}
            onResizeStop={handleResizeStop}
            dragHandleClassName="panel-header"
            disableDragging={panel.maximized || panel.pinned}
            enableResizing={!panel.maximized && !panel.pinned}
            enableUserSelectHack={false}
            bounds="parent"
            minWidth={minWidth}
            minHeight={minHeight}
            resizeHandleStyles={styles.resizeHandles}
            style={{
                visibility: panel.minimized ? 'hidden' : 'visible',
                zIndex: getZIndex(theme, panel.zIndex ?? 0, isFocusMode, isFocusModeActive),
            }}
        >
            <Box
                ref={panelRef}
                tabIndex={-1}
                onPointerDown={ensureFocused}
                sx={(theme) => ({
                    ...styles.panel,
                    boxShadow: isFocused ? theme.shadows[18] : 'none',
                    border: getPanelBorder(theme, isFocused, panel.maximized, isEditing),
                })}
            >
                <PanelHeader
                    panelId={panelId}
                    title={panel.title}
                    panelType={panel.type}
                    pinned={panel.pinned}
                    maximized={panel.maximized}
                    isFocused={isFocused}
                />
                <Box className="panel-content" sx={styles.content}>
                    {studyUuid && currentRootNetworkUuid && currentNode ? (
                        <PanelErrorBoundary key={`${panelId}-${panel.type}`}>
                            {PANEL_CONTENT_REGISTRY[panel.type]({
                                panelId,
                                panelRef,
                                studyUuid,
                                currentRootNetworkUuid,
                                currentNode,
                            })}
                        </PanelErrorBoundary>
                    ) : null}
                </Box>
            </Box>
        </Rnd>
    );
});
