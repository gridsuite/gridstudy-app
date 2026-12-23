/**
 * Copyright (c) 2021, RTE (http://www.rte-france.com)
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

import {
    ArrowsInputIcon,
    ComposedModificationMetadata,
    createRootNetworksColumns,
    ElementType,
    EquipmentType,
    ErrorMessage,
    fetchNetworkModification,
    IElementCreationDialog,
    IElementUpdateDialog,
    isCompositeModification,
    isReferenceModification,
    MAX_COMPOSITE_NESTING_DEPTH,
    MODIFICATION_TYPES,
    MenuSection,
    MenuDefinitionSubItem,
    MenuDefinitionWithoutSubItem,
    ModificationMoveInfos,
    ModificationType,
    moveModifications,
    NetworkModificationsMenu,
    NetworkModificationMetadata,
    NetworkModificationsTable,
    NotificationsUrlKeys,
    removeNullFields,
    setModificationActivation,
    setModificationNameAndDescription,
    snackWithFallback,
    TabularModificationType,
    unshareNetworkModification,
    updateElement,
    updateModificationApplicabilityByRootNetwork,
    useNotificationsListener,
    usePrevious,
    useSnackMessage,
} from '@gridsuite/commons-ui';
import { useSnackPasteForbiddenByShared } from 'hooks/use-snack-forbidden-by-shared';
import AddIcon from '@mui/icons-material/Add';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import ContentCutIcon from '@mui/icons-material/ContentCut';
import ContentPasteIcon from '@mui/icons-material/ContentPaste';
import DeleteIcon from '@mui/icons-material/Delete';
import SaveIcon from '@mui/icons-material/Save';
import { Alert, Box, Divider, Toolbar, Tooltip } from '@mui/material';
import IconButton from '@mui/material/IconButton';
import { useForkRef } from '@mui/material/utils';

import BatteryCreationDialog from 'components/dialogs/network-modifications/battery/creation/battery-creation-dialog';
import BatteryModificationDialog from 'components/dialogs/network-modifications/battery/modification/battery-modification-dialog';
import DeleteAttachingLineDialog from 'components/dialogs/network-modifications/delete-attaching-line/delete-attaching-line-dialog';
import DeleteVoltageLevelOnLineDialog from 'components/dialogs/network-modifications/delete-voltage-level-on-line/delete-voltage-level-on-line-dialog';
import EquipmentDeletionDialog, {
    EquipmentDeletionDtoWithId,
} from 'components/dialogs/network-modifications/equipment-deletion/equipment-deletion-dialog';
import GenerationDispatchDialog from 'components/dialogs/network-modifications/generation-dispatch/generation-dispatch-dialog';
import GeneratorScalingDialog from 'components/dialogs/network-modifications/generator-scaling/generator-scaling-dialog';
import GeneratorCreationDialog from 'components/dialogs/network-modifications/generator/creation/generator-creation-dialog';
import GeneratorModificationDialog from 'components/dialogs/network-modifications/generator/modification/generator-modification-dialog';
import LineAttachToVoltageLevelDialog from 'components/dialogs/network-modifications/line-attach-to-voltage-level/line-attach-to-voltage-level-dialog';
import LineSplitWithVoltageLevelDialog from 'components/dialogs/network-modifications/line-split-with-voltage-level/line-split-with-voltage-level-dialog';
import LineCreationDialog from 'components/dialogs/network-modifications/line/creation/line-creation-dialog';
import LineModificationDialog from 'components/dialogs/network-modifications/line/modification/line-modification-dialog';
import LinesAttachToSplitLinesDialog from 'components/dialogs/network-modifications/lines-attach-to-split-lines/lines-attach-to-split-lines-dialog';
import LoadScalingDialog from 'components/dialogs/network-modifications/load-scaling/load-scaling-dialog';
import { LoadCreationDialog } from '../../../dialogs/network-modifications/load/creation/load-creation-dialog';
import LoadModificationDialog from 'components/dialogs/network-modifications/load/modification/load-modification-dialog';
import ShuntCompensatorCreationDialog from 'components/dialogs/network-modifications/shunt-compensator/creation/shunt-compensator-creation-dialog';
import ShuntCompensatorModificationDialog from 'components/dialogs/network-modifications/shunt-compensator/modification/shunt-compensator-modification-dialog';
import SubstationCreationDialog from 'components/dialogs/network-modifications/substation/creation/substation-creation-dialog';
import SubstationModificationDialog from 'components/dialogs/network-modifications/substation/modification/substation-modification-dialog';
import { TabularDialog } from 'components/dialogs/network-modifications/tabular/tabular-dialog';
import TwoWindingsTransformerCreationDialog from 'components/dialogs/network-modifications/two-windings-transformer/creation/two-windings-transformer-creation-dialog';
import VoltageInitModificationDialog from 'components/dialogs/network-modifications/voltage-init-modification/voltage-init-modification-dialog';
import VoltageLevelCreationDialog from 'components/dialogs/network-modifications/voltage-level/creation/voltage-level-creation-dialog';
import VoltageLevelModificationDialog from 'components/dialogs/network-modifications/voltage-level/modification/voltage-level-modification-dialog';
import VscCreationDialog from 'components/dialogs/network-modifications/hvdc-line/vsc/creation/vsc-creation-dialog';
import VscModificationDialog from 'components/dialogs/network-modifications/hvdc-line/vsc/modification/vsc-modification-dialog';
import { type RefObject, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { type Options as HotkeyOptions, useHotkeys } from 'react-hotkeys-hook';
import { FormattedMessage } from 'react-intl';
import { useDispatch, useSelector } from 'react-redux';
import { setHighlightModification } from '../../../../redux/actions';
import TwoWindingsTransformerModificationDialog from '../../../dialogs/network-modifications/two-windings-transformer/modification/two-windings-transformer-modification-dialog';
import {
    useIsBuildBlocked,
    useIsEditBlocked,
    useIsNodeUpdating,
} from 'components/node-activity/hooks/use-node-activity';

import { FileUpload, RestoreFromTrash } from '@mui/icons-material';

import ImportModificationDialog from '../../../dialogs/import-composite/import-modification-dialog';
import RestoreModificationDialog from 'components/dialogs/restore-modification-dialog';
import type { UUID } from 'node:crypto';
import { AppState } from 'redux/reducer.type';
import {
    createCompositeModifications,
    shareCompositeModification,
    updateCompositeModifications,
} from '../../../../services/explore';
import {
    assembleModificationsIntoComposite,
    fetchNetworkModifications,
    stashModifications,
} from '../../../../services/study/network-modifications';
import {
    ModificationMoveOrCopyInfos,
    NetworkModificationCopyInfos,
    NetworkModificationCopyType,
    NetworkModificationData,
} from './network-modification.type';
import StaticVarCompensatorCreationDialog from '../../../dialogs/network-modifications/static-var-compensator/creation/static-var-compensator-creation-dialog';
import StaticVarCompensatorModificationDialog from '../../../dialogs/network-modifications/static-var-compensator/modification/static-var-compensator-modification-dialog';
import ModificationByAssignmentDialog from '../../../dialogs/network-modifications/by-filter/by-assignment/modification-by-assignment-dialog';
import ModificationByFormulaDialog from '../../../dialogs/network-modifications/by-filter/by-formula/modification-by-formula-dialog';
import ByFilterDeletionDialog from '../../../dialogs/network-modifications/by-filter/by-filter-deletion/by-filter-deletion-dialog';
import { LccCreationDialog } from '../../../dialogs/network-modifications/hvdc-line/lcc/creation/lcc-creation-dialog';
import { styles } from './network-modification-node-editor-utils';
import SaveNetworkModificationsDialog from './save-network-modifications-dialog';
import {
    CommonStudyEventData,
    isModificationsDeleteFinishedNotification,
    isModificationsUpdateFinishedNotification,
    isNodeDeletedNotification,
    isSharedElementUpdateNotification,
    isRootNetworksUpdatedNotification,
    parseEventData,
} from 'types/notification-types';
import { LccModificationDialog } from '../../../dialogs/network-modifications/hvdc-line/lcc/modification/lcc-modification-dialog';
import VoltageLevelTopologyModificationDialog from '../../../dialogs/network-modifications/voltage-level/topology-modification/voltage-level-topology-modification-dialog';
import CreateCouplingDeviceDialog from '../../../dialogs/network-modifications/coupling-device/modification/create-coupling-device-dialog';
import { BalancesAdjustmentDialog } from '../../../dialogs/network-modifications/balances-adjustment/balances-adjustment-dialog';
import { NetworkReductionDialog } from '../../../dialogs/network-modifications/network-reduction/network-reduction-dialog';
import CreateVoltageLevelTopologyDialog from '../../../dialogs/network-modifications/voltage-level/topology-creation/create-voltage-level-topology-dialog';
import { NodeType } from 'components/graph/tree-node.type';
import { BuildButton } from 'components/graph/nodes/build-button';
import { LimitSetsModificationDialog } from '../../../dialogs/network-modifications/limit-sets/limit-sets-modification-dialog';
import CreateVoltageLevelSectionDialog from '../../../dialogs/network-modifications/voltage-level/section/create-voltage-level-section-dialog';
import MoveVoltageLevelFeederBaysDialog from '../../../dialogs/network-modifications/voltage-level/move-feeder-bays/move-voltage-level-feeder-bays-dialog';
import { useCopiedNetworkModifications } from 'hooks/copy-paste/use-copied-network-modifications';
import { FetchStatus } from '../../../../services/utils.type';
import { createBaseColumns } from './network-modification-table/createColumns';
import { ColumnDef } from '@tanstack/react-table';
import { copyModifications } from '../../../../services/study';

const nonEditableModificationTypes = new Set([
    'EQUIPMENT_ATTRIBUTE_MODIFICATION',
    'GROOVY_SCRIPT',
    'OPERATING_STATUS_MODIFICATION',
    'COMPOSITE_MODIFICATION',
    'MODIFICATION_REFERENCE',
]);

const isEditableModification = (modif: NetworkModificationMetadata) => {
    if (!modif) {
        return false;
    }
    return !nonEditableModificationTypes.has(modif.type);
};

const isTextInput = (target: EventTarget | null) => target instanceof HTMLInputElement && target.type !== 'checkbox';

const hotkeyOptions: HotkeyOptions = {
    enableOnFormTags: ['input'],
    ignoreEventWhen: ({ target, repeat }) =>
        // a held key must not trigger several server requests
        repeat ||
        // inputs are ignored except when this is a checkbox ie what the user will click before cutting/copying/deleting
        isTextInput(target) ||
        // if some text is selected, the text is copied/cut/deleted, not the modifications
        Boolean(window.getSelection()?.toString()),
    preventDefault: true,
};

const pasteHotkeyOptions: HotkeyOptions = {
    ...hotkeyOptions,
    ignoreEventWhen: ({ target, repeat }) => repeat || isTextInput(target),
};

const isCompositeOrSharedComposite = (modification: NetworkModificationMetadata) =>
    isCompositeModification(modification) || isCompositeModification(modification.referencedInfos);

interface NetworkModificationNodeEditorProps {
    hotkeyContainerRef: RefObject<HTMLDivElement | null>;
}

const NetworkModificationNodeEditor = ({ hotkeyContainerRef }: NetworkModificationNodeEditorProps) => {
    const studyUuid = useSelector((state: AppState) => state.studyUuid);
    const rootNetworks = useSelector((state: AppState) => state.rootNetworks);
    const createdRootNetworks = rootNetworks.filter((rn) => !rn.isCreating);
    // modifications need to reload once root network is fully created (not in "isCreating" state) in order to fetch its applicability
    const createdRootNetworksLength = createdRootNetworks.length;
    const createdRootNetworksPreviousLength = usePrevious(createdRootNetworks.length);
    const { snackInfo, snackError } = useSnackMessage();
    const snackPasteForbiddenByShared = useSnackPasteForbiddenByShared();
    const [modifications, setModifications] = useState<NetworkModificationMetadata[]>([]);
    const [saveInProgress, setSaveInProgress] = useState(false);
    const [modificationsToRestore, setModificationsToRestore] = useState<NetworkModificationMetadata[]>([]);
    const currentNode = useSelector((state: AppState) => state.currentTreeNode);
    const isRootNode = currentNode?.type === NodeType.ROOT;
    const currentRootNetworkUuid = useSelector((state: AppState) => state.currentRootNetworkUuid);
    const isMonoRootStudy = useSelector((state: AppState) => state.isMonoRootStudy);

    const currentNodeIdRef = useRef<UUID>(null); // initial empty to get first update

    const [selectedNetworkModifications, setSelectedNetworkModifications] = useState<ComposedModificationMetadata[]>(
        []
    );

    const [isDragging, setIsDragging] = useState(false);
    const [isAssemblyDepthExceeded, setIsAssemblyDepthExceeded] = useState(false);

    // Whether the current selection reaches inside a shared modification the user can't write into.
    const [selectionContainsLockedModification, setSelectionContainsLockedModification] = useState(false);

    const [editDialogOpen, setEditDialogOpen] = useState<string | undefined>(undefined);
    const [editData, setEditData] = useState<NetworkModificationData | undefined>(undefined);
    const [editDataFetchStatus, setEditDataFetchStatus] = useState<FetchStatus>(FetchStatus.IDLE);
    const [restoreDialogOpen, setRestoreDialogOpen] = useState(false);
    const [importDialogOpen, setImportDialogOpen] = useState(false);
    const [createCompositeModificationDialogOpen, setCreateCompositeModificationDialogOpen] = useState(false);
    const dispatch = useDispatch();
    const [isFetchingModifications, setIsFetchingModifications] = useState(false);
    const [compositeToExpand, setCompositeToExpand] = useState<UUID | null>(null);
    const [modificationToEdit, setModificationToEdit] = useState<ComposedModificationMetadata | undefined>(undefined);
    const isUpdate = modificationToEdit !== undefined;
    const isReadOnly = modificationToEdit?.childFromReadOnlyShared ?? false;
    const buttonAddRef = useRef<HTMLButtonElement>(null);
    const [modificationUuidsToReset, setModificationUuidsToReset] = useState<UUID[]>([]);
    const [modificationToEditLabel, setModificationToEditLabel] = useState<UUID | null>(null);
    const highlightedModificationUuid = useSelector((state: AppState) => state.highlightedModificationUuid);

    const {
        networkModificationsToCopy,
        copyInfos,
        copyNetworkModifications,
        cutNetworkModifications,
        cleanClipboard,
        cleanOtherTabsClipboard,
    } = useCopiedNetworkModifications();

    const copyInfosRef = useRef<NetworkModificationCopyInfos | null>(null);
    copyInfosRef.current = copyInfos;

    useEffect(() => {
        //If the tab is closed we want to invalidate the copy on all tabs because we won't able to track the node modification
        window.addEventListener('beforeunload', () => {
            cleanOtherTabsClipboard('copiedModificationsInvalidationMsgFromStudyClosure');
        });
    }, [cleanOtherTabsClipboard]);
    // TODO this is not complete.
    // We should clean Clipboard on notifications when another user edit
    // a modification on a public study which is in the clipboard.
    // We don't have precision on notifications to do this for now.
    const handleValidatedDialog = () => {
        if (editData?.uuid && networkModificationsToCopy.some((m) => m.uuid === editData?.uuid)) {
            cleanClipboard();
        }
    };

    const handleCloseDialog = () => {
        setEditDialogOpen(undefined);
        setEditData(undefined);
        setModificationToEdit(undefined);
    };

    function withDefaultParams(Dialog: React.FC<any>) {
        return (
            <Dialog
                onClose={handleCloseDialog}
                onValidated={handleValidatedDialog}
                currentNode={currentNode}
                studyUuid={studyUuid}
                currentRootNetworkUuid={currentRootNetworkUuid}
                editData={editData}
                isUpdate={isUpdate}
                isReadOnly={isReadOnly}
                editDataFetchStatus={editDataFetchStatus}
                exportCsvResetKey={`${studyUuid}-${currentNode?.id}-${currentRootNetworkUuid}`}
            />
        );
    }

    function tabularDialogWithDefaultParams(Dialog: React.FC<any>, dialogMode: TabularModificationType) {
        return (
            <Dialog
                onClose={handleCloseDialog}
                onValidated={handleValidatedDialog}
                currentNode={currentNode}
                studyUuid={studyUuid}
                currentRootNetworkUuid={currentRootNetworkUuid}
                editData={editData}
                isUpdate={isUpdate}
                isReadOnly={isReadOnly}
                editDataFetchStatus={editDataFetchStatus}
                dialogMode={dialogMode}
            />
        );
    }

    function equipmentDeletionDialogWithDefaultParams(equipmentType: EquipmentType) {
        if (currentNode && studyUuid && currentRootNetworkUuid) {
            return (
                <EquipmentDeletionDialog
                    onClose={handleCloseDialog}
                    onValidated={handleValidatedDialog}
                    currentNode={currentNode}
                    studyUuid={studyUuid}
                    currentRootNetworkUuid={currentRootNetworkUuid}
                    editData={editData as EquipmentDeletionDtoWithId}
                    isUpdate={isUpdate}
                    isReadOnly={isReadOnly}
                    editDataFetchStatus={editDataFetchStatus}
                    equipmentType={equipmentType}
                />
            );
        } else {
            return <></>;
        }
    }

    const equipmentDeletionSubItems = (equipmentType: EquipmentType) => {
        return {
            // We have a single deletion modification type, but we have a deletion menu item ID per equipment type
            // (because we want to preset the equipment type in creation case)
            id: equipmentType + '_DELETION_MENU_ITEM',
            label: 'menu.delete',
            action: () => equipmentDeletionDialogWithDefaultParams(equipmentType),
        };
    };

    const menuDefinition: MenuSection[] = [
        {
            id: 'SubstationVoltageLevelModifications',
            items: [
                {
                    id: 'SUBSTATION',
                    label: 'SUBSTATION',
                    subItems: [
                        {
                            id: MODIFICATION_TYPES.SUBSTATION_CREATION.type,
                            label: 'menu.create',
                            action: () => withDefaultParams(SubstationCreationDialog),
                        },
                        {
                            id: MODIFICATION_TYPES.SUBSTATION_MODIFICATION.type,
                            label: 'menu.modify',
                            action: () => withDefaultParams(SubstationModificationDialog),
                        },
                        equipmentDeletionSubItems(EquipmentType.SUBSTATION),
                    ],
                },
                {
                    id: 'VOLTAGE_LEVEL',
                    label: 'VOLTAGE_LEVEL',
                    subItems: [
                        {
                            id: MODIFICATION_TYPES.VOLTAGE_LEVEL_CREATION.type,
                            label: 'menu.create',
                            action: () => withDefaultParams(VoltageLevelCreationDialog),
                        },
                        {
                            id: MODIFICATION_TYPES.VOLTAGE_LEVEL_MODIFICATION.type,
                            label: 'menu.modify.vl.characteristics',
                            action: () => withDefaultParams(VoltageLevelModificationDialog),
                        },
                        {
                            id: MODIFICATION_TYPES.CREATE_VOLTAGE_LEVEL_SECTION.type,
                            label: 'CreateVoltageLevelSection',
                            action: () => withDefaultParams(CreateVoltageLevelSectionDialog),
                        },
                        {
                            id: MODIFICATION_TYPES.CREATE_VOLTAGE_LEVEL_TOPOLOGY.type,
                            label: 'CreateVoltageLevelTopology',
                            action: () => withDefaultParams(CreateVoltageLevelTopologyDialog),
                        },
                        {
                            id: MODIFICATION_TYPES.CREATE_COUPLING_DEVICE.type,
                            label: 'CreateCouplingDevice',
                            action: () => withDefaultParams(CreateCouplingDeviceDialog),
                        },
                        {
                            id: MODIFICATION_TYPES.VOLTAGE_LEVEL_TOPOLOGY_MODIFICATION.type,
                            label: 'menu.modify.vl.topology',
                            action: () => withDefaultParams(VoltageLevelTopologyModificationDialog),
                        },
                        {
                            id: MODIFICATION_TYPES.MOVE_VOLTAGE_LEVEL_FEEDER_BAYS.type,
                            label: 'MoveVoltageLevelFeederBays',
                            action: () => withDefaultParams(MoveVoltageLevelFeederBaysDialog),
                        },
                        equipmentDeletionSubItems(EquipmentType.VOLTAGE_LEVEL),
                    ],
                },
            ],
        },
        {
            id: 'BranchModifications',
            items: [
                {
                    id: 'LINE',
                    label: 'LINE',
                    subItems: [
                        {
                            id: MODIFICATION_TYPES.LINE_CREATION.type,
                            label: 'menu.create',
                            action: () => withDefaultParams(LineCreationDialog),
                        },
                        {
                            id: MODIFICATION_TYPES.LINE_MODIFICATION.type,
                            label: 'menu.modify',
                            action: () => withDefaultParams(LineModificationDialog),
                        },
                        equipmentDeletionSubItems(EquipmentType.LINE),
                    ],
                },
                {
                    id: 'ATTACHING_LINES',
                    label: 'menu.lines.attaching',
                    subItems: [
                        {
                            id: MODIFICATION_TYPES.LINE_ATTACH_TO_VOLTAGE_LEVEL.type,
                            label: 'menu.create',
                            action: () => withDefaultParams(LineAttachToVoltageLevelDialog),
                        },
                        {
                            id: MODIFICATION_TYPES.LINES_ATTACH_TO_SPLIT_LINES.type,
                            label: 'LinesAttachToSplitLines',
                            action: () => withDefaultParams(LinesAttachToSplitLinesDialog),
                        },
                        {
                            id: MODIFICATION_TYPES.DELETE_ATTACHING_LINE.type,
                            label: 'DeleteContingencyList',
                            action: () => withDefaultParams(DeleteAttachingLineDialog),
                        },
                    ],
                },
                {
                    id: 'SPLITTING_LINES',
                    label: 'menu.lines.splitting',
                    subItems: [
                        {
                            id: MODIFICATION_TYPES.LINE_SPLIT_WITH_VOLTAGE_LEVEL.type,
                            label: 'menu.create',
                            action: () => withDefaultParams(LineSplitWithVoltageLevelDialog),
                        },
                        {
                            id: MODIFICATION_TYPES.LINES_ATTACH_TO_SPLIT_LINES.type,
                            label: 'LinesAttachToSplitLines',
                            action: () => withDefaultParams(LinesAttachToSplitLinesDialog),
                        },
                        {
                            id: MODIFICATION_TYPES.DELETE_VOLTAGE_LEVEL_ON_LINE.type,
                            label: 'DeleteContingencyList',
                            action: () => withDefaultParams(DeleteVoltageLevelOnLineDialog),
                        },
                    ],
                },
                {
                    id: 'TWO_WINDINGS_TRANSFORMER',
                    label: 'TWO_WINDINGS_TRANSFORMER',
                    subItems: [
                        {
                            id: MODIFICATION_TYPES.TWO_WINDINGS_TRANSFORMER_CREATION.type,
                            label: 'menu.create',
                            action: () => withDefaultParams(TwoWindingsTransformerCreationDialog),
                        },
                        {
                            id: MODIFICATION_TYPES.TWO_WINDINGS_TRANSFORMER_MODIFICATION.type,
                            label: 'menu.modify',
                            action: () => withDefaultParams(TwoWindingsTransformerModificationDialog),
                        },
                        equipmentDeletionSubItems(EquipmentType.TWO_WINDINGS_TRANSFORMER),
                    ],
                },
                {
                    id: 'VSC',
                    label: 'menu.VSC',
                    subItems: [
                        {
                            id: MODIFICATION_TYPES.VSC_CREATION.type,
                            label: 'menu.create',
                            action: () => withDefaultParams(VscCreationDialog),
                        },
                        {
                            id: MODIFICATION_TYPES.VSC_MODIFICATION.type,
                            label: 'menu.modify',
                            action: () => withDefaultParams(VscModificationDialog),
                        },
                        equipmentDeletionSubItems(EquipmentType.HVDC_LINE),
                    ],
                },
                {
                    id: 'LCC',
                    label: 'menu.LCC',
                    subItems: [
                        {
                            id: MODIFICATION_TYPES.LCC_CREATION.type,
                            label: 'menu.create',
                            action: () => withDefaultParams(LccCreationDialog),
                        },
                        {
                            id: MODIFICATION_TYPES.LCC_MODIFICATION.type,
                            label: 'menu.modify',
                            action: () => withDefaultParams(LccModificationDialog),
                        },
                        equipmentDeletionSubItems(EquipmentType.HVDC_LINE),
                    ],
                },
            ],
        },
        {
            id: 'InjectionsModifications',
            items: [
                {
                    id: 'GENERATOR',
                    label: 'GENERATOR',
                    subItems: [
                        {
                            id: MODIFICATION_TYPES.GENERATOR_CREATION.type,
                            label: 'menu.create',
                            action: () => withDefaultParams(GeneratorCreationDialog),
                        },
                        {
                            id: MODIFICATION_TYPES.GENERATOR_MODIFICATION.type,
                            label: 'menu.modify',
                            action: () => withDefaultParams(GeneratorModificationDialog),
                        },
                        equipmentDeletionSubItems(EquipmentType.GENERATOR),
                    ],
                },
                {
                    id: 'BATTERY',
                    label: 'BATTERY',
                    subItems: [
                        {
                            id: MODIFICATION_TYPES.BATTERY_CREATION.type,
                            label: 'menu.create',
                            action: () => withDefaultParams(BatteryCreationDialog),
                        },
                        {
                            id: MODIFICATION_TYPES.BATTERY_MODIFICATION.type,
                            label: 'menu.modify',
                            action: () => withDefaultParams(BatteryModificationDialog),
                        },
                        equipmentDeletionSubItems(EquipmentType.BATTERY),
                    ],
                },
                {
                    id: 'LOAD',
                    label: 'LOAD',
                    subItems: [
                        {
                            id: MODIFICATION_TYPES.LOAD_CREATION.type,
                            label: 'menu.create',
                            action: () => withDefaultParams(LoadCreationDialog),
                        },
                        {
                            id: MODIFICATION_TYPES.LOAD_MODIFICATION.type,
                            label: 'menu.modify',
                            action: () => withDefaultParams(LoadModificationDialog),
                        },
                        equipmentDeletionSubItems(EquipmentType.LOAD),
                    ],
                },
                {
                    id: 'SHUNT_COMPENSATOR',
                    label: 'SHUNT_COMPENSATOR',
                    subItems: [
                        {
                            id: MODIFICATION_TYPES.SHUNT_COMPENSATOR_CREATION.type,
                            label: 'menu.create',
                            action: () => withDefaultParams(ShuntCompensatorCreationDialog),
                        },
                        {
                            id: MODIFICATION_TYPES.SHUNT_COMPENSATOR_MODIFICATION.type,
                            label: 'menu.modify',
                            action: () => withDefaultParams(ShuntCompensatorModificationDialog),
                        },
                        equipmentDeletionSubItems(EquipmentType.SHUNT_COMPENSATOR),
                    ],
                },
                {
                    id: 'STATIC_VAR_COMPENSATOR',
                    label: 'STATIC_VAR_COMPENSATOR',
                    subItems: [
                        {
                            id: MODIFICATION_TYPES.STATIC_VAR_COMPENSATOR_CREATION.type,
                            label: 'menu.create',
                            action: () => withDefaultParams(StaticVarCompensatorCreationDialog),
                        },
                        {
                            id: MODIFICATION_TYPES.STATIC_VAR_COMPENSATOR_MODIFICATION.type,
                            label: 'menu.modify',
                            action: () => withDefaultParams(StaticVarCompensatorModificationDialog),
                        },
                        equipmentDeletionSubItems(EquipmentType.STATIC_VAR_COMPENSATOR),
                    ],
                },
            ],
        },
        {
            id: 'GenerationLoad',
            items: [
                {
                    id: 'GENERATION_AND_LOAD',
                    label: 'menu.generationAndLoad',
                    subItems: [
                        {
                            id: MODIFICATION_TYPES.GENERATOR_SCALING.type,
                            label: 'GeneratorScaling',
                            action: () => withDefaultParams(GeneratorScalingDialog),
                        },
                        {
                            id: MODIFICATION_TYPES.LOAD_SCALING.type,
                            label: 'LoadScaling',
                            action: () => withDefaultParams(LoadScalingDialog),
                        },
                        {
                            id: MODIFICATION_TYPES.GENERATION_DISPATCH.type,
                            label: 'GenerationDispatch',
                            action: () => withDefaultParams(GenerationDispatchDialog),
                        },
                        {
                            id: MODIFICATION_TYPES.BALANCES_ADJUSTMENT.type,
                            label: 'BalancesAdjustment',
                            action: () => withDefaultParams(BalancesAdjustmentDialog),
                        },
                    ],
                },
                {
                    id: 'VOLTAGE_INIT_MODIFICATION',
                    label: 'VoltageInitModification',
                    hide: true,
                    action: () => withDefaultParams(VoltageInitModificationDialog),
                },
            ],
        },
        {
            id: 'MultipleModifications',
            items: [
                {
                    id: 'MULTIPLE',
                    label: 'menu.multiple.equipment',
                    subItems: [
                        {
                            id: MODIFICATION_TYPES.TABULAR_CREATION.type,
                            label: 'menu.createByTable',
                            action: () =>
                                tabularDialogWithDefaultParams(TabularDialog, TabularModificationType.CREATION),
                        },
                        {
                            id: MODIFICATION_TYPES.TABULAR_MODIFICATION.type,
                            label: 'menu.modifyByTable',
                            action: () =>
                                tabularDialogWithDefaultParams(TabularDialog, TabularModificationType.MODIFICATION),
                        },
                        {
                            id: MODIFICATION_TYPES.MODIFICATION_BY_ASSIGNMENT.type,
                            label: 'menu.modifyByFilter',
                            action: () => withDefaultParams(ModificationByAssignmentDialog),
                        },
                        {
                            id: MODIFICATION_TYPES.BY_FORMULA_MODIFICATION.type,
                            label: 'menu.modifyByFormula',
                            action: () => withDefaultParams(ModificationByFormulaDialog),
                        },
                        {
                            id: MODIFICATION_TYPES.LIMIT_SETS_TABULAR_MODIFICATION.type,
                            label: 'TabularLimitSets',
                            action: () => withDefaultParams(LimitSetsModificationDialog),
                        },
                        {
                            id: MODIFICATION_TYPES.BY_FILTER_DELETION.type,
                            label: 'menu.deleteByFilter',
                            action: () => withDefaultParams(ByFilterDeletionDialog),
                        },
                        {
                            id: MODIFICATION_TYPES.NETWORK_REDUCTION.type,
                            label: 'NetworkReduction',
                            action: () => withDefaultParams(NetworkReductionDialog),
                        },
                    ],
                },
            ],
        },
    ];

    const subMenuItemsList = menuDefinition
        .flatMap((section) =>
            section.items.flatMap((menuItem) => {
                if ('subItems' in menuItem) {
                    return menuItem.subItems;
                } else {
                    return menuItem.action
                        ? [
                              {
                                  id: menuItem.id,
                                  label: menuItem.label,
                                  action: menuItem.action,
                              } as MenuDefinitionSubItem,
                          ]
                        : [];
                }
            })
        )
        .filter((item) => !('hide' in item && item.hide));

    const dofetchNetworkModificationsToRestore = useCallback(() => {
        if (currentNode?.type !== NodeType.NETWORK_MODIFICATION) {
            return;
        }
        setIsFetchingModifications(true);
        fetchNetworkModifications(studyUuid, currentNode.id, true)
            .then((res) => {
                if (currentNode.id === currentNodeIdRef.current) {
                    setModificationsToRestore(res);
                }
            })
            .catch((error) => {
                snackWithFallback(snackError, error);
            })
            .finally(() => {
                setIsFetchingModifications(false);
            });
    }, [studyUuid, currentNode?.id, currentNode?.type, snackError]);

    const updateSelectedItems = useCallback((modifications: NetworkModificationMetadata[]) => {
        const toKeepIdsSet = new Set(modifications.map((e) => e.uuid));
        setSelectedNetworkModifications((oldselectedItems) => oldselectedItems.filter((s) => toKeepIdsSet.has(s.uuid)));
    }, []);

    const dofetchNetworkModifications = useCallback(
        (isNodeSelection = false) => {
            // Do not fetch modifications on the root node
            if (currentNode?.type !== NodeType.NETWORK_MODIFICATION) {
                return;
            }
            setIsFetchingModifications(true);
            fetchNetworkModifications(studyUuid, currentNode.id, false)
                .then((res: NetworkModificationMetadata[]) => {
                    // Ignore the results if currentNode has changed during the asynchronous request
                    if (currentNode.id !== currentNodeIdRef.current) {
                        return;
                    }
                    const liveModifications = res.filter((networkModification) => !networkModification.stashed);
                    const isSingleComposite =
                        liveModifications.length === 1 && isCompositeOrSharedComposite(liveModifications[0]);
                    setCompositeToExpand(isNodeSelection && isSingleComposite ? liveModifications[0].uuid : null);
                    updateSelectedItems(liveModifications);
                    setModifications(liveModifications);
                    setModificationsToRestore(res.filter((networkModification) => networkModification.stashed));
                })
                .catch((error) => {
                    snackWithFallback(snackError, error);
                })
                .finally(() => {
                    setIsFetchingModifications(false);
                });
        },
        [currentNode?.type, currentNode?.id, studyUuid, updateSelectedItems, snackError]
    );

    useEffect(() => {
        if (!currentNode) {
            return;
        }
        // first time with currentNode initialized then fetch modifications
        // (because if currentNode is not initialized, dofetchNetworkModifications silently does nothing)
        // OR next time if currentNodeId changed then fetch modifications
        // OR when number of root networks has changed
        const hasNodeChanged = !currentNodeIdRef.current || currentNodeIdRef.current !== currentNode.id;
        if (
            hasNodeChanged ||
            (createdRootNetworksPreviousLength && createdRootNetworksLength > createdRootNetworksPreviousLength)
        ) {
            currentNodeIdRef.current = currentNode.id;
            // Current node has changed then clear the modifications list
            setModifications([]);
            setModificationsToRestore([]);
            setCompositeToExpand(null);
            dofetchNetworkModifications(hasNodeChanged);
        }
    }, [
        createdRootNetworksLength,
        createdRootNetworksPreviousLength,
        currentNode,
        dispatch,
        dofetchNetworkModifications,
        modifications,
    ]);

    const handleNameChange = useCallback(
        (modification: ComposedModificationMetadata, newName: string) => {
            if (isReferenceModification(modification)) {
                return updateElement(
                    modification.referencedId,
                    {
                        elementUuid: modification.referencedId,
                        elementName: newName,
                    },
                    ElementType.MODIFICATION
                );
            } else if (modification.parentSharedUuid) {
                return updateElement(
                    modification.parentSharedUuid,
                    {
                        elementUuid: modification.uuid,
                        elementName: newName,
                    },
                    ElementType.MODIFICATION
                );
            } else {
                return setModificationNameAndDescription(studyUuid, currentNode?.id, modification.uuid, {
                    name: newName,
                    type: modification.type,
                });
            }
        },
        [studyUuid, currentNode?.id]
    );

    const handleEvent = useCallback(
        (event: MessageEvent) => {
            const eventData = parseEventData<CommonStudyEventData>(event);
            if (!eventData) {
                return;
            }
            if (isNodeDeletedNotification(eventData)) {
                if (
                    copyInfosRef.current &&
                    eventData.headers.nodes.some((nodeId) => nodeId === copyInfosRef.current?.originNodeUuid)
                ) {
                    // Must clean modifications clipboard if the origin Node is removed
                    cleanClipboard();
                }
            }

            // success or error, the modifications may have changed
            if (isModificationsUpdateFinishedNotification(eventData)) {
                if (currentNodeIdRef.current !== eventData.headers.parentNode) {
                    return;
                }
                dofetchNetworkModifications();
            }
            if (isModificationsDeleteFinishedNotification(eventData)) {
                if (currentNodeIdRef.current !== eventData.headers.parentNode) {
                    return;
                }
                dofetchNetworkModifications();
            }

            // a shared (referenced) composite modification pointed at by this node was modified elsewhere
            if (isSharedElementUpdateNotification(eventData)) {
                if (currentNodeIdRef.current !== eventData.headers.parentNode) {
                    return;
                }
                dofetchNetworkModifications();
            }
            // to get potentially updated network tags
            if (isRootNetworksUpdatedNotification(eventData)) {
                dofetchNetworkModifications();
            }
        },
        [dofetchNetworkModifications, cleanClipboard]
    );

    useNotificationsListener(NotificationsUrlKeys.STUDY, {
        listenerCallbackMessage: handleEvent,
    });

    const [openNetworkModificationsMenu, setOpenNetworkModificationsMenu] = useState(false);

    const isEditBlocked = useIsEditBlocked(currentNode?.id);
    const isBuildBlocked = useIsBuildBlocked(currentNode?.id, currentNode?.data);
    const isNodeUpdating = useIsNodeUpdating(currentNode?.id);

    const mapDataLoading = useSelector((state: AppState) => state.mapDataLoading);

    const openNetworkModificationConfiguration = useCallback(() => {
        setOpenNetworkModificationsMenu(true);
    }, []);

    const closeNetworkModificationConfiguration = () => {
        setOpenNetworkModificationsMenu(false);
        setEditData(undefined);
        setEditDataFetchStatus(FetchStatus.IDLE);
    };

    const openRestoreModificationDialog = useCallback(() => {
        dofetchNetworkModificationsToRestore();
        setRestoreDialogOpen(true);
    }, [dofetchNetworkModificationsToRestore]);

    const openImportModificationsDialog = useCallback(() => {
        setImportDialogOpen(true);
    }, []);

    const openCreateCompositeModificationDialog = useCallback(() => {
        setCreateCompositeModificationDialogOpen(true);
    }, []);

    const doStashModification = useCallback(() => {
        if (selectionContainsLockedModification) {
            snackError({ messageId: 'errInsufficientRightsToDelete' });
        } else {
            const selectedModificationsUuid = selectedNetworkModifications.map((item) => item.uuid);
            stashModifications(studyUuid, currentNode?.id, selectedModificationsUuid)
                .then(() => {
                    //if one of the deleted element was in the clipboard we invalidate the clipboard
                    if (
                        networkModificationsToCopy.some((aCopiedModification) =>
                            selectedModificationsUuid.includes(aCopiedModification.uuid)
                        )
                    ) {
                        cleanClipboard();
                    }
                })
                .catch((error) => {
                    snackWithFallback(snackError, error, { headerId: 'errDeleteModificationMsg' });
                });
        }
    }, [
        selectionContainsLockedModification,
        snackError,
        selectedNetworkModifications,
        studyUuid,
        currentNode?.id,
        networkModificationsToCopy,
        cleanClipboard,
    ]);

    const doAssembleModificationsIntoComposite = useCallback(() => {
        const selectedModUuids: UUID[] = [...new Set(selectedNetworkModifications.map((item) => item.uuid))];
        setSaveInProgress(true);
        assembleModificationsIntoComposite(studyUuid, currentNode?.id, selectedModUuids)
            .then((compositeUuid: UUID) => {
                dispatch(setHighlightModification(compositeUuid));
                setModificationUuidsToReset(selectedModUuids);
                setModificationToEditLabel(compositeUuid);
            })
            .catch((error: ErrorMessage) => {
                snackWithFallback(snackError, error, { headerId: 'AssembleIntoCompositeError' });
            })
            .finally(() => {
                setSaveInProgress(false);
            });
    }, [currentNode?.id, dispatch, selectedNetworkModifications, snackError, studyUuid]);

    const doCreateCompositeModificationsElements = ({
        name,
        description,
        folderName,
        folderId,
    }: IElementCreationDialog) => {
        setSaveInProgress(true);
        const isSingleSelection = selectedNetworkModifications.length === 1;
        const singleModification = selectedNetworkModifications[0];
        const isSingleCompositeOrShared =
            isSingleSelection &&
            (singleModification.type === MODIFICATION_TYPES.MODIFICATION_REFERENCE.type ||
                singleModification.type === MODIFICATION_TYPES.COMPOSITE_MODIFICATION.type);

        const inheritedDescription = isSingleCompositeOrShared ? singleModification.description : '';
        const selectedModificationsUuid = selectedNetworkModifications.map((item) => item.uuid);
        createCompositeModifications(
            name,
            description || inheritedDescription,
            folderId,
            selectedModificationsUuid,
            rootNetworks.map((rootNetwork) => rootNetwork.tag)
        )
            .then(() => {
                snackInfo({
                    headerId: 'infoCreateModificationsMsg',
                    headerValues: {
                        nbModifications: String(selectedNetworkModifications.length),
                        directory: folderName,
                    },
                });
            })
            .catch((error) => {
                snackWithFallback(snackError, error, { headerId: 'errCreateModificationsMsg' });
            })
            .finally(() => {
                setSaveInProgress(false);
            });
    };

    const doShareCompositeModificationElement = ({
        name,
        description,
        folderName,
        folderId,
    }: IElementCreationDialog) => {
        const compositeToShare = selectedNetworkModifications[0];
        // the selection may have been emptied by a refresh while the dialog was open
        if (!compositeToShare) {
            return;
        }

        setSaveInProgress(true);
        shareCompositeModification(studyUuid, currentNode?.id, compositeToShare.uuid, name, description, folderId)
            .then(() => {
                snackInfo({
                    headerId: 'infoShareModificationMsg',
                    headerValues: {
                        item: name,
                        directory: folderName,
                    },
                });
            })
            .catch((error) => {
                snackWithFallback(snackError, error, { headerId: 'errShareModificationMsg' });
            })
            .finally(() => {
                setSaveInProgress(false);
            });
    };

    const doUpdateCompositeModificationsElements = ({
        id,
        name,
        description,
        elementFullPath,
    }: IElementUpdateDialog) => {
        const selectedModificationsUuid = selectedNetworkModifications.map((item) => item.uuid);

        setSaveInProgress(true);
        updateCompositeModifications(id, name, description, selectedModificationsUuid)
            .then(() => {
                snackInfo({
                    headerId: 'infoUpdateModificationsMsg',
                    headerValues: {
                        nbModifications: String(selectedNetworkModifications.length),
                        item: elementFullPath,
                    },
                });
            })
            .catch((error) => {
                snackWithFallback(snackError, error, {
                    headerId: 'errUpdateModificationsMsg',
                    headerValues: {
                        item: elementFullPath,
                    },
                });
            })
            .finally(() => {
                setSaveInProgress(false);
            });
    };

    const doCutModifications = useCallback(() => {
        if (selectionContainsLockedModification) {
            snackError({ messageId: 'errInsufficientRightsToCut' });
        } else {
            cutNetworkModifications({
                networkModifications: selectedNetworkModifications,
                copyInfos: {
                    copyType: NetworkModificationCopyType.MOVE,
                    originStudyUuid: studyUuid ?? undefined,
                    originNodeUuid: currentNode?.id,
                },
            });
            snackInfo({
                messageId: 'networkModificationsCut',
                messageValues: { count: selectedNetworkModifications.length },
            });
        }
    }, [
        selectionContainsLockedModification,
        snackError,
        cutNetworkModifications,
        selectedNetworkModifications,
        studyUuid,
        currentNode?.id,
        snackInfo,
    ]);

    const doCopyModifications = useCallback(() => {
        copyNetworkModifications({
            networkModifications: selectedNetworkModifications,
            copyInfos: {
                copyType: NetworkModificationCopyType.COPY,
                originStudyUuid: studyUuid ?? undefined,
                originNodeUuid: currentNode?.id,
            },
        });
        snackInfo({
            messageId: 'networkModificationsCopied',
            messageValues: { count: selectedNetworkModifications.length },
        });
    }, [copyNetworkModifications, currentNode?.id, selectedNetworkModifications, snackInfo, studyUuid]);

    const doPasteModifications = useCallback(() => {
        if (!copyInfos || !studyUuid || !currentNode?.id) {
            return;
        }
        // no source hint: study-server now looks up each modification's real container itself
        // (network-modification-server owns that data), instead of this having to guess it from
        // whatever the table's selection happens to expose
        const modificationsToMoveOrCopy: ModificationMoveOrCopyInfos[] = networkModificationsToCopy.map(
            (modification) => ({
                modificationUuid: modification.uuid,
            })
        );

        if (copyInfos.copyType === NetworkModificationCopyType.MOVE) {
            const modifications: ModificationMoveInfos[] = networkModificationsToCopy.map((modification) => ({
                modificationUuid: modification.uuid,
                sourceCompositeUuid: modification.parentCompositeUuid,
            }));
            moveModifications(studyUuid, currentNode.id, modifications, copyInfos.originNodeUuid)
                .then(() => {
                    cleanClipboard(false);
                    snackInfo({
                        messageId: 'networkModificationsPasted',
                        messageValues: { count: modificationsToMoveOrCopy.length },
                    });
                })
                .catch((error) => {
                    snackPasteForbiddenByShared(error, 'errCutModificationMsg');
                });
        } else {
            copyModifications(studyUuid, currentNode.id, modificationsToMoveOrCopy, copyInfos)
                .then(() =>
                    snackInfo({
                        messageId: 'networkModificationsPasted',
                        messageValues: { count: modificationsToMoveOrCopy.length },
                    })
                )
                .catch((error) => {
                    snackPasteForbiddenByShared(error, 'errDuplicateModificationMsg');
                });
        }
    }, [
        copyInfos,
        studyUuid,
        currentNode?.id,
        networkModificationsToCopy,
        cleanClipboard,
        snackInfo,
        snackPasteForbiddenByShared,
    ]);

    const isCopyDisabled = selectedNetworkModifications.length === 0 || isEditBlocked || mapDataLoading || isRootNode;
    const isCutDisabled = isCopyDisabled || !currentNode;
    const hasModificationsToPaste =
        networkModificationsToCopy.length > 0 && !isEditBlocked && !mapDataLoading && !!currentNode;
    const isPasteDisabled = !hasModificationsToPaste || isRootNode || selectionContainsLockedModification;
    const isStashDisabled =
        selectedNetworkModifications.length === 0 || isEditBlocked || mapDataLoading || !currentNode || isRootNode;

    // mod = cmd on macOS, ctrl elsewhere
    const copyRef = useHotkeys<HTMLDivElement>('mod+c', doCopyModifications, {
        ...hotkeyOptions,
        enabled: !isCopyDisabled,
    });
    const cutRef = useHotkeys<HTMLDivElement>('mod+x', doCutModifications, {
        ...hotkeyOptions,
        enabled: !isCutDisabled,
    });
    const pasteRef = useHotkeys<HTMLDivElement>('mod+v', doPasteModifications, {
        ...pasteHotkeyOptions,
        enabled: !isPasteDisabled,
    });
    const deleteRef = useHotkeys<HTMLDivElement>('Delete', doStashModification, {
        ...hotkeyOptions,
        enabled: !isStashDisabled,
    });

    const hotkeysRef = useForkRef(copyRef, cutRef, pasteRef, deleteRef);

    // "connects" hotkeyContainerRef which belongs to the parent panel with the local hotkeysRef
    useEffect(() => {
        hotkeysRef?.(hotkeyContainerRef.current);
        return () => {
            hotkeysRef?.(null);
        };
    }, [hotkeysRef, hotkeyContainerRef]);

    const doEditModification = useCallback(
        (modificationToEdit: ComposedModificationMetadata) => {
            setModificationToEdit(modificationToEdit);
            // setting this state will trigger dialog rendering
            setEditDialogOpen(modificationToEdit.type);
            // with fetching status, waiting for the edit data to be fetched
            setEditDataFetchStatus(FetchStatus.RUNNING);

            const modification = fetchNetworkModification(modificationToEdit.uuid);
            modification
                .then((res) => {
                    return res.json().then((data: NetworkModificationData) => {
                        //remove all null values to avoid showing a "null" in the forms
                        setEditData(removeNullFields(data));
                        setEditDataFetchStatus(FetchStatus.SUCCEED);
                    });
                })
                .catch((error) => {
                    snackWithFallback(snackError, error);
                    setEditDataFetchStatus(FetchStatus.FAILED);
                });
        },
        [snackError]
    );

    const onItemClick = (id: string) => {
        setOpenNetworkModificationsMenu(false);
        setEditDialogOpen(id);
        setModificationToEdit(undefined);
    };
    const handleRowSelected = useCallback(
        (selectedRows: ComposedModificationMetadata[], isAssemblyDepthExceeded: boolean) => {
            setSelectedNetworkModifications(selectedRows);
            setIsAssemblyDepthExceeded(isAssemblyDepthExceeded);
            setSelectionContainsLockedModification(selectedRows.some((row) => row.childFromReadOnlyShared));
        },
        [setSelectedNetworkModifications, setIsAssemblyDepthExceeded]
    );

    const renderDialog = () => {
        const menuItem = subMenuItemsList.find(
            (item: MenuDefinitionWithoutSubItem) => 'id' in item && item.id === editDialogOpen
        );
        if (menuItem && 'action' in menuItem && menuItem.action) {
            return menuItem.action();
        } else if (editDialogOpen === ModificationType.EQUIPMENT_DELETION) {
            // deletion modification edition is generic and is not associated to a menu item
            return withDefaultParams(EquipmentDeletionDialog);
        }
        console.warn('No dialog action found in menu items for: ', editDialogOpen);
        return undefined;
    };

    const isModificationClickable = useCallback(
        (modification: ComposedModificationMetadata) =>
            !isEditBlocked && !mapDataLoading && !isDragging && isEditableModification(modification),
        [isEditBlocked, mapDataLoading, isDragging]
    );

    const columns = useMemo<ColumnDef<ComposedModificationMetadata>[]>(
        () => [
            ...createBaseColumns(handleNameChange),
            ...(isMonoRootStudy ? [] : createRootNetworksColumns(rootNetworks)),
        ],
        [handleNameChange, isMonoRootStudy, rootNetworks]
    );

    // If only one modification is selected and it is of type composite,
    // saving it in gridexplore would make it take its name and its description by default
    const defaultSaveModificationName =
        selectedNetworkModifications.length === 1
            ? (JSON.parse(selectedNetworkModifications[0]?.messageValues)?.name ?? null)
            : null;

    const defaultSaveModificationDescription =
        selectedNetworkModifications.length === 1 ? (selectedNetworkModifications[0]?.description ?? null) : null;

    const canEditNode = Boolean(studyUuid && currentNode?.id);

    const onMoveModifications = useCallback(
        (moves: ModificationMoveInfos[]) => moveModifications(studyUuid, currentNode?.id, moves),
        [studyUuid, currentNode?.id]
    );

    const onUpdateModificationApplicabilityByRootNetwork = useCallback(
        (rootNetworkUuid: UUID, modificationUuid: UUID, applicable: boolean) =>
            updateModificationApplicabilityByRootNetwork(
                studyUuid!,
                currentNode?.id!,
                rootNetworkUuid,
                modificationUuid,
                applicable
            ),
        [studyUuid, currentNode?.id]
    );

    const onUpdateModificationActivation = useCallback(
        (modificationUuid: UUID, active: boolean) =>
            setModificationActivation(studyUuid, currentNode?.id, modificationUuid, active),
        [studyUuid, currentNode?.id]
    );

    const onUpdateModificationNameAndDescription = useCallback(
        (modificationUuid: UUID, metadata: Partial<NetworkModificationMetadata | ComposedModificationMetadata>) =>
            setModificationNameAndDescription(studyUuid, currentNode?.id, modificationUuid, metadata),
        [studyUuid, currentNode?.id]
    );

    const onUnshareModification = useCallback(
        (modificationUuid: UUID) => unshareNetworkModification(studyUuid, currentNode?.id ?? null, modificationUuid),
        [studyUuid, currentNode?.id]
    );

    const renderNetworkModificationsTable = () => {
        if (isRootNode) {
            return (
                <Box sx={styles.rootNodeWarning}>
                    <Alert severity="warning">
                        <FormattedMessage id="modificationsForbiddenOnRootNode" />
                    </Alert>
                </Box>
            );
        }

        return (
            <NetworkModificationsTable
                handleCellClick={handleCellClick}
                modifications={modifications}
                onRowDragStart={onRowDragStart}
                onRowDragEnd={onRowDragEnd}
                onSelectedRowsChange={handleRowSelected}
                isRowDragDisabled={isEditBlocked || mapDataLoading}
                // the node activity spinner replaced it, but commons-ui still requires the prop
                isImpactedByNotification={() => false}
                isFetchingModifications={isFetchingModifications}
                pendingState={isNodeUpdating}
                columns={columns}
                highlightedModificationUuid={highlightedModificationUuid}
                modificationUuidsToReset={modificationUuidsToReset}
                modificationUuidToExpand={compositeToExpand}
                modificationToEditLabel={modificationToEditLabel}
                currentRootNetworkUuid={currentRootNetworkUuid ?? undefined}
                rootNetworks={isMonoRootStudy ? undefined : rootNetworks}
                isDisabled={isEditBlocked || mapDataLoading}
                onMoveModifications={canEditNode ? onMoveModifications : undefined}
                onUpdateModificationApplicabilityByRootNetwork={
                    canEditNode ? onUpdateModificationApplicabilityByRootNetwork : undefined
                }
                onUpdateModificationActivation={canEditNode ? onUpdateModificationActivation : undefined}
                onUpdateModificationNameAndDescription={onUpdateModificationNameAndDescription}
                onUnshareModification={onUnshareModification}
                rowStateResetKey={currentNode?.id}
            />
        );
    };
    const renderNetworkModificationsToRestoreDialog = () => {
        return (
            <RestoreModificationDialog
                open={restoreDialogOpen}
                modifToRestore={modificationsToRestore}
                onClose={() => setRestoreDialogOpen(false)}
            />
        );
    };
    const renderImportNetworkModificationsDialog = () => {
        return <ImportModificationDialog open={importDialogOpen} onClose={() => setImportDialogOpen(false)} />;
    };
    const renderCreateCompositeNetworkModificationsDialog = () => {
        return (
            studyUuid && (
                <SaveNetworkModificationsDialog
                    open={createCompositeModificationDialogOpen}
                    onClose={() => setCreateCompositeModificationDialogOpen(false)}
                    studyUuid={studyUuid}
                    selectedModifications={selectedNetworkModifications}
                    defaultName={defaultSaveModificationName}
                    defaultDescription={defaultSaveModificationDescription}
                    onSave={doCreateCompositeModificationsElements}
                    onSaveShared={doShareCompositeModificationElement}
                    onUpdate={doUpdateCompositeModificationsElements}
                />
            )
        );
    };

    const handleCellClick = useCallback(
        (modification: ComposedModificationMetadata) => {
            if (isModificationClickable(modification)) {
                // Check if the clicked column is the 'modificationName' column
                doEditModification(modification);
            }
        },
        [doEditModification, isModificationClickable]
    );

    const onRowDragStart = useCallback(() => {
        setIsDragging(true);
    }, []);

    const onRowDragEnd = useCallback(() => {
        setIsDragging(false);
    }, []);

    const isRestoreButtonDisabled = useMemo(() => {
        return modificationsToRestore.length === 0 || isEditBlocked;
    }, [modificationsToRestore.length, isEditBlocked]);

    const isCompositeNestingLimitReached = useMemo(() => {
        // A single selection gets one extra level of tolerance thanks to non wrapping behaviour when saving
        const limit = MAX_COMPOSITE_NESTING_DEPTH + (selectedNetworkModifications.length === 1 ? 1 : 0);
        return selectedNetworkModifications.some((row) => (row.sublevelCount ?? 0) >= limit);
    }, [selectedNetworkModifications]);

    // The selection has to come from maximum one shared modification: otherwise assembling moves
    // modifications in or out of a shared one, possibly nesting it into itself
    const selectionCrossesSharedModification = useMemo(
        () => new Set(selectedNetworkModifications.map((modification) => modification.parentSharedUuid)).size > 1,
        [selectedNetworkModifications]
    );

    const disabledCompositeCreation: boolean = useMemo(() => {
        return (
            selectedNetworkModifications?.length === 0 ||
            saveInProgress ||
            isRootNode ||
            isAssemblyDepthExceeded ||
            isEditBlocked ||
            selectionContainsLockedModification ||
            selectionCrossesSharedModification
        );
    }, [
        selectedNetworkModifications?.length,
        saveInProgress,
        isRootNode,
        isAssemblyDepthExceeded,
        isEditBlocked,
        selectionContainsLockedModification,
        selectionCrossesSharedModification,
    ]);

    const disabledCompositeExport: boolean = useMemo(() => {
        return (
            selectedNetworkModifications?.length === 0 || saveInProgress || isRootNode || isCompositeNestingLimitReached
        );
    }, [selectedNetworkModifications, saveInProgress, isRootNode, isCompositeNestingLimitReached]);

    return (
        <Box
            ref={modificationsTableRef}
            tabIndex={-1}
            sx={{ display: 'flex', flexDirection: 'column', flexGrow: 1, minHeight: 0 }}
        >
            <Toolbar sx={styles.toolbar}>
                <Box sx={styles.filler} />
                {currentNode?.type === NodeType.NETWORK_MODIFICATION && (
                    <>
                        <BuildButton
                            buildStatus={currentNode.data.localBuildStatus}
                            studyUuid={studyUuid}
                            currentRootNetworkUuid={currentRootNetworkUuid}
                            nodeUuid={currentNode.id}
                            disabled={isBuildBlocked}
                        />
                        <Divider orientation="vertical" flexItem sx={{ marginX: 0.5 }} />
                    </>
                )}
                <Tooltip title={<FormattedMessage id={'addNetworkModification'} />}>
                    <span>
                        <IconButton
                            size={'small'}
                            ref={buttonAddRef}
                            onClick={openNetworkModificationConfiguration}
                            disabled={isEditBlocked || isRootNode}
                            data-testid="AddModification"
                        >
                            <AddIcon />
                        </IconButton>
                    </span>
                </Tooltip>
                <Tooltip
                    title={
                        isAssemblyDepthExceeded ? (
                            <FormattedMessage
                                id={'CompositeAssemblyDepthExceeded'}
                                values={{ limit: MAX_COMPOSITE_NESTING_DEPTH }}
                            />
                        ) : (
                            <FormattedMessage id={'AssembleIntoComposite'} />
                        )
                    }
                >
                    <span>
                        <IconButton
                            onClick={doAssembleModificationsIntoComposite}
                            size={'small'}
                            disabled={disabledCompositeCreation}
                            data-testid="CreateComposite"
                        >
                            <ArrowsInputIcon />
                        </IconButton>
                    </span>
                </Tooltip>
                <Tooltip title={<FormattedMessage id={'importFromGridExplore'} />}>
                    <span>
                        <IconButton
                            onClick={openImportModificationsDialog}
                            size={'small'}
                            disabled={isEditBlocked || mapDataLoading || isRootNode}
                            data-testid="ImportModification"
                        >
                            <FileUpload />
                        </IconButton>
                    </span>
                </Tooltip>
                <Tooltip
                    title={
                        isCompositeNestingLimitReached ? (
                            <FormattedMessage
                                id={'CompositeNestingLimitReached'}
                                values={{ limit: MAX_COMPOSITE_NESTING_DEPTH }}
                            />
                        ) : (
                            <FormattedMessage id={'SaveToGridexplore'} />
                        )
                    }
                >
                    <span>
                        <IconButton
                            onClick={openCreateCompositeModificationDialog}
                            size={'small'}
                            disabled={disabledCompositeExport}
                            data-testid="SaveModification"
                        >
                            <SaveIcon />
                        </IconButton>
                    </span>
                </Tooltip>
                <Tooltip title={<FormattedMessage id={'cut'} />}>
                    <span>
                        <IconButton
                            onClick={doCutModifications}
                            size={'small'}
                            disabled={isCutDisabled || selectionContainsLockedModification}
                            data-testid="CutModification"
                        >
                            <ContentCutIcon />
                        </IconButton>
                    </span>
                </Tooltip>
                <Tooltip title={<FormattedMessage id={'copy'} />}>
                    <span>
                        <IconButton
                            onClick={doCopyModifications}
                            size={'small'}
                            disabled={isCopyDisabled}
                            data-testid="CopyModification"
                        >
                            <ContentCopyIcon />
                        </IconButton>
                    </span>
                </Tooltip>
                <Tooltip
                    title={
                        <FormattedMessage
                            id={hasModificationsToPaste ? 'NbModificationToPaste' : 'paste'}
                            values={{
                                nb: networkModificationsToCopy.length,
                                several: networkModificationsToCopy.length > 1 ? 's' : '',
                            }}
                        />
                    }
                >
                    <span>
                        <IconButton
                            onClick={doPasteModifications}
                            size={'small'}
                            disabled={isPasteDisabled}
                            data-testid="PasteModification"
                        >
                            <ContentPasteIcon />
                        </IconButton>
                    </span>
                </Tooltip>
                <Tooltip title={<FormattedMessage id={'moveToTrash'} />}>
                    <span>
                        <IconButton
                            onClick={doStashModification}
                            size={'small'}
                            disabled={isStashDisabled || selectionContainsLockedModification}
                            data-testid="DeleteModification"
                        >
                            <DeleteIcon />
                        </IconButton>
                    </span>
                </Tooltip>
                <Tooltip
                    title={
                        <FormattedMessage
                            id={isRestoreButtonDisabled ? 'restore' : 'NbModificationToRestore'}
                            values={{
                                nb: modificationsToRestore.length,
                                several: modificationsToRestore.length > 1 ? 's' : '',
                            }}
                        />
                    }
                >
                    <span>
                        <IconButton
                            onClick={openRestoreModificationDialog}
                            size={'small'}
                            disabled={isRestoreButtonDisabled || isRootNode}
                            data-testid="RestoreModification"
                        >
                            <RestoreFromTrash />
                        </IconButton>
                    </span>
                </Tooltip>
            </Toolbar>
            {restoreDialogOpen && renderNetworkModificationsToRestoreDialog()}
            {importDialogOpen && renderImportNetworkModificationsDialog()}
            {createCompositeModificationDialogOpen && renderCreateCompositeNetworkModificationsDialog()}

            {renderNetworkModificationsTable()}

            <NetworkModificationsMenu
                open={openNetworkModificationsMenu}
                onClose={closeNetworkModificationConfiguration}
                onItemClick={onItemClick}
                anchorEl={buttonAddRef.current}
                menuSections={menuDefinition}
            />
            {editDialogOpen && renderDialog()}
        </Box>
    );
};

export default NetworkModificationNodeEditor;
