/**
 * Copyright (c) 2023, RTE (http://www.rte-france.com)
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

import { FunctionComponent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FormattedMessage } from 'react-intl';
import { useDispatch, useSelector } from 'react-redux';
import { Box, DialogContentText, Divider, Grid, MenuItem, Select, Stack, Tab, Tabs, Typography } from '@mui/material';
import { useOptionalServiceStatus } from 'hooks/use-optional-service-status';
import { OptionalServicesNames, OptionalServicesStatus } from './utils/optional-services';
import { AppState } from 'redux/reducer.type';
import {
    getLoadFlowDefaultLimitReductions,
    getLoadFlowProviders,
    getLoadFlowSpecificParametersDescription,
} from 'services/loadflow';
import { getLoadFlowParameters, resetLoadFlowParameters, setLoadFlowParameters } from 'services/study/loadflow';
import { fetchSensitivityAnalysisProviders } from 'services/sensitivity-analysis';
import { SelectOptionsDialog } from 'utils/dialogs';
import GlassPane from './results/common/glass-pane';
import { StateEstimationParameters } from './dialogs/parameters/state-estimation/state-estimation-parameters';
import { useGetStateEstimationParameters } from './dialogs/parameters/state-estimation/use-get-state-estimation-parameters';
import { stylesLayout, tabStyles } from './utils/tab-utils';
import { useParameterState } from './dialogs/parameters/use-parameters-state';
import { cancelLeaveParametersTab, confirmLeaveParametersTab, setDirtyComputationParameters } from 'redux/actions';
import type { UUID } from 'node:crypto';
import {
    BuildStatus,
    ComputingType,
    DynamicMarginCalculationInline,
    DynamicSecurityAnalysisInline,
    DynamicSimulationInline,
    fetchDynamicMarginCalculationProviders,
    fetchDynamicSecurityAnalysisProviders,
    fetchDynamicSimulationProviders,
    fetchSecurityAnalysisProviders,
    getSecurityAnalysisDefaultLimitReductions,
    getSecurityAnalysisParameters,
    getSensitivityAnalysisParameters,
    LoadFlowParametersInline,
    NetworkVisualizationParametersInline,
    PARAM_DEVELOPER_MODE,
    ParameterLayoutProvider,
    PccMinParametersInLine,
    RunningStatus,
    SecurityAnalysisParametersInline,
    SensitivityAnalysisParametersInline,
    ShortCircuitParametersInLine,
    useParametersBackend,
    VoltageInitParametersInLine,
} from '@gridsuite/commons-ui';
import { useParametersNotification } from './dialogs/parameters/use-parameters-notification';
import { useGetVoltageInitParameters } from './dialogs/parameters/use-get-voltage-init-parameters';
import {
    getShortCircuitParameters,
    getShortCircuitSpecificParametersDescription,
    setShortCircuitParameters,
    resetShortCircuitParameters,
} from 'services/study/short-circuit-analysis';
import { useGetPccMinParameters } from './dialogs/parameters/use-get-pcc-min-parameters';
import { fetchContingencyCount } from '../services/study';
import { useIsNodeUpdating } from 'components/node-activity/hooks/use-node-activity';
import {
    fetchDynamicMarginCalculationParameters,
    resetDynamicMarginCalculationParameters,
    updateDynamicMarginCalculationParameters,
} from '../services/study/dynamic-margin-calculation';
import {
    fetchDynamicSecurityAnalysisParameters,
    resetDynamicSecurityAnalysisParameters,
    updateDynamicSecurityAnalysisParameters,
} from '../services/study/dynamic-security-analysis';
import { NodeType } from './graph/tree-node.type';
import {
    fetchDynamicSimulationParameters,
    resetDynamicSimulationParameters,
    updateDynamicSimulationParameters,
} from '../services/study/dynamic-simulation';
import { fetchVoltageLevelsMapInfos } from '../services/study/network';
import { fetchAllCountries } from '../services/study/network-map';
import { evaluateJsonFilter } from '../services/study/filter';
import { updateSecurityAnalysisParameters, resetSecurityAnalysisParameters } from '../services/study/security-analysis';
import { resetSensitivityAnalysisParameters } from '../services/study/sensitivity-analysis';

enum TAB_VALUES {
    lfParamsTabValue = 'LOAD_FLOW',
    securityAnalysisParamsTabValue = 'SECURITY_ANALYSIS',
    sensitivityAnalysisParamsTabValue = 'SENSITIVITY_ANALYSIS',
    shortCircuitParamsTabValue = 'SHORT_CIRCUIT',
    dynamicSimulationParamsTabValue = 'DYNAMIC_SIMULATION',
    dynamicSecurityAnalysisParamsTabValue = 'DYNAMIC_SECURITY_ANALYSIS',
    dynamicMarginCalculationParamsTabValue = 'DYNAMIC_MARGIN_CALCULATION',
    voltageInitParamsTabValue = 'VOLTAGE_INITIALIZATION',
    stateEstimationTabValue = 'STATE_ESTIMATION',
    pccMinTabValue = 'PCC_MIN',
    networkVisualizationsParams = 'networkVisualizationsParams',
}

const BLOCKING_COMPUTATIONS: Record<string, ComputingType[]> = {
    [TAB_VALUES.lfParamsTabValue]: [
        ComputingType.SECURITY_ANALYSIS,
        ComputingType.SENSITIVITY_ANALYSIS,
        ComputingType.DYNAMIC_SIMULATION,
        ComputingType.DYNAMIC_SECURITY_ANALYSIS,
        ComputingType.DYNAMIC_MARGIN_CALCULATION,
    ],
    [TAB_VALUES.shortCircuitParamsTabValue]: [ComputingType.SHORT_CIRCUIT_ONE_BUS, ComputingType.PCC_MIN],
};

const ParametersTabs: FunctionComponent = () => {
    const dispatch = useDispatch();
    const attemptedLeaveParametersTabIndex = useSelector((state: AppState) => state.attemptedLeaveParametersTabIndex);
    const userProfile = useSelector(
        (state: AppState) => state.user?.profile ?? null,
        (a, b) =>
            a === b || (a?.sub === b?.sub && a?.name === b?.name && a?.email === b?.email && a?.profile === b?.profile)
    );
    const studyUuid = useSelector((state: AppState) => state.studyUuid);
    const currentNode = useSelector((state: AppState) => state.currentTreeNode ?? null);
    const currentNodeUuid = useSelector((state: AppState) => state.currentTreeNode?.id ?? null);
    const currentNodeBuildStatus = useSelector((state: AppState) => state.currentTreeNode?.data.globalBuildStatus);
    const currentRootNetworkUuid = useSelector((state: AppState) => state.currentRootNetworkUuid);
    const isTreeModelUpToDate = useSelector((state: AppState) => state.isNetworkModificationTreeModelUpToDate);
    const isNodeUpdating = useIsNodeUpdating(currentNode?.id);
    const [tabValue, setTabValue] = useState<string>(TAB_VALUES.networkVisualizationsParams);
    const [nextTabValue, setNextTabValue] = useState<string | undefined>(undefined);
    const isDirtyComputationParameters = useSelector((state: AppState) => state.isDirtyComputationParameters);

    const [isLeavingPopupOpen, setIsLeavingPopupOpen] = useState<boolean>(false);

    const [isDeveloperMode] = useParameterState(PARAM_DEVELOPER_MODE);

    const securityAnalysisAvailability = useOptionalServiceStatus(OptionalServicesNames.SecurityAnalysis);
    const sensitivityAnalysisAvailability = useOptionalServiceStatus(OptionalServicesNames.SensitivityAnalysis);
    const dynamicSimulationAvailability = useOptionalServiceStatus(OptionalServicesNames.DynamicSimulation);
    const dynamicSecurityAnalysisAvailability = useOptionalServiceStatus(OptionalServicesNames.DynamicSecurityAnalysis);
    const dynamicMarginCalculationAvailability = useOptionalServiceStatus(
        OptionalServicesNames.DynamicMarginCalculation
    );
    const voltageInitAvailability = useOptionalServiceStatus(OptionalServicesNames.VoltageInit);
    const shortCircuitAvailability = useOptionalServiceStatus(OptionalServicesNames.ShortCircuit);
    const stateEstimationAvailability = useOptionalServiceStatus(OptionalServicesNames.StateEstimation);
    const pccMinAvailability = useOptionalServiceStatus(OptionalServicesNames.PccMin);

    const networkVisualizationsParameters = useSelector((state: AppState) => state.networkVisualizationsParameters);

    const setDirtyFields = useCallback(
        (isDirty: boolean) => {
            dispatch(setDirtyComputationParameters(isDirty));
        },
        [dispatch]
    );

    const allComputingStatus = useSelector((state: AppState) => state.computingStatus);

    // Parameters of a computation are locked while it runs, and also while a computation depending on them runs
    const shouldDisplayGlassPane = useMemo(() => {
        const blockingTypes = [tabValue as ComputingType, ...(BLOCKING_COMPUTATIONS[tabValue] ?? [])];
        return blockingTypes.some(
            (type) =>
                allComputingStatus[type] === RunningStatus.RUNNING ||
                allComputingStatus[type] === RunningStatus.PRELOADING
        );
    }, [allComputingStatus, tabValue]);

    const loadFlowParametersBackend = useParametersBackend(
        userProfile,
        studyUuid,
        ComputingType.LOAD_FLOW,
        OptionalServicesStatus.Up,
        {
            backendFetchProviders: getLoadFlowProviders,
            backendFetchParameters: getLoadFlowParameters,
            backendUpdateParameters: setLoadFlowParameters,
            backendResetParameters: resetLoadFlowParameters,
            backendFetchSpecificParametersDescription: getLoadFlowSpecificParametersDescription,
            backendFetchDefaultLimitReductions: getLoadFlowDefaultLimitReductions,
        }
    );
    useParametersNotification(ComputingType.LOAD_FLOW, OptionalServicesStatus.Up, loadFlowParametersBackend);

    const securityAnalysisParametersBackend = useParametersBackend(
        userProfile,
        studyUuid,
        ComputingType.SECURITY_ANALYSIS,
        securityAnalysisAvailability,
        {
            backendFetchProviders: fetchSecurityAnalysisProviders,
            backendFetchParameters: getSecurityAnalysisParameters,
            backendUpdateParameters: updateSecurityAnalysisParameters,
            backendResetParameters: resetSecurityAnalysisParameters,
            backendFetchDefaultLimitReductions: getSecurityAnalysisDefaultLimitReductions,
        }
    );
    useParametersNotification(
        ComputingType.SECURITY_ANALYSIS,
        securityAnalysisAvailability,
        securityAnalysisParametersBackend
    );
    const fetchContingencyCountBackend = useCallback(
        (contingencyLists: UUID[] | null, abortSignal: AbortSignal) => {
            return fetchContingencyCount(
                studyUuid,
                currentNodeUuid,
                currentRootNetworkUuid,
                contingencyLists,
                abortSignal
            );
        },
        [studyUuid, currentNodeUuid, currentRootNetworkUuid]
    );

    const sensitivityAnalysisBackend = useParametersBackend(
        userProfile,
        studyUuid,
        ComputingType.SENSITIVITY_ANALYSIS,
        sensitivityAnalysisAvailability,
        {
            backendFetchProviders: fetchSensitivityAnalysisProviders,
            backendFetchParameters: getSensitivityAnalysisParameters,
            backendResetParameters: resetSensitivityAnalysisParameters,
        }
    );
    useParametersNotification(
        ComputingType.SENSITIVITY_ANALYSIS,
        sensitivityAnalysisAvailability,
        sensitivityAnalysisBackend
    );

    const shortCircuitParametersBackend = useParametersBackend(
        userProfile,
        studyUuid,
        ComputingType.SHORT_CIRCUIT,
        shortCircuitAvailability,
        {
            backendFetchParameters: getShortCircuitParameters,
            backendUpdateParameters: setShortCircuitParameters,
            backendResetParameters: resetShortCircuitParameters,
            backendFetchSpecificParametersDescription: getShortCircuitSpecificParametersDescription,
        }
    );
    useParametersNotification(ComputingType.SHORT_CIRCUIT, shortCircuitAvailability, shortCircuitParametersBackend);

    const dynamicSimulationParametersBackend = useParametersBackend(
        userProfile,
        studyUuid,
        ComputingType.DYNAMIC_SIMULATION,
        dynamicSimulationAvailability,
        {
            backendFetchProviders: fetchDynamicSimulationProviders,
            backendFetchParameters: fetchDynamicSimulationParameters,
            backendUpdateParameters: updateDynamicSimulationParameters,
            backendResetParameters: resetDynamicSimulationParameters,
        }
    );
    useParametersNotification(
        ComputingType.DYNAMIC_SIMULATION,
        dynamicSimulationAvailability,
        dynamicSimulationParametersBackend
    );

    const dynamicSecurityAnalysisParametersBackend = useParametersBackend(
        userProfile,
        studyUuid,
        ComputingType.DYNAMIC_SECURITY_ANALYSIS,
        dynamicSecurityAnalysisAvailability,
        {
            backendFetchProviders: fetchDynamicSecurityAnalysisProviders,
            backendFetchParameters: fetchDynamicSecurityAnalysisParameters,
            backendUpdateParameters: updateDynamicSecurityAnalysisParameters,
            backendResetParameters: resetDynamicSecurityAnalysisParameters,
        }
    );
    useParametersNotification(
        ComputingType.DYNAMIC_SECURITY_ANALYSIS,
        dynamicSecurityAnalysisAvailability,
        dynamicSecurityAnalysisParametersBackend
    );

    const dynamicMarginCalculationParametersBackend = useParametersBackend(
        userProfile,
        studyUuid,
        ComputingType.DYNAMIC_MARGIN_CALCULATION,
        dynamicMarginCalculationAvailability,
        {
            backendFetchProviders: fetchDynamicMarginCalculationProviders,
            backendFetchParameters: fetchDynamicMarginCalculationParameters,
            backendUpdateParameters: updateDynamicMarginCalculationParameters,
            backendResetParameters: resetDynamicMarginCalculationParameters,
        }
    );
    useParametersNotification(
        ComputingType.DYNAMIC_MARGIN_CALCULATION,
        dynamicMarginCalculationAvailability,
        dynamicMarginCalculationParametersBackend
    );

    const pccMinParameters = useGetPccMinParameters();
    const voltageInitParameters = useGetVoltageInitParameters();
    const useStateEstimationParameters = useGetStateEstimationParameters();

    useEffect(() => {
        if (attemptedLeaveParametersTabIndex !== null) {
            if (isDirtyComputationParameters) {
                setIsLeavingPopupOpen(true);
            } else {
                dispatch(confirmLeaveParametersTab());
            }
        }
    }, [attemptedLeaveParametersTabIndex, isDirtyComputationParameters, dispatch]);

    const handleChangeTab = (newValue: string) => {
        if (isDirtyComputationParameters) {
            setNextTabValue(newValue);
            setIsLeavingPopupOpen(true);
        } else {
            setTabValue(newValue);
        }
    };
    const handlePopupChangeTab = useCallback(() => {
        if (nextTabValue) {
            setTabValue(nextTabValue);
            setNextTabValue(undefined);
        } else if (attemptedLeaveParametersTabIndex !== null) {
            dispatch(confirmLeaveParametersTab());
        }
        dispatch(setDirtyComputationParameters(false));
        setIsLeavingPopupOpen(false);
    }, [nextTabValue, attemptedLeaveParametersTabIndex, dispatch]);
    const handleLeavingPopupClose = useCallback(() => {
        setIsLeavingPopupOpen(false);
        setNextTabValue(undefined);

        if (attemptedLeaveParametersTabIndex !== null) {
            dispatch(cancelLeaveParametersTab());
        }
    }, [dispatch, attemptedLeaveParametersTabIndex]);

    useEffect(() => {
        setTabValue((oldValue) => {
            if (
                (!isDeveloperMode &&
                    (oldValue === TAB_VALUES.sensitivityAnalysisParamsTabValue ||
                        oldValue === TAB_VALUES.shortCircuitParamsTabValue ||
                        oldValue === TAB_VALUES.pccMinTabValue ||
                        oldValue === TAB_VALUES.dynamicSimulationParamsTabValue ||
                        oldValue === TAB_VALUES.dynamicSecurityAnalysisParamsTabValue ||
                        oldValue === TAB_VALUES.dynamicMarginCalculationParamsTabValue)) ||
                oldValue === TAB_VALUES.stateEstimationTabValue
            ) {
                return TAB_VALUES.securityAnalysisParamsTabValue;
            }
            return oldValue;
        });
    }, [isDeveloperMode]);

    const displayTab = useCallback(() => {
        switch (tabValue) {
            case TAB_VALUES.lfParamsTabValue:
                return (
                    <LoadFlowParametersInline
                        studyUuid={studyUuid}
                        parametersBackend={loadFlowParametersBackend}
                        setHaveDirtyFields={setDirtyFields}
                        isDeveloperMode={isDeveloperMode}
                    />
                );
            case TAB_VALUES.securityAnalysisParamsTabValue:
                return (
                    <SecurityAnalysisParametersInline
                        studyUuid={studyUuid}
                        parametersBackend={securityAnalysisParametersBackend}
                        fetchContingencyCount={fetchContingencyCountBackend}
                        isBuiltCurrentNode={!isNodeUpdating && currentNodeBuildStatus !== BuildStatus.NOT_BUILT}
                        setHaveDirtyFields={setDirtyFields}
                        isDeveloperMode={isDeveloperMode}
                    />
                );
            case TAB_VALUES.sensitivityAnalysisParamsTabValue:
                return (
                    <SensitivityAnalysisParametersInline
                        studyUuid={studyUuid}
                        currentNodeUuid={currentNodeUuid}
                        currentRootNetworkUuid={currentRootNetworkUuid}
                        parametersBackend={sensitivityAnalysisBackend}
                        setHaveDirtyFields={setDirtyFields}
                        globalBuildStatus={
                            // to avoid bad current node globalBuildStatus at root network change
                            // pass not built status by defaut to avoid unwanted fetch
                            isTreeModelUpToDate && !isNodeUpdating
                                ? currentNode?.data?.globalBuildStatus
                                : BuildStatus.NOT_BUILT
                        }
                        isRootNode={currentNode?.type === NodeType.ROOT}
                        isDeveloperMode={isDeveloperMode}
                    />
                );
            case TAB_VALUES.shortCircuitParamsTabValue:
                return (
                    <ShortCircuitParametersInLine
                        studyUuid={studyUuid}
                        setHaveDirtyFields={setDirtyFields}
                        parametersBackend={shortCircuitParametersBackend}
                    />
                );
            case TAB_VALUES.pccMinTabValue:
                return (
                    <PccMinParametersInLine
                        studyUuid={studyUuid}
                        setHaveDirtyFields={setDirtyFields}
                        pccMinParameters={pccMinParameters}
                    />
                );
            case TAB_VALUES.dynamicSimulationParamsTabValue:
                if (!studyUuid || !currentNodeUuid || !currentRootNetworkUuid) {
                    return null;
                }
                return (
                    <DynamicSimulationInline
                        studyUuid={studyUuid}
                        setHaveDirtyFields={setDirtyFields}
                        parametersBackend={dynamicSimulationParametersBackend}
                        voltageLevelsFetcher={() =>
                            fetchVoltageLevelsMapInfos(studyUuid, currentNodeUuid, currentRootNetworkUuid)
                        }
                        countriesFetcher={() => fetchAllCountries(studyUuid, currentNodeUuid, currentRootNetworkUuid)}
                        evaluateFilterFetcher={(expertFilter) =>
                            evaluateJsonFilter(studyUuid, currentNodeUuid, currentRootNetworkUuid, expertFilter)
                        }
                    />
                );
            case TAB_VALUES.dynamicSecurityAnalysisParamsTabValue:
                return (
                    <DynamicSecurityAnalysisInline
                        studyUuid={studyUuid}
                        setHaveDirtyFields={setDirtyFields}
                        parametersBackend={dynamicSecurityAnalysisParametersBackend}
                    />
                );
            case TAB_VALUES.dynamicMarginCalculationParamsTabValue:
                return (
                    <DynamicMarginCalculationInline
                        studyUuid={studyUuid}
                        setHaveDirtyFields={setDirtyFields}
                        parametersBackend={dynamicMarginCalculationParametersBackend}
                    />
                );

            case TAB_VALUES.voltageInitParamsTabValue:
                return (
                    <VoltageInitParametersInLine
                        studyUuid={studyUuid}
                        setHaveDirtyFields={setDirtyFields}
                        voltageInitParameters={voltageInitParameters}
                        isDeveloperMode={isDeveloperMode}
                    />
                );
            case TAB_VALUES.stateEstimationTabValue:
                return (
                    <StateEstimationParameters
                        setHaveDirtyFields={setDirtyFields}
                        useStateEstimationParameters={useStateEstimationParameters}
                    />
                );
            case TAB_VALUES.networkVisualizationsParams:
                return (
                    <NetworkVisualizationParametersInline
                        studyUuid={studyUuid}
                        setHaveDirtyFields={setDirtyFields}
                        userProfile={userProfile}
                        parameters={networkVisualizationsParameters}
                    />
                );
        }
    }, [
        tabValue,
        studyUuid,
        loadFlowParametersBackend,
        setDirtyFields,
        isDeveloperMode,
        securityAnalysisParametersBackend,
        fetchContingencyCountBackend,
        currentNodeBuildStatus,
        isNodeUpdating,
        currentNodeUuid,
        currentRootNetworkUuid,
        sensitivityAnalysisBackend,
        isTreeModelUpToDate,
        currentNode?.data?.globalBuildStatus,
        currentNode?.type,
        shortCircuitParametersBackend,
        pccMinParameters,
        userProfile,
        dynamicSimulationParametersBackend,
        dynamicSecurityAnalysisParametersBackend,
        dynamicMarginCalculationParametersBackend,
        voltageInitParameters,
        useStateEstimationParameters,
        networkVisualizationsParameters,
    ]);

    const { ref, isXsScreen } = useContainerXs(600);

    const tabOptions = useMemo(() => {
        const options: { value: string; labelId: string; disabled?: boolean }[] = [
            {
                value: TAB_VALUES.lfParamsTabValue,
                labelId: 'LoadFlow',
                disabled: shouldDisplayGlassPane && tabValue === TAB_VALUES.lfParamsTabValue,
            },
            {
                value: TAB_VALUES.securityAnalysisParamsTabValue,
                labelId: 'SecurityAnalysis',
                disabled: securityAnalysisAvailability !== OptionalServicesStatus.Up,
            },
            {
                value: TAB_VALUES.sensitivityAnalysisParamsTabValue,
                labelId: 'SensitivityAnalysis',
                disabled: sensitivityAnalysisAvailability !== OptionalServicesStatus.Up,
            },
            {
                value: TAB_VALUES.shortCircuitParamsTabValue,
                labelId: 'ShortCircuit',
                disabled: shortCircuitAvailability !== OptionalServicesStatus.Up,
            },
            {
                value: TAB_VALUES.pccMinTabValue,
                labelId: 'PccMin',
                disabled: pccMinAvailability !== OptionalServicesStatus.Up,
            },
            ...(isDeveloperMode
                ? [
                      {
                          value: TAB_VALUES.dynamicSimulationParamsTabValue,
                          labelId: 'DynamicSimulation',
                          disabled: dynamicSimulationAvailability !== OptionalServicesStatus.Up,
                      },
                      {
                          value: TAB_VALUES.dynamicSecurityAnalysisParamsTabValue,
                          labelId: 'DynamicSecurityAnalysis',
                          disabled: dynamicSecurityAnalysisAvailability !== OptionalServicesStatus.Up,
                      },
                      {
                          value: TAB_VALUES.dynamicMarginCalculationParamsTabValue,
                          labelId: 'DynamicMarginCalculation',
                          disabled: dynamicMarginCalculationAvailability !== OptionalServicesStatus.Up,
                      },
                  ]
                : []),
            {
                value: TAB_VALUES.voltageInitParamsTabValue,
                labelId: 'VoltageInit',
                disabled: voltageInitAvailability !== OptionalServicesStatus.Up,
            },
            ...(isDeveloperMode
                ? [
                      {
                          value: TAB_VALUES.stateEstimationTabValue,
                          labelId: 'StateEstimation',
                          disabled: stateEstimationAvailability !== OptionalServicesStatus.Up,
                      },
                  ]
                : []),
            { value: 'divider', labelId: '' }, // visual separator — rendered as Divider in Tabs, hidden in Select
            {
                value: TAB_VALUES.networkVisualizationsParams,
                labelId: 'NetworkVisualizations',
            },
        ];
        return options;
    }, [
        shouldDisplayGlassPane,
        tabValue,
        securityAnalysisAvailability,
        sensitivityAnalysisAvailability,
        shortCircuitAvailability,
        pccMinAvailability,
        voltageInitAvailability,
        stateEstimationAvailability,
        dynamicSimulationAvailability,
        dynamicSecurityAnalysisAvailability,
        dynamicMarginCalculationAvailability,
        isDeveloperMode,
    ]);

    return (
        <>
            <Grid
                container
                spacing={0}
                ref={ref}
                sx={[stylesLayout.rootContainer, isXsScreen && { flexDirection: 'column', flexWrap: 'nowrap' }]}
            >
                {isXsScreen ? (
                    <Grid
                        container
                        sx={[
                            {
                                flexShrink: 0,
                            },
                            tabStyles.listTitleDisplay,
                        ]}
                    >
                        <Grid size={6}>
                            <Select
                                value={tabValue}
                                onChange={(e) => handleChangeTab(e.target.value)}
                                fullWidth
                                size="small"
                                sx={tabStyles.menuSelect}
                            >
                                {tabOptions
                                    .filter((opt) => opt.value !== 'divider')
                                    .map((opt) => (
                                        <MenuItem key={opt.value} value={opt.value} disabled={opt.disabled}>
                                            <FormattedMessage id={opt.labelId} />
                                        </MenuItem>
                                    ))}
                            </Select>
                        </Grid>
                    </Grid>
                ) : (
                    <Grid size={2} sx={stylesLayout.columnContainer}>
                        <Stack sx={stylesLayout.columnContainer}>
                            <Grid>
                                <Typography variant="subtitle1" sx={tabStyles.listTitleDisplay}>
                                    <FormattedMessage id="parameters" />
                                </Typography>
                            </Grid>
                            <Box sx={stylesLayout.listDisplayContainer}>
                                <Tabs
                                    value={tabValue}
                                    variant="scrollable"
                                    onChange={(event, newValue) => handleChangeTab(newValue)}
                                    aria-label="parameters"
                                    orientation={isXsScreen ? 'horizontal' : 'vertical'}
                                    sx={tabStyles.listDisplay}
                                >
                                    {tabOptions.map((opt) =>
                                        opt.value === 'divider' ? (
                                            <Tab
                                                key="divider"
                                                sx={tabStyles.dividerTab}
                                                label=""
                                                icon={<Divider sx={{ flexGrow: 1 }} />}
                                                disabled
                                            />
                                        ) : (
                                            <Tab
                                                key={opt.value}
                                                label={<FormattedMessage id={opt.labelId} />}
                                                value={opt.value}
                                                disabled={opt.disabled}
                                            />
                                        )
                                    )}
                                </Tabs>
                            </Box>
                        </Stack>
                    </Grid>
                )}
                <Grid
                    size={isXsScreen ? 12 : 10}
                    sx={[tabStyles.parametersBox, isXsScreen && { flexGrow: 1, height: 'auto', minHeight: 0 }]}
                >
                    <GlassPane active={shouldDisplayGlassPane} loadingMessageText="computationInProgress">
                        <Box
                            sx={[tabStyles.contentBox]}
                            inert={shouldDisplayGlassPane}
                            aria-busy={shouldDisplayGlassPane}
                        >
                            <ParameterLayoutProvider isXsScreen={isXsScreen}>{displayTab()}</ParameterLayoutProvider>
                        </Box>
                    </GlassPane>
                </Grid>
            </Grid>
            <SelectOptionsDialog
                title={''}
                open={isLeavingPopupOpen}
                onClose={handleLeavingPopupClose}
                onClick={handlePopupChangeTab}
                child={
                    <DialogContentText>
                        <FormattedMessage id="genericConfirmQuestion" />
                    </DialogContentText>
                }
                validateKey={'dialog.button.leave'}
            />
        </>
    );
};

const useContainerXs = (threshold = 600) => {
    const ref = useRef<HTMLDivElement>(null);
    const [isXsScreen, setIsXsScreen] = useState(false);

    useEffect(() => {
        const el = ref.current;
        if (!el) return;

        const observer = new ResizeObserver(([entry]) => {
            setIsXsScreen(entry.contentRect.width < threshold);
        });

        observer.observe(el);
        return () => observer.disconnect();
    }, [threshold]);

    return { ref, isXsScreen };
};

export default ParametersTabs;
