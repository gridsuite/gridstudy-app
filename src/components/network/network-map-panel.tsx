/**
 * Copyright (c) 2022, RTE (http://www.rte-france.com)
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

import {
    type Coordinate,
    DRAW_EVENT,
    DRAW_MODES,
    EQUIPMENT_TYPES as NV_EQUIPMENT_TYPES,
    GeoData,
    type GeoDataEquipment,
    type GeoDataLine,
    type GeoDataSubstation,
    LineFlowMode,
    MapAnyLineWithType,
    type MapHvdcLine,
    type MapLine,
    type MapSubstation,
    type MapVoltageLevel,
    NetworkMap,
    type NetworkMapProps,
    type NetworkMapRef,
    MapLineWithType,
    MapTieLineWithType,
    MapHvdcLineWithType,
    EQUIPMENT_TYPES,
} from '@powsybl/network-viewer';
import { type Color } from '@deck.gl/core';
import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { MapEquipment as BaseEquipment } from '../menus/base-equipment-menu';
import VoltageLevelChoice from '../voltage-level-choice';
import NominalVoltageFilter, { type NominalVoltageFilterProps } from './nominal-voltage-filter';
import { useDispatch, useSelector } from 'react-redux';
import { PARAM_USE_NAME } from '../../utils/config-params';
import {
    ComputingType,
    type EquipmentInfos,
    EquipmentType,
    ExtendedEquipmentType,
    HvdcType,
    type MuiStyles,
    newEquipmentDeletionDto,
    NotificationsUrlKeys,
    RunningStatus,
    snackWithFallback,
    useNotificationsListener,
    useSnackMessage,
    useStateBoolean,
} from '@gridsuite/commons-ui';
import { isNodeBuilt, isNodeEdited, isSameNodeAndBuilt } from '../graph/util/model-functions';
import { resetMapEquipment, setMapDataLoading, setReloadMapNeeded } from '../../redux/actions';
import { PanelType } from '../workspace/types/workspace.types';
import { useWorkspacePanelActions } from '../workspace/hooks/use-workspace-panel-actions';
import GSMapEquipments from './gs-map-equipments';
import { Box, Button, LinearProgress, Theme, Tooltip, useTheme } from '@mui/material';
import { deleteEquipment } from '../../services/study/network-modifications';
import { fetchLinePositions, fetchSubstationPositions } from '../../services/study/geo-data';
import { useMapBoxToken } from './network-map/use-mapbox-token';
import { useGetStudyImpacts } from 'hooks/use-get-study-impacts';
import { ROOT_NODE_LABEL } from '../../constants/node.constant';
import type { UUID } from 'node:crypto';
import { AppState } from 'redux/reducer.type';
import { isReactFlowRootNodeData } from 'redux/utils';
import {
    isLoadflowResultNotification,
    isRootNetworksUpdatedNotification,
    parseEventData,
    CommonStudyEventData,
} from 'types/notification-types';
import { CurrentTreeNode } from 'components/graph/tree-node.type';
import { FormattedMessage } from 'react-intl';
import { Search } from '@mui/icons-material';
import { TopBarEquipmentSearchDialog } from 'components/top-bar-equipment-seach-dialog/top-bar-equipment-search-dialog';
import GuidancePopup from './guidance-popup';
import SelectionCreationPanel from './selection-creation-panel/selection-creation-panel';
import { useEquipmentMenu } from '../../hooks/use-equipment-menu';
import useEquipmentDialogs from 'hooks/use-equipment-dialogs';
import { getBaseVoltageNetworkMapColor } from 'utils/colors';
import GenericEquipmentPopover from 'components/tooltips/generic-equipment-popover';
import { GenericEquipmentInfos } from 'components/tooltips/equipment-popover-type';
import { GenericPopoverContent } from 'components/tooltips/generic-popover-content';
import { useBaseVoltages } from '../../hooks/use-base-voltages';
import { mergeByIdKeepOrder } from 'components/utils/utils';
/* For bundlers (Vite, webpack, esbuild, rspack, Rollup), import.meta.url
 * doesn't reliably resolve to the worker file inside the bundler's module graph,
 * so each consumer still needs a one-time setWorkerUrl() call.
 * see: https://maplibre.org/maplibre-gl-js/docs/guides/v5-to-v6-migration-guide/#setworkerurl-is-bundler-only
 */
import { setWorkerUrl } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import AlertCustomMessageNode from '../utils/alert-custom-message-node';
import { cardStyles } from '../grid-layout/cards/card-styles';
import { getMapPanelLocalState, saveMapPanelLocalState } from '../../redux/session-storage/workspace-local-storage';
import { selectActiveWorkspaceId, selectPanel } from '../../redux/slices/workspace-selectors';
import { store } from '../../redux/store';
setWorkerUrl(workerUrl);

const LABELS_ZOOM_THRESHOLD = 9;
const ARROWS_ZOOM_THRESHOLD = 7;
const EMPTY_ARRAY: any[] = [];

const styles = {
    divNominalVoltageFilter: {
        position: 'absolute',
        right: '10px',
        bottom: '30px',
        zIndex: 0,
        '&:hover': {
            zIndex: 2,
        },
    },
    divSearchIcon: {
        position: 'absolute',
        right: 0,
        top: '100px',
        zIndex: 0,
        '&:hover': {
            zIndex: 2,
        },
    },

    divTemporaryGeoDataLoading: {
        position: 'absolute',
        width: '100%',
        zIndex: 2,
    },

    searchButton: {
        minWidth: 'auto',
        padding: '3px 2px 2px 3px',
        marginRight: '10px',
        color: '#555',
        backgroundColor: 'white',
        '&:hover': {
            backgroundColor: '#f2f2f2',
        },
    },

    divNodeNotBuiltOverlay: (theme: Theme) => ({
        position: 'absolute',
        inset: 0,
        zIndex: 3,
        backgroundColor: theme.palette.background.paper,
    }),
} as const satisfies MuiStyles;

const NODE_CHANGED_ERROR = 'Node has changed or is not built anymore. The Promise is rejected.';

type NetworkMapPanelProps = {
    studyUuid: UUID;
    currentNode: CurrentTreeNode;
    currentRootNetworkUuid: UUID;
    triggerMapResizeOnChange?: any[];
    panelId: UUID;
};

