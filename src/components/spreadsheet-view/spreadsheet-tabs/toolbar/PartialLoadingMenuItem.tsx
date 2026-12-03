/*
 * Copyright © 2025, RTE (http://www.rte-france.com)
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

import { Checkbox, MenuItem } from '@mui/material';
import { FormattedMessage } from 'react-intl';

export type PartialLoadingMenuItemProps = {
    value: boolean;
    labelId: string;
    onChange: (value: boolean) => void;
};

export default function PartialLoadingMenuItem({ value, labelId, onChange }: Readonly<PartialLoadingMenuItemProps>) {
    return (
        <MenuItem onClick={() => onChange(!value)}>
            <Checkbox
                checked={value}
                onChange={(event) => onChange(event.target.checked)}
                onClick={(e) => e.stopPropagation()} // avoid double toggle when clicking the checkbox itself
            />
            <FormattedMessage id={labelId} />
        </MenuItem>
    );
}
