/*
 * Copyright © 2026, RTE (http://www.rte-france.com)
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

import type { ReactNode } from 'react';
import { FormattedList, FormattedMessage } from 'react-intl';
import { Tooltip } from '@mui/material';
import { ReportGmailerrorred, WarningAmber } from '@mui/icons-material';

export function getColumnHeaderWarnings(
    isInvalid: boolean,
    missingOptionalData: ReadonlySet<string> | undefined
): ReactNode {
    if (!isInvalid && !missingOptionalData?.size) {
        return undefined;
    }
    return (
        <>
            {isInvalid && (
                <Tooltip title={<FormattedMessage id="spreadsheet/column/invalid-without-loadflow" />}>
                    <WarningAmber fontSize="small" color="warning" />
                </Tooltip>
            )}
            {!!missingOptionalData?.size && (
                <Tooltip
                    title={
                        <FormattedMessage
                            id="spreadsheet/column/missing-optional-data"
                            values={{
                                data: (
                                    <FormattedList
                                        type="conjunction"
                                        value={[...missingOptionalData].map((id) => (
                                            <FormattedMessage key={id} id={id} />
                                        ))}
                                    />
                                ),
                            }}
                        />
                    }
                >
                    <ReportGmailerrorred fontSize="small" color="warning" />
                </Tooltip>
            )}
        </>
    );
}