export const NetworkMapPanel = memo(function NetworkMapPanel({
    studyUuid,
    currentNode,
    currentRootNetworkUuid,
    triggerMapResizeOnChange,
    panelId,
}: NetworkMapPanelProps) {
    const networkMapRef = useRef<NetworkMapRef>(null); // hold the reference to the network map (from powsybl-network-viewer)

    const mapEquipments = useSelector((state: AppState) => state.mapEquipments);
    const mapDataLoading = useSelector((state: AppState) => state.mapDataLoading);
    const useName = useSelector((state: AppState) => state[PARAM_USE_NAME]);
    const loadFlowStatus = useSelector((state: AppState) => state.computingStatus[ComputingType.LOAD_FLOW]);
    const treeModel = useSelector((state: AppState) => state.networkModificationTreeModel);
    const centerOnSubstation = useSelector((state: AppState) => state.centerOnSubstation);
    const isNetworkModificationTreeUpToDate = useSelector(
        (state: AppState) => state.isNetworkModificationTreeModelUpToDate
    );
    const networkVisuParams = useSelector((state: AppState) => state.networkVisualizationsParameters);
    const lineFullPath = networkVisuParams?.mapParameters.lineFullPath;
    const lineParallelPath = networkVisuParams?.mapParameters.lineParallelPath;
    const lineFlowMode = networkVisuParams?.mapParameters.lineFlowMode as LineFlowMode;
    const isInDrawingMode = useStateBoolean(false);
    const theme = useTheme();

    const rootNodeId = useMemo(() => {
        const rootNode = treeModel?.treeNodes.find((node) => node?.data?.label === ROOT_NODE_LABEL);
        return rootNode?.id;
    }, [treeModel]);

    const dispatch = useDispatch();
    const { showInSpreadsheet, openSLD } = useWorkspacePanelActions();

    const [isRootNodeGeoDataLoaded, setIsRootNodeGeoDataLoaded] = useState(false);
    const [isInitialized, setIsInitialized] = useState(false);
    const mapBoxToken = useMapBoxToken();

    const { snackError } = useSnackMessage();

    const [filteredNominalVoltages, setFilteredNominalVoltages] = useState<number[]>();
    const [geoData, setGeoData] = useState<GeoData>();
    const geoDataRef = useRef<any>(null);

    const basicDataReady = mapEquipments && geoData;

    const lineFullPathRef = useRef<boolean>(null);
    const [isDialogSearchOpen, setIsDialogSearchOpen] = useState(false);

    const { getBaseVoltageInterval } = useBaseVoltages();

    /*
        This Set stores the geo data that are collected from the server AFTER the initialization.
        The bunch of geo data requested at the initialization of the map are stored as permanent data. It will not be requested again.
        The delta of geo data that is needed after the initialization is tagged as temporary. Each time some new geo data is requested, the full delta is downloaded.

        This workaround is required in the case of line/substation creation. By example, the position of a substation can change after being connected to one or two lines
        and this position would need to be requested again.
        It will be possible to have a better mechanism after we improved the notification system.
        */
    const temporaryGeoDataIdsRef = useRef<Set<string>>(null);

    const disabled = !isNodeBuilt(currentNode);
    const reloadMapNeeded = useSelector((state: AppState) => state.reloadMapNeeded);
    const freezeMapUpdates = useSelector((state: AppState) => state.freezeMapUpdates);
    const isMapEquipmentsInitialized = useSelector((state: AppState) => state.isMapEquipmentsInitialized);
    const refIsMapManualRefreshEnabled = useRef<boolean>(null);
    refIsMapManualRefreshEnabled.current = networkVisuParams?.mapParameters.mapManualRefresh ?? null;
    const [firstRendering, setFirstRendering] = useState<boolean>(true);

    const [choiceVoltageLevelsSubstationId, setChoiceVoltageLevelsSubstationId] = useState<string | null>(null);

    const [position, setPosition] = useState([-1, -1]);
    const currentNodeRef = useRef<CurrentTreeNode | null>(null);
    const currentRootNetworkUuidRef = useRef<UUID | null>(null);

    const [updatedLines, setUpdatedLines] = useState<MapLineWithType[]>([]);
    const [updatedTieLines, setUpdatedTieLines] = useState<MapTieLineWithType[]>([]);
    const [updatedHvdcLines, setUpdatedHvdcLines] = useState<MapHvdcLineWithType[]>([]);

    const [shouldOpenSelectionCreationPanel, setShouldOpenSelectionCreationPanel] = useState(false);
    const [nominalVoltages, setNominalVoltages] = useState<number[]>([]);
    const workspaceId = useSelector(selectActiveWorkspaceId);

    const onDrawEvent = useCallback((event: DRAW_EVENT) => {
        if (event === DRAW_EVENT.CREATE) {
            setShouldOpenSelectionCreationPanel(true);
        }
    }, []);

    const getEquipments = (equipmentType: EquipmentType) => {
        if (!networkMapRef.current) {
            return [];
        }
        switch (equipmentType) {
            case EquipmentType.LINE:
                return (networkMapRef.current.getSelectedLines() as MapAnyLineWithType[])
                    .filter((line) => line.equipmentType === NV_EQUIPMENT_TYPES.LINE)
                    .map((line) => ({
                        ...line,
                        type: EquipmentType.LINE,
                    }));
            case EquipmentType.TIE_LINE:
                return (networkMapRef.current.getSelectedLines() as MapAnyLineWithType[])
                    .filter((line) => line.equipmentType === NV_EQUIPMENT_TYPES.TIE_LINE)
                    .map((tieLine) => ({
                        ...tieLine,
                        type: EquipmentType.TIE_LINE,
                    }));
            case EquipmentType.HVDC_LINE:
                return (networkMapRef.current.getSelectedLines() as MapAnyLineWithType[])
                    .filter((line) => line.equipmentType === NV_EQUIPMENT_TYPES.HVDC_LINE)
                    .map((hvdcLine) => ({
                        ...hvdcLine,
                        type: EquipmentType.HVDC_LINE,
                    }));
            default: // return Substations for all other inputs EquipmentTypes
                return networkMapRef.current.getSelectedSubstations().map((substation) => ({
                    ...substation,
                    type: EquipmentType.SUBSTATION,
                }));
        }
    };

    const {
        handleOpenModificationDialog,
        handleOpenDeletionDialog,
        handleOpenDynamicSimulationEventDialog,
        renderDeletionDialog,
        renderModificationDialog,
        renderDynamicSimulationEventDialog,
    } = useEquipmentDialogs({
        studyUuid: studyUuid,
        currentNode: currentNode,
        currentRootNetworkUuid: currentRootNetworkUuid,
    });

    const handleDeleteEquipment = useCallback(
        (equipmentType: EquipmentType, equipmentId: string) => {
            if (currentNode?.id) {
                if (
                    equipmentType === EquipmentType.HVDC_LINE &&
                    mapEquipments?.hvdcLinesById?.get(equipmentId)?.hvdcType === HvdcType.LCC
                ) {
                    // only hvdc line with LCC requires a Dialog (to select MCS)
                    handleOpenDeletionDialog(equipmentId, EquipmentType.HVDC_LINE);
                } else {
                    deleteEquipment(
                        studyUuid,
                        currentNode.id,
                        undefined,
                        newEquipmentDeletionDto(equipmentType, equipmentId as UUID)
                    ).catch((error) => {
                        snackWithFallback(snackError, error, { headerId: 'UnableToDeleteEquipment' });
                    });
                }
            }
        },
        [studyUuid, currentNode?.id, snackError, handleOpenDeletionDialog, mapEquipments?.hvdcLinesById]
    );

    function closeChoiceVoltageLevelMenu() {
        setChoiceVoltageLevelsSubstationId(null);
    }

    function choiceVoltageLevel(voltageLevelId: string) {
        handleOpenVoltageLevel(voltageLevelId);
        closeChoiceVoltageLevelMenu();
    }

    const { openEquipmentMenu, renderEquipmentMenu } = useEquipmentMenu({
        currentNode,
        currentRootNetworkUuid,
        studyUuid,
        disabled,
        onViewInSpreadsheet: (equipmentType: EquipmentType, equipmentId: string) => {
            showInSpreadsheet({ equipmentId, equipmentType });
        },
        onDeleteEquipment: handleDeleteEquipment,
        onOpenModificationDialog: handleOpenModificationDialog,
        onOpenDynamicSimulationEventDialog: handleOpenDynamicSimulationEventDialog,
    });

    const voltageLevelMenuClick = (equipment: MapVoltageLevel, x: number, y: number) => {
        // don't display the voltage level menu in drawing mode.
        if (!isInDrawingMode.value) {
            openEquipmentMenu(equipment as unknown as BaseEquipment, x, y, EquipmentType.VOLTAGE_LEVEL, null);
        }
    };

    const chooseVoltageLevelForSubstation = useCallback(
        (idSubstation: string, x: number, y: number) => {
            if (!isInDrawingMode.value) {
                setChoiceVoltageLevelsSubstationId(idSubstation);
                setPosition([x, y]);
            }
        },
        [isInDrawingMode]
    );

    const getEquipmentsNotFoundIds = useCallback(
        (foundEquipmentPositions: Map<string, number>, allEquipments: GeoDataEquipment[]) => {
            return allEquipments
                .filter((s) => !foundEquipmentPositions.has(s.id) || temporaryGeoDataIdsRef?.current?.has(s.id))
                .map((s) => s.id);
        },
        []
    );

    const latLonEqual = (coordinate1: Coordinate, coordinate2: Coordinate) => {
        return coordinate1?.lat === coordinate2?.lat && coordinate1?.lon === coordinate2?.lon;
    };

    const substationPositionsAreEqual = useCallback(
        (substationPos1: GeoDataSubstation, substationPos2: GeoDataSubstation) => {
            return (
                latLonEqual(substationPos1?.coordinate, substationPos2?.coordinate) &&
                substationPos1?.country === substationPos2?.country
            );
        },
        []
    );

    const linePositionsAreEqual = useCallback((linePos1: GeoDataLine, linePos2: GeoDataLine) => {
        return (
            latLonEqual(linePos1?.coordinates?.[0], linePos2?.coordinates?.[0]) &&
            latLonEqual(linePos1?.coordinates?.[1], linePos2?.coordinates?.[1]) &&
            linePos1?.country1 === linePos2?.country1 &&
            linePos1?.country2 === linePos2?.country2 &&
            linePos1?.substationStart === linePos2?.substationStart &&
            linePos1?.substationEnd === linePos2?.substationEnd
        );
    }, []);

    const getMissingEquipmentsPositions = useCallback(
        (
            notFoundEquipmentsIds: string[],
            fetchEquipmentCB: (
                studyUuid: UUID,
                nodeId: UUID,
                currentRootNetworkUuid: UUID,
                equipmentIds: string[]
            ) => Promise<any[]>
        ) => {
            if (notFoundEquipmentsIds.length === 0 || !currentNodeRef.current || !currentRootNetworkUuidRef.current) {
                return Promise.resolve([]);
            }

            return fetchEquipmentCB(
                studyUuid,
                currentNodeRef.current!.id,
                currentRootNetworkUuidRef.current,
                notFoundEquipmentsIds
            );
        },
        [studyUuid]
    );

    const updateSubstationsTemporaryGeoData = useCallback(
        (requestedPositions: string[], fetchedPositions: GeoDataSubstation[]) => {
            let someDataHasChanged = false;
            fetchedPositions.forEach((pos) => {
                // If the geo data is the same in the geoData and in the server response, it's not updated
                const substationPosition = geoDataRef?.current?.substationPositionsById.get(pos.id);
                if (!(substationPosition && substationPositionsAreEqual(substationPosition, pos))) {
                    temporaryGeoDataIdsRef.current?.add(pos.id);
                    someDataHasChanged = true;
                }
            });

            // If a substation position is requested but not present in the fetched results, its position will be deleted in updateSubstationPositions() and we have to flag here that a position has changed
            requestedPositions
                .filter((id) => !fetchedPositions.map((pos) => pos.id).includes(id))
                .forEach((id) => {
                    if (geoDataRef.current.substationPositionsById.get(id)) {
                        someDataHasChanged = true;
                    }
                });

            return someDataHasChanged;
        },
        [substationPositionsAreEqual]
    );

    const updateLinesTemporaryGeoData = useCallback(
        (requestedPositions: string[], fetchedPositions: GeoDataLine[]) => {
            let someDataHasChanged = false;
            fetchedPositions.forEach((pos) => {
                // If the geo data is the same in the geoData and in the server response, it's not updated
                const linePosition = geoDataRef.current.linePositionsById.get(pos.id);
                if (!(linePosition && linePositionsAreEqual(linePosition, pos))) {
                    temporaryGeoDataIdsRef.current?.add(pos.id);
                    someDataHasChanged = true;
                }
            });

            // If a line position is requested but not present in the fetched results, its position will be deleted in updateLinePositions() and we have to flag here that a position has changed
            requestedPositions
                .filter((id) => !fetchedPositions.map((pos) => pos.id).includes(id))
                .forEach((id) => {
                    if (geoDataRef.current.linePositionsById.get(id)) {
                        someDataHasChanged = true;
                    }
                });
            return someDataHasChanged;
        },
        [linePositionsAreEqual]
    );

    const checkNodeConsistency = (node: CurrentTreeNode | null) => {
        if (!isSameNodeAndBuilt(currentNodeRef.current, node)) {
            console.debug(NODE_CHANGED_ERROR);
            return false;
        }
        return true;
    };

    const loadMissingGeoData = useCallback(() => {
        const notFoundSubstationIds = getEquipmentsNotFoundIds(
            geoDataRef.current.substationPositionsById,
            //@ts-expect-error TODO: manage undefined case
            mapEquipments?.substations
        );

        const notFoundLineIds = lineFullPath
            ? getEquipmentsNotFoundIds(geoDataRef.current.linePositionsById, mapEquipments?.lines as GeoDataEquipment[])
            : [];
        // The loader should be reset if there's no geo-data to fetch or once fetching is finished.
        if (notFoundSubstationIds.length > 0 || notFoundLineIds.length > 0) {
            console.info(
                `Loading geo data of study '${studyUuid}' of missing substations '${notFoundSubstationIds}' and missing lines '${notFoundLineIds}'...`
            );
            const missingSubstationPositions = getMissingEquipmentsPositions(
                notFoundSubstationIds,
                fetchSubstationPositions
            );

            const missingLinesPositions = getMissingEquipmentsPositions(notFoundLineIds, fetchLinePositions);

            const nodeBeforeFetch = currentNodeRef.current;
            return Promise.all([missingSubstationPositions, missingLinesPositions])
                .then((positions) => {
                    // If the node changed or if it is not built anymore, we ignore the results returned by the fetch
                    if (!checkNodeConsistency(nodeBeforeFetch)) {
                        return Promise.resolve(true);
                    }
                    const [fetchedSubstationPositions, fetchedLinePositions] = positions;
                    const substationsDataChanged = updateSubstationsTemporaryGeoData(
                        notFoundSubstationIds,
                        fetchedSubstationPositions
                    );
                    const linesDataChanged = updateLinesTemporaryGeoData(notFoundLineIds, fetchedLinePositions);

                    // If no geo data has changed, we avoid to trigger a new render.
                    if (substationsDataChanged || linesDataChanged) {
                        // If there is new substation positions and that their values are different from the ones that are stored, we instantiate a new Map so that the substations layer rendering is triggered.
                        // Same for line positions.
                        const newGeoData = new GeoData(
                            substationsDataChanged
                                ? new Map(geoDataRef.current.substationPositionsById)
                                : geoDataRef.current.substationPositionsById,
                            // If lineFullPath is off, we need to render the lines layer when there are some substation positions changed
                            linesDataChanged || (!lineFullPath && substationsDataChanged)
                                ? new Map(geoDataRef.current.linePositionsById)
                                : geoDataRef.current.linePositionsById
                        );
                        newGeoData.updateSubstationPositions(notFoundSubstationIds, fetchedSubstationPositions);
                        newGeoData.updateLinePositions(notFoundLineIds, fetchedLinePositions);
                        setGeoData(newGeoData);
                        geoDataRef.current = newGeoData;
                    }
                })
                .catch(function (error) {
                    console.error(error.message);

                    // we display the error to the user only if the node is built
                    if (!checkNodeConsistency(nodeBeforeFetch)) {
                        return;
                    }
                    snackWithFallback(snackError, error, { headerId: 'geoDataLoadingFail' });
                });
        } else {
            return Promise.resolve(true);
        }
    }, [
        lineFullPath,
        snackError,
        studyUuid,
        getEquipmentsNotFoundIds,
        getMissingEquipmentsPositions,
        mapEquipments,
        updateSubstationsTemporaryGeoData,
        updateLinesTemporaryGeoData,
    ]);
    const handleFilteredNominalVoltagesChange = useCallback<NominalVoltageFilterProps['onChange']>((newValues) => {
        setFilteredNominalVoltages(newValues);
        setNominalVoltages(newValues);
    }, []);
    // loads all root node geo-data then saves them in redux
    // it will be considered as the source of truth to check whether we need to fetch geo-data for a specific equipment or not
    const loadRootNodeGeoData = useCallback(() => {
        console.info(`Loading geo data of study '${studyUuid}'...`);
        dispatch(setMapDataLoading(true));

        setGeoData(undefined);
        geoDataRef.current = null;

        const substationPositionsDone = fetchSubstationPositions(
            studyUuid,
            // @ts-expect-error TODO: manage rootNodeId undefined case
            rootNodeId,
            currentRootNetworkUuid
        ).then((data) => {
            console.info(`Received substations of study '${studyUuid}'...`);
            const newGeoData = new GeoData(new Map(), geoDataRef.current?.linePositionsById || new Map());
            newGeoData.setSubstationPositions(data);
            setGeoData(newGeoData);
            geoDataRef.current = newGeoData;
        });

        const linePositionsDone = !lineFullPath
            ? Promise.resolve()
            : // @ts-expect-error TODO: manage rootNodeId undefined case
              fetchLinePositions(studyUuid, rootNodeId, currentRootNetworkUuid).then((data) => {
                  console.info(`Received lines of study '${studyUuid}'...`);
                  const newGeoData = new GeoData(geoDataRef.current?.substationPositionsById || new Map(), new Map());
                  newGeoData.setLinePositions(data);
                  setGeoData(newGeoData);
                  geoDataRef.current = newGeoData;
              });

        Promise.all([substationPositionsDone, linePositionsDone])
            .then(() => {
                temporaryGeoDataIdsRef.current = new Set();
                setIsRootNodeGeoDataLoaded(true);
            })
            .catch(function (error) {
                if (
                    currentNodeRef.current?.id === rootNodeId &&
                    currentRootNetworkUuidRef.current === currentRootNetworkUuid
                ) {
                    snackWithFallback(snackError, error, { headerId: 'geoDataLoadingFail' });
                }
            })
            .finally(() => {
                if (currentNodeRef.current?.id === rootNodeId) {
                    dispatch(setMapDataLoading(false));
                } // otherwise loadMissingGeoData will stop the loading
            });
    }, [rootNodeId, currentRootNetworkUuid, lineFullPath, studyUuid, dispatch, snackError]);

    const loadGeoData = useCallback(() => {
        if (studyUuid && currentNodeRef.current) {
            if (
                // To manage a lineFullPath param change, if lineFullPath=true and linePositions is empty, we load all the geo data.
                // This can be improved by loading only the lines geo data and not lines geo data + substations geo data when lineFullPath is changed to true.
                geoDataRef.current?.substationPositionsById.size > 0 &&
                (!lineFullPath || geoDataRef.current.linePositionsById.size > 0)
            ) {
                dispatch(setMapDataLoading(true));
                loadMissingGeoData().finally(() => {
                    dispatch(setMapDataLoading(false));
                });
            } else {
                // trigger root node geodata fetching
                loadRootNodeGeoData();
                // set initialized to false to trigger "missing geo-data fetching"
                setIsInitialized(false);
                // set isRootNodeGeoDataLoaded to false so "missing geo-data fetching" waits for root node geo-data to be fully fetched before triggering
                setIsRootNodeGeoDataLoaded(false);
            }
        }
    }, [studyUuid, lineFullPath, dispatch, loadMissingGeoData, loadRootNodeGeoData]);

    const {
        impactedSubstationsIds,
        deletedEquipments,
        impactedElementTypes,
        resetImpactedSubstationsIds,
        resetDeletedEquipments,
        resetImpactedElementTypes,
    } = useGetStudyImpacts();

    const loadMapEquipments = useCallback(() => {
        if (!isNodeBuilt(currentNode) || !studyUuid) {
            return;
        }
        const gSMapEquipments = new GSMapEquipments(
            studyUuid,
            currentNode?.id,
            currentRootNetworkUuid,
            snackError,
            dispatch
        );
        if (gSMapEquipments) {
            dispatch(setReloadMapNeeded(false));
        }
    }, [currentNode, currentRootNetworkUuid, dispatch, snackError, studyUuid]);

    const reloadMapEquipments = useCallback(
        (currentNodeAtReloadCalling: CurrentTreeNode | null, substationsIds: UUID[] | undefined) => {
            if (!isNodeBuilt(currentNode) || !studyUuid || !mapEquipments) {
                return Promise.reject(
                    new Error(
                        'reloadMapEquipments error: currentNode not build or studyUuid undefined or mapEquipments not initialized'
                    )
                );
            }

            const { updatedSubstations, updatedLines, updatedTieLines, updatedHvdcLines } = mapEquipments
                ? mapEquipments.reloadImpactedSubstationsEquipments(
                      studyUuid,
                      currentNode,
                      currentRootNetworkUuid,
                      substationsIds
                  )
                : {
                      updatedSubstations: Promise.resolve([]),
                      updatedLines: Promise.resolve([]),
                      updatedTieLines: Promise.resolve([]),
                      updatedHvdcLines: Promise.resolve([]),
                  };

            const isFullReload = !substationsIds;

            updatedSubstations.then((values) => {
                if (currentNodeAtReloadCalling?.id === currentNodeRef.current?.id) {
                    mapEquipments.updateSubstations(mapEquipments.checkAndGetValues(values), isFullReload);
                }
            });
            updatedLines.then((values) => {
                if (checkNodeConsistency(currentNodeAtReloadCalling)) {
                    mapEquipments.updateLines(mapEquipments.checkAndGetValues(values), isFullReload);
                    const lines: MapLineWithType[] = values.map((line) => ({
                        ...line,
                        equipmentType: EQUIPMENT_TYPES.LINE,
                    }));
                    setUpdatedLines((oldUpdatedLines) =>
                        isFullReload ? [] : mergeByIdKeepOrder(oldUpdatedLines, lines)
                    );
                }
            });
            updatedTieLines.then((values) => {
                if (checkNodeConsistency(currentNodeAtReloadCalling)) {
                    mapEquipments.updateTieLines(mapEquipments.checkAndGetValues(values), isFullReload);
                    const tieLines: MapTieLineWithType[] = values.map((tieLine) => ({
                        ...tieLine,
                        equipmentType: EQUIPMENT_TYPES.TIE_LINE,
                    }));
                    setUpdatedTieLines((oldUpdatedTieLines) =>
                        isFullReload ? [] : mergeByIdKeepOrder(oldUpdatedTieLines, tieLines)
                    );
                }
            });
            updatedHvdcLines.then((values) => {
                if (checkNodeConsistency(currentNodeAtReloadCalling)) {
                    mapEquipments.updateHvdcLines(mapEquipments.checkAndGetValues(values), isFullReload);
                    const hvdcLines: MapHvdcLineWithType[] = values.map((hvdcLine) => ({
                        ...hvdcLine,
                        equipmentType: EQUIPMENT_TYPES.HVDC_LINE,
                    }));
                    setUpdatedHvdcLines((oldUpdatedHvdcLines) =>
                        isFullReload ? [] : mergeByIdKeepOrder(oldUpdatedHvdcLines, hvdcLines)
                    );
                }
            });
            return Promise.all([updatedSubstations, updatedLines, updatedTieLines, updatedHvdcLines]).finally(() => {
                if (isFullReload) {
                    handleFilteredNominalVoltagesChange(mapEquipments.getNominalVoltages());
                }
            });
        },
        [currentNode, handleFilteredNominalVoltagesChange, currentRootNetworkUuid, mapEquipments, studyUuid]
    );

    const updateMapEquipments = useCallback(
        (currentNodeAtReloadCalling: CurrentTreeNode | null) => {
            const mapEquipmentsTypes = [
                EquipmentType.SUBSTATION,
                EquipmentType.LINE,
                EquipmentType.TIE_LINE,
                EquipmentType.HVDC_LINE,
            ];
            const impactedMapEquipmentTypes = impactedElementTypes?.filter((type: string) => {
                return mapEquipmentsTypes.includes(type as EquipmentType);
            });
            const hasDeletedMapEquipments = deletedEquipments?.some((d) =>
                mapEquipmentsTypes.includes(d.equipmentType as unknown as EquipmentType)
            );
            const isMapCollectionImpact = impactedMapEquipmentTypes?.length > 0 || hasDeletedMapEquipments;
            const hasSubstationsImpacted = impactedSubstationsIds?.length > 0;

            // @TODO restore this optimization after refactoring
            // to avoid map reload when the impacts on network don't concern
            // map elements (lines, substations...)
            // if (!isMapCollectionImpact && !hasSubstationsImpacted) {
            //     dispatch(setReloadMapNeeded(false));
            //     return Promise.reject();
            // }
            console.info('Update map equipments');

            const updatedSubstationsToSend =
                !isMapCollectionImpact && hasSubstationsImpacted ? impactedSubstationsIds : undefined;

            dispatch(setReloadMapNeeded(false));
            resetImpactedElementTypes();
            resetImpactedSubstationsIds();
            resetDeletedEquipments();
            return reloadMapEquipments(currentNodeAtReloadCalling, updatedSubstationsToSend).catch((error) =>
                snackWithFallback(snackError, error)
            );
        },
        [
            impactedElementTypes,
            deletedEquipments,
            impactedSubstationsIds,
            dispatch,
            resetImpactedElementTypes,
            resetImpactedSubstationsIds,
            resetDeletedEquipments,
            reloadMapEquipments,
            snackError,
        ]
    );

    const updateMapEquipmentsAndGeoData = useCallback(() => {
        const currentNodeAtReloadCalling = currentNodeRef.current;
        if (!isNodeBuilt(currentNode) || !studyUuid || !mapEquipments) {
            dispatch(setReloadMapNeeded(false));
            return;
        }
        dispatch(setMapDataLoading(true));
        updateMapEquipments(currentNodeAtReloadCalling).then(() => {
            if (checkNodeConsistency(currentNodeAtReloadCalling)) {
                loadGeoData();
            } else {
                // Do not set MapDataLoading redux state to false in the finnaly clause here
                // loadGeoData will do it later in the process avoiding flickering
                dispatch(setMapDataLoading(false));
            }
        });
    }, [currentNode, dispatch, loadGeoData, mapEquipments, studyUuid, updateMapEquipments]);

    const loadflowResultNotification = useCallback(
        (event: MessageEvent<string>) => {
            if (!isInitialized) {
                return;
            }
            const eventData = parseEventData<CommonStudyEventData>(event);
            if (eventData && isLoadflowResultNotification(eventData)) {
                const rootNetworkUuidFromNotification = eventData.headers.rootNetworkUuid;
                const nodeUuidFromNotification = eventData.headers.node;
                if (
                    rootNetworkUuidFromNotification === currentRootNetworkUuid &&
                    nodeUuidFromNotification === currentNode?.id
                ) {
                    // The following line will proc a map update in auto mode
                    // or show the button to refresh the map in manual mode
                    dispatch(setReloadMapNeeded(true));
                }
            }
        },
        [currentRootNetworkUuid, currentNode?.id, dispatch, isInitialized]
    );

    const rootNetworkModifiedNotification = useCallback(
        (event: MessageEvent<string>) => {
            if (!isInitialized) {
                return;
            }
            const eventData = parseEventData<CommonStudyEventData>(event);
            if (eventData && isRootNetworksUpdatedNotification(eventData)) {
                const rootNetworkUuidsFromNotification = eventData.headers.rootNetworkUuids;
                if (rootNetworkUuidsFromNotification.includes(currentRootNetworkUuid)) {
                    setIsInitialized(false);
                    setIsRootNodeGeoDataLoaded(false);
                    dispatch(resetMapEquipment());
                }
            }
        },
        [currentRootNetworkUuid, dispatch, isInitialized]
    );

    useNotificationsListener(NotificationsUrlKeys.STUDY, {
        listenerCallbackMessage: loadflowResultNotification,
    });
    useNotificationsListener(NotificationsUrlKeys.STUDY, {
        listenerCallbackMessage: rootNetworkModifiedNotification,
    });

    useEffect(() => {
        if (!mapEquipments || refIsMapManualRefreshEnabled.current) {
            return;
        }
        if (deletedEquipments?.length > 0 && mapEquipments) {
            deletedEquipments.forEach((deletedEquipment) =>
                mapEquipments.removeEquipment(deletedEquipment?.equipmentType, deletedEquipment?.equipmentId)
            );
            resetDeletedEquipments();
        }
    }, [deletedEquipments, mapEquipments, resetDeletedEquipments]);

    useEffect(() => {
        let previousCurrentNode = currentNodeRef.current;
        currentNodeRef.current = currentNode;
        let previousCurrentRootNetworkUuid = currentRootNetworkUuidRef.current;
        currentRootNetworkUuidRef.current = currentRootNetworkUuid;
        // as long as rootNodeId is not set, we don't fetch any geodata
        if (!rootNodeId) {
            return;
        }
        // when root network has just been changed, we reset map equipment and geo data, they will be loaded as if we were opening a new study
        // DO NOT BREAK AT FIRST LOADING (previousCurrentRootNetworkUuid=null)
        if (previousCurrentRootNetworkUuid && previousCurrentRootNetworkUuid !== currentRootNetworkUuid) {
            setIsInitialized(false);
            setIsRootNodeGeoDataLoaded(false);
            dispatch(resetMapEquipment());
            return;
        }
        if (disabled) {
            return;
        }
        // if only renaming, do not reload geo data
        if (isNodeEdited(previousCurrentNode, currentNode)) {
            return;
        }
        // when switching of root network, networkModificationTree takes some time to load
        // we need to wait for the request to respond to load data, in order to have up to date nodes build status
        if (!isNetworkModificationTreeUpToDate) {
            return;
        }
        // Hack to avoid reload Geo Data when switching display mode to TREE then back to MAP or HYBRID
        if (freezeMapUpdates) {
            return;
        }
        // Check if map update is needed globally
        if (!reloadMapNeeded) {
            return;
        }
        if (refIsMapManualRefreshEnabled.current && !firstRendering) {
            return; // everything will be done when clicking on the refresh button
        }
        setFirstRendering(false);
        if (!isMapEquipmentsInitialized) {
            // load default node map equipments
            loadMapEquipments();
        }
        if (!isRootNodeGeoDataLoaded) {
            // load root node geodata
            loadRootNodeGeoData();
        }
        // auto reload
        // We need to call it even if isReactFlowRootNodeData(currentNode) === true because it removes
        // map equipments presents in other nodes.
        updateMapEquipmentsAndGeoData();
        // Note: studyUuid and dispatch don't change
    }, [
        rootNodeId,
        disabled,
        studyUuid,
        currentNode,
        currentRootNetworkUuid,
        loadMapEquipments,
        dispatch,
        updateMapEquipmentsAndGeoData,
        loadRootNodeGeoData,
        isNetworkModificationTreeUpToDate,
        isRootNodeGeoDataLoaded,
        isMapEquipmentsInitialized,
        reloadMapNeeded,
        freezeMapUpdates,
        firstRendering,
    ]);

    useEffect(() => {
        // when root node geodata are loaded, we fetch current node missing geo-data
        // we check if equipments are done initializing because they are checked to fetch accurate missing geo data
        if (isRootNodeGeoDataLoaded && isMapEquipmentsInitialized && !isInitialized) {
            // when root networks are changed, mapEquipments are recreated. when they are done recreating, the map is zoomed around the new network
            if (mapEquipments) {
                handleFilteredNominalVoltagesChange(mapEquipments.getNominalVoltages());
            }
            if (currentNodeRef.current && !isReactFlowRootNodeData(currentNodeRef.current)) {
                dispatch(setMapDataLoading(true));
                loadMissingGeoData().finally(() => {
                    dispatch(setMapDataLoading(false));
                });
            }
            setIsInitialized(true);
        }
    }, [
        handleFilteredNominalVoltagesChange,
        mapEquipments,
        isRootNodeGeoDataLoaded,
        isMapEquipmentsInitialized,
        isInitialized,
        loadMissingGeoData,
        dispatch,
    ]);

    // Reload geo data (if necessary) when we switch on full path
    useEffect(() => {
        const prevLineFullPath = lineFullPathRef.current;
        lineFullPathRef.current = lineFullPath ?? null;
        if (isInitialized && lineFullPath && !prevLineFullPath) {
            loadGeoData();
        }
    }, [isInitialized, lineFullPath, loadGeoData, currentRootNetworkUuid]);

    const choiceVoltageLevelsSubstation = choiceVoltageLevelsSubstationId
        ? mapEquipments?.getSubstation(choiceVoltageLevelsSubstationId)
        : null;

    const showEquipmentMenu = (
        equipment: BaseEquipment,
        x: number,
        y: number,
        equipmentType: EquipmentType,
        equipmentSubtype: ExtendedEquipmentType | null,
        isInDrawingMode: boolean
    ) => {
        // don't display the equipment menu in drawing mode.
        if (!isInDrawingMode) {
            openEquipmentMenu(equipment, x, y, equipmentType, equipmentSubtype);
        }
    };

    function renderVoltageLevelChoice() {
        return (
            <VoltageLevelChoice
                handleClose={closeChoiceVoltageLevelMenu}
                onClickHandler={choiceVoltageLevel}
                substation={choiceVoltageLevelsSubstation}
                position={[position[0], position[1]]}
            />
        );
    }

    const loadMapManually = useCallback(() => {
        if (!isMapEquipmentsInitialized) {
            // load default node map equipments
            loadMapEquipments();
        }
        if (!isRootNodeGeoDataLoaded) {
            // load root node geodata
            loadRootNodeGeoData();
        }
        if (isInitialized) {
            // We need to call it even if isReactFlowRootNodeData(currentNode) === true because it removes
            // map equipments presents in other nodes.
            updateMapEquipmentsAndGeoData();
        }
    }, [
        isInitialized,
        isMapEquipmentsInitialized,
        isRootNodeGeoDataLoaded,
        loadMapEquipments,
        loadRootNodeGeoData,
        updateMapEquipmentsAndGeoData,
    ]);

    const renderLinePopover = useCallback<NonNullable<NetworkMapProps['renderPopover']>>(
        (elementId, ref) => {
            return (
                <GenericEquipmentPopover
                    studyUuid={studyUuid}
                    anchorEl={ref.current}
                    equipmentId={elementId}
                    equipmentType={EquipmentType.LINE}
                    loadFlowStatus={loadFlowStatus}
                    anchorPosition={undefined}
                >
                    {(equipmentInfos: GenericEquipmentInfos) => (
                        <GenericPopoverContent
                            equipmentInfos={equipmentInfos}
                            loadFlowStatus={loadFlowStatus}
                            equipmentType={EquipmentType.LINE}
                        />
                    )}
                </GenericEquipmentPopover>
            );
        },
        [loadFlowStatus, studyUuid]
    );
    const leaveDrawingMode = useCallback(() => {
        // clear the user drawing and go back to simple select.
        networkMapRef.current?.getMapDrawer().deleteAll();
        // we need to reset the drawing mode so the draw button can be used again to draw a new feature
        networkMapRef.current?.getMapDrawer().changeMode(DRAW_MODES.SIMPLE_SELECT);
        isInDrawingMode.setFalse();
        setShouldOpenSelectionCreationPanel(false);
    }, [isInDrawingMode]);

    const handleDrawingModeChange = useCallback(
        (active: DRAW_MODES) => {
            const all = networkMapRef.current?.getMapDrawer()?.getAll();
            if (all === undefined) {
                return;
            } // map is not initialized yet

            const features = all?.features?.[0];
            const coordinates = features?.geometry?.coordinates;
            const isPolygonDrawn = coordinates?.[0]?.length > 3;

            // first click on draw button, the polygon is not drawn yet, and the user want to draw
            if (active === DRAW_MODES.DRAW_POLYGON && isPolygonDrawn === false) {
                if (!isInDrawingMode.value) {
                    isInDrawingMode.setTrue();
                }
            }
            // the second click leaves drawing mode
            else if (active === DRAW_MODES.DRAW_POLYGON && isPolygonDrawn === true) {
                leaveDrawingMode();
            } else if (active === DRAW_MODES.SIMPLE_SELECT && !isPolygonDrawn) {
                leaveDrawingMode();
            }
        },
        [isInDrawingMode, leaveDrawingMode]
    );

    const handleOpenVoltageLevel = useCallback(
        (vlId: string) => {
            // don't open the sld if the drawing mode is activated
            if (!isInDrawingMode.value) {
                openSLD({ equipmentId: vlId, panelType: PanelType.SLD_VOLTAGE_LEVEL });
            }
        },
        [openSLD, isInDrawingMode]
    );

    const getHvdcExtendedEquipmentType = (hvdcType: string): ExtendedEquipmentType | null => {
        if (hvdcType === HvdcType.VSC) {
            return ExtendedEquipmentType.HVDC_LINE_VSC;
        } else if (hvdcType === HvdcType.LCC) {
            return ExtendedEquipmentType.HVDC_LINE_LCC;
        } else {
            return null;
        }
    };

    const getNetworkMapColor = useCallback(
        (voltageValue: number): Color => {
            return getBaseVoltageNetworkMapColor(getBaseVoltageInterval(voltageValue)) as Color;
        },
        [getBaseVoltageInterval]
    );

    const [initialViewPort] = useState(() => getMapPanelLocalState(studyUuid, workspaceId, panelId)?.viewport ?? null);

    const saveViewPortToLocalStorage = useCallback(() => {
        if (isInitialized) {
            const viewState = networkMapRef.current?.getCurrentViewState();
            if (viewState) {
                const viewport = { x: viewState.center.lng, y: viewState.center.lat, zoom: viewState.zoom };
                saveMapPanelLocalState(studyUuid, workspaceId, panelId, { viewport });
            }
        }
    }, [isInitialized, panelId, studyUuid, workspaceId]);

    useLayoutEffect(() => {
        // Save viewport on workspace switch
        globalThis.addEventListener('workspace:switchWorkspace', saveViewPortToLocalStorage);
        // Save viewport on page close/refresh
        globalThis.addEventListener('beforeunload', saveViewPortToLocalStorage);
        return () => {
            globalThis.removeEventListener('workspace:switchWorkspace', saveViewPortToLocalStorage);
            globalThis.removeEventListener('beforeunload', saveViewPortToLocalStorage);
            // Save viewport on unmount, layout effect so the map ref is still set (node not built, fetch error...), unless the panel was closed
            if (selectPanel(store.getState(), panelId)) {
                saveViewPortToLocalStorage();
            }
        };
    }, [saveViewPortToLocalStorage, panelId]);

    const renderMap = () => (
        <>
            <Box
                sx={{
                    position: 'absolute',
                    width: shouldOpenSelectionCreationPanel ? '80%' : '100%',
                    height: '100%',
                    '& .mapbox-gl-draw_polygon': {
                        // To override the bg-color of the draw button when we enter in draw mode
                        backgroundColor: isInDrawingMode.value ? 'lightblue !important' : 'inherit',
                        borderRadius: '4px !important',
                    },
                    // we hide trash control button because it is only useful if we allow drawing multiple features
                    // but in our case, we only allow drawing one feature at a time
                    '& .mapbox-gl-draw_trash': {
                        display: 'none',
                    },
                }}
            >
                <NetworkMap
                    ref={networkMapRef}
                    mapEquipments={mapEquipments}
                    geoData={geoData}
                    updatedLines={[...(updatedLines ?? []), ...(updatedTieLines ?? []), ...(updatedHvdcLines ?? [])]}
                    displayOverlayLoader={!basicDataReady && mapDataLoading}
                    filteredNominalVoltages={filteredNominalVoltages}
                    labelsZoomThreshold={LABELS_ZOOM_THRESHOLD}
                    arrowsZoomThreshold={ARROWS_ZOOM_THRESHOLD}
                    lineFullPath={lineFullPath}
                    lineParallelPath={lineParallelPath}
                    lineFlowMode={lineFlowMode}
                    useName={useName}
                    visible={true}
                    initialPosition={initialViewPort ? [initialViewPort.x, initialViewPort.y] : undefined}
                    initialZoom={initialViewPort?.zoom}
                    enablePitchAndRotate={false}
                    disabled={disabled}
                    onSubstationClick={handleOpenVoltageLevel}
                    onSubstationClickChooseVoltageLevel={chooseVoltageLevelForSubstation}
                    onSubstationMenuClick={(equipment: MapSubstation, x: number, y: number) =>
                        showEquipmentMenu(
                            equipment as unknown as BaseEquipment,
                            x,
                            y,
                            EquipmentType.SUBSTATION,
                            null,
                            isInDrawingMode.value
                        )
                    }
                    onLineMenuClick={(equipment: MapLine, x: number, y: number) =>
                        showEquipmentMenu(
                            equipment as unknown as BaseEquipment,
                            x,
                            y,
                            EquipmentType.LINE,
                            null,
                            isInDrawingMode.value
                        )
                    }
                    onHvdcLineMenuClick={(equipment: MapHvdcLine, x: number, y: number) =>
                        showEquipmentMenu(
                            equipment as unknown as BaseEquipment,
                            x,
                            y,
                            EquipmentType.HVDC_LINE,
                            getHvdcExtendedEquipmentType(equipment.hvdcType),
                            isInDrawingMode.value
                        )
                    }
                    onVoltageLevelMenuClick={voltageLevelMenuClick}
                    mapBoxToken={mapBoxToken}
                    centerOnSubstation={centerOnSubstation}
                    isManualRefreshBackdropDisplayed={
                        networkVisuParams?.mapParameters.mapManualRefresh && reloadMapNeeded && isNodeBuilt(currentNode)
                    }
                    // only 2 things need this to ensure the map keeps the correct size:
                    // - changing study display mode because it changes the map container size
                    //   programmatically
                    // - changing visible when the map provider is changed in the settings because
                    //   it causes a render with the map container having display:none
                    onManualRefreshClick={loadMapManually}
                    triggerMapResizeOnChange={triggerMapResizeOnChange}
                    renderPopover={renderLinePopover}
                    mapLibrary={networkVisuParams?.mapParameters.mapBaseMap}
                    mapTheme={theme?.palette.mode}
                    areFlowsValid={loadFlowStatus === RunningStatus.SUCCEED}
                    onDrawPolygonModeActive={handleDrawingModeChange}
                    onDrawEvent={(event) => {
                        onDrawEvent(event);
                    }}
                    shouldDisableToolTip={isInDrawingMode.value}
                    getNominalVoltageColor={getNetworkMapColor}
                />
                {mapEquipments && mapEquipments?.substations?.length > 0 && renderNominalVoltageFilter()}
                {renderSearchEquipment()}
            </Box>
            {isInDrawingMode.value && <GuidancePopup onActionClick={leaveDrawingMode} />}
            {shouldOpenSelectionCreationPanel && (
                <Box
                    sx={{
                        position: 'absolute',
                        width: '20%',
                        height: '100%',
                        right: 0,
                    }}
                >
                    <SelectionCreationPanel
                        getEquipments={getEquipments}
                        onCancel={leaveDrawingMode}
                        nominalVoltages={nominalVoltages}
                    />
                </Box>
            )}
        </>
    );

    // Set up filteredNominalVoltages once at map initialization
    // TODO: how do we must manage case where voltages change (like when changing node), as filters are already initialized?
    const nominalVoltagesFromMapEquipments = mapEquipments?.getNominalVoltages();
    useEffect(() => {
        if (
            nominalVoltagesFromMapEquipments !== undefined &&
            nominalVoltagesFromMapEquipments.length > 0 &&
            filteredNominalVoltages === undefined
        ) {
            handleFilteredNominalVoltagesChange(nominalVoltagesFromMapEquipments);
        }
    }, [filteredNominalVoltages, handleFilteredNominalVoltagesChange, nominalVoltagesFromMapEquipments]);

    function renderNominalVoltageFilter() {
        return (
            <Box sx={styles.divNominalVoltageFilter}>
                <NominalVoltageFilter
                    nominalVoltages={nominalVoltagesFromMapEquipments ?? EMPTY_ARRAY}
                    filteredNominalVoltages={filteredNominalVoltages ?? EMPTY_ARRAY}
                    onChange={handleFilteredNominalVoltagesChange}
                    disabled={!basicDataReady || mapDataLoading}
                />
            </Box>
        );
    }

    function renderSearchEquipment() {
        return (
            <Box sx={styles.divSearchIcon}>
                <Tooltip title={<FormattedMessage id="equipment_search/label" />}>
                    <Button
                        color="inherit"
                        sx={styles.searchButton}
                        size="small"
                        onClick={() => setIsDialogSearchOpen(true)}
                        variant="contained"
                    >
                        <Search />
                    </Button>
                </Tooltip>
            </Box>
        );
    }

    const showVoltageLevelDiagram = useCallback(
        // TODO code factorization for displaying a VL via a hook
        (optionInfos: EquipmentInfos) => {
            const isSubstation = optionInfos.type === EquipmentType.SUBSTATION;
            const id = isSubstation ? optionInfos.id : optionInfos.voltageLevelId;

            if (!id) {
                return;
            }
            const panelType = isSubstation ? PanelType.SLD_SUBSTATION : PanelType.SLD_VOLTAGE_LEVEL;
            openSLD({ equipmentId: id, panelType });
        },
        [openSLD]
    );

    return (
        <>
            {disabled && (
                <Box sx={styles.divNodeNotBuiltOverlay}>
                    <AlertCustomMessageNode
                        message={{ descriptor: { id: 'InvalidNode' } }}
                        noMargin
                        style={cardStyles.alertMessage}
                    />
                </Box>
            )}
            <Box sx={styles.divTemporaryGeoDataLoading}>{basicDataReady && mapDataLoading && <LinearProgress />}</Box>
            {renderMap()}
            {!isInDrawingMode.value && (
                <>
                    {renderEquipmentMenu()}
                    {renderModificationDialog()}
                    {renderDeletionDialog()}
                    {renderDynamicSimulationEventDialog()}
                    {choiceVoltageLevelsSubstationId && renderVoltageLevelChoice()}
                </>
            )}
            {studyUuid && (
                <TopBarEquipmentSearchDialog
                    showVoltageLevelDiagram={showVoltageLevelDiagram}
                    isDialogSearchOpen={isDialogSearchOpen}
                    setIsDialogSearchOpen={setIsDialogSearchOpen}
                    disableKeyboardShortcut={true}
                />
            )}
        </>
    );
});

export default NetworkMapPanel;
