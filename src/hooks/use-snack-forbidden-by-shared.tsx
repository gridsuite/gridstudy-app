/**
 * Copyright (c) 2026, RTE (http://www.rte-france.com)
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

import { useCallback } from 'react';
import { useIntl } from 'react-intl';
import { useSnackbar } from 'notistack';
import { ProblemDetailError, snackWithFallback, useSnackMessage } from '@gridsuite/commons-ui';
import {
    ROOT_NETWORK_TAGS_FORBIDDEN_BY_SHARED,
    ROOT_NETWORK_TAGS_FORBIDDEN_BY_SHARED_DURATION_MS,
} from 'components/graph/menus/root-network/root-network.types';

/**
 * Overrides the bold title and the message of the warning shown when refused by unwritable shared modifications.
 */
export type ForbiddenBySharedInputs = {
    headerId: string;
    messageId: string;
};

const PASTE_FORBIDDEN_BY_SHARED_INPUTS: ForbiddenBySharedInputs = {
    headerId: 'pasteForbiddenBySharedTitle',
    messageId: 'pasteForbiddenBySharedMessage',
};

const IMPORT_FORBIDDEN_BY_SHARED_INPUTS: ForbiddenBySharedInputs = {
    headerId: 'importForbiddenBySharedTitle',
    messageId: 'importForbiddenBySharedMessage',
};

/**
 * Warns when refused by unwritable shared modifications (bold title + details), reports an error otherwise.
 */
export const useSnackForbiddenByShared = () => {
    const intl = useIntl();
    const { snackError } = useSnackMessage();
    const { enqueueSnackbar } = useSnackbar();
    return useCallback(
        (error: unknown, headerId: string, forbiddenInputs?: ForbiddenBySharedInputs) => {
            if (
                error instanceof ProblemDetailError &&
                error.businessErrorCode === ROOT_NETWORK_TAGS_FORBIDDEN_BY_SHARED
            ) {
                const title = intl.formatMessage({ id: forbiddenInputs?.headerId ?? headerId });
                const message = intl.formatMessage(
                    { id: forbiddenInputs?.messageId ?? error.businessErrorCode },
                    error.businessErrorValues
                );
                enqueueSnackbar(
                    <div>
                        <strong>{title}</strong>
                        <div>{message}</div>
                    </div>,
                    { variant: 'warning', autoHideDuration: ROOT_NETWORK_TAGS_FORBIDDEN_BY_SHARED_DURATION_MS }
                );
            } else {
                snackWithFallback(snackError, error, { headerId });
            }
        },
        [intl, snackError, enqueueSnackbar]
    );
};

/**
 * Same as useSnackForbiddenByShared, with the title and the message dedicated to the paste actions.
 */
export const useSnackPasteForbiddenByShared = () => {
    const snackForbiddenByShared = useSnackForbiddenByShared();
    return useCallback(
        (error: unknown, headerId: string) => {
            snackForbiddenByShared(error, headerId, PASTE_FORBIDDEN_BY_SHARED_INPUTS);
        },
        [snackForbiddenByShared]
    );
};

/**
 * Same as useSnackForbiddenByShared, with the title and the message dedicated to the import of composites.
 */
export const useSnackImportForbiddenByShared = () => {
    const snackForbiddenByShared = useSnackForbiddenByShared();
    return useCallback(
        (error: unknown, headerId: string) => {
            snackForbiddenByShared(error, headerId, IMPORT_FORBIDDEN_BY_SHARED_INPUTS);
        },
        [snackForbiddenByShared]
    );
};
