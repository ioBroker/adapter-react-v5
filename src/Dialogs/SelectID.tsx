/**
 * Copyright 2018-2025 Denis Haev (bluefox) <dogafox@gmail.com>
 *
 * MIT License
 *
 */
import React, { Component, type JSX } from 'react';

import {
    Box,
    Button,
    DialogTitle,
    DialogContent,
    DialogActions,
    Dialog,
    ToggleButton,
    ToggleButtonGroup,
    Tooltip,
} from '@mui/material';

import {
    Cancel as IconCancel,
    Check as IconOk,
    AccountTree as IconObjects,
    Category as IconFunctions,
} from '@mui/icons-material';

import type { CatalogDevice, Types } from '@iobroker/type-detector';

import type { Connection } from '../Connection';

import { I18n } from '../i18n';
import { ObjectBrowser } from '../Components/ObjectBrowser';
import { DeviceSelector } from '../Components/DeviceSelector';
import { IconRoom } from '../icons/IconRoom';
import {
    type ObjectBrowserFilter,
    type ObjectBrowserColumn,
    type ObjectBrowserCustomFilter,
} from '../Components/ObjectBrowser/types';
import type { IobTheme, ThemeName, ThemeType } from '../types';

/** How the dialog shows the states: as the tree of objects, or the devices by room or by function */
export type SelectIDView = 'objects' | 'rooms' | 'functions';

export interface SelectIDFilters {
    id?: string;
    name?: string;
    room?: string[];
    func?: string[];
    role?: string[];
    type?: string[];
    custom?: string[];
}

interface DialogSelectIDProps {
    /** The internal name of the dialog; default: "default". Used to store settings in local storage */
    dialogName?: string;
    /** The dialog title; default: Please select object ID... (translated) */
    title?: string;
    /** Set to true to allow the selection of multiple IDs. */
    multiSelect?: boolean;
    /** Show folders before any leaves. */
    foldersFirst?: boolean;
    /** Path prefix for images (default: '.') */
    imagePrefix?: string;
    /** @deprecated same as imagePrefix */
    prefix?: string;
    /** Show the expert button */
    showExpertButton?: boolean;
    /** Force expert mode */
    expertMode?: boolean;
    /** optional ['name', 'type', 'role', 'room', 'func', 'val', 'buttons'] */
    columns?: ObjectBrowserColumn[];
    /**  Object types to show; default: 'state' only */
    types?: ioBroker.ObjectType | ioBroker.ObjectType[];
    /** The language. */
    lang?: ioBroker.Languages;
    /** The socket connection. */
    socket: Connection;
    /** Can't objects be edited? (default: true) */
    notEditable?: boolean;
    /** Theme name. */
    themeName?: ThemeName;
    /** Theme type: dark or light */
    themeType?: ThemeType;
    /** The theme object */
    theme: IobTheme;
    /** The date format for the date columns */
    dateFormat?: string;
    /** Is use comma or point for displaying of float numbers */
    isFloatComma?: boolean;
    /** Custom filter. */
    customFilter?: ObjectBrowserCustomFilter;
    /** The selected IDs. */
    selected?: string | string[];
    /** The ok button text; default: OK (translated) */
    ok?: string;
    /** The cancel button text; default: Cancel (translated) */
    cancel?: string;
    /** Close handler that is always called when the dialog is closed. */
    onClose: () => void;
    /**
     * Handler that is called when the user presses OK. `device` is the device that type-detector found, if the user
     * chose a whole device (see `allowDevice`): `selected` is then its main state.
     */
    onOk: (selected: string | string[] | undefined, name: string | null, device?: CatalogDevice) => void;
    /**
     * The view to open with, if the user did not choose one before in this dialog: the tree of objects, or the devices
     * by room or by function. Default: rooms, if there are rooms, else the tree.
     */
    defaultView?: SelectIDView;
    /** In the views by room and by function: only these kinds of devices, e.g. `['blind']` */
    deviceTypes?: Types[];
    /** In the views by room and by function: a click on a device chooses it as a whole */
    allowDevice?: boolean;
    /**
     * Function to filter out all unnecessary objects. Can be string or function.
     * It cannot be used together with "types".
     * Example for function: `obj => obj.common?.type === 'boolean'` to show only boolean states
     * In case of string, it must look like `obj.common && obj.common.type === 'boolean'`
     */
    filterFunc?: string | ((obj: ioBroker.Object) => boolean);
    /** predefined filter fields, like {"id":"","name":"","room":"","func":"","role":"level","type":"","custom":""} */
    filters?: SelectIDFilters;
    /** Show elements only of this root ID */
    root?: string;
    /** Allow selection of non-objects (virtual branches) */
    allowNonObjects?: boolean;
    /** Will be called by selection, so the decision could be done if the OK button is available or not */
    onSelectConfirm?: (
        selected: string | string[],
        objects: Record<string, ioBroker.Object | null | undefined>,
    ) => Promise<boolean>;
    /** The z-index of the dialog; default: 1300 */
    zIndex?: number;
}

interface DialogSelectIDState {
    selected: string[];
    name: string | null;
    selectionBlocked: boolean;
    allLoaded?: boolean; // used to detect if all objects are loaded
    /** null as long as it is not known if there are rooms */
    view: SelectIDView | null;
    expertMode: boolean;
    /** The device the user chose as a whole */
    device: CatalogDevice | null;
}

/** If a state passes the custom filter of the caller, as the tree checks it */
function passesCustomFilter(obj: ioBroker.StateObject, customFilter: ObjectBrowserCustomFilter): boolean {
    if (customFilter.type) {
        const types = Array.isArray(customFilter.type) ? customFilter.type : [customFilter.type];
        if (!types.includes(obj.type)) {
            return false;
        }
    }
    const common = obj.common;
    if (customFilter.common?.type) {
        const types = Array.isArray(customFilter.common.type) ? customFilter.common.type : [customFilter.common.type];
        if (!common?.type || !types.includes(common.type)) {
            return false;
        }
    }
    if (customFilter.common?.role) {
        const roles = Array.isArray(customFilter.common.role) ? customFilter.common.role : [customFilter.common.role];
        if (!common?.role || !roles.find(role => common.role.startsWith(role))) {
            return false;
        }
    }
    const custom = customFilter.common?.custom;
    if (custom === '_') {
        return !common?.custom;
    }
    if (custom) {
        if (!common?.custom) {
            return false;
        }
        const keys = Object.keys(common.custom);
        if (custom === '_dataSources') {
            return keys.some(id => id.startsWith('history.') || id.startsWith('sql.') || id.startsWith('influxdb.'));
        }
        if (Array.isArray(custom)) {
            return custom.some(prefix => keys.some(id => id.startsWith(prefix)));
        }
        if (custom !== true) {
            return keys.some(id => id.startsWith(custom));
        }
    }
    return true;
}

export class DialogSelectID extends Component<DialogSelectIDProps, DialogSelectIDState> {
    private readonly dialogName: string;

    private filters: ObjectBrowserFilter;

    private readonly filterFunc?: (obj: ioBroker.Object) => boolean;

    private readonly viewKey: string;

    /** The views by room and by function show states, so they are offered if the dialog is to select states */
    private readonly devicesPossible: boolean;

    constructor(props: DialogSelectIDProps) {
        super(props);
        this.dialogName = this.props.dialogName || 'default';
        this.dialogName = `SelectID.${this.dialogName}`;

        const filters: string = ((window as any)._localStorage || window.localStorage).getItem(this.dialogName) || '{}';

        try {
            this.filters = JSON.parse(filters);
        } catch {
            this.filters = {};
        }

        if (props.filters) {
            this.filters = { ...this.filters, ...(props.filters || {}) };
        }

        let selected = this.props.selected || [];
        if (!Array.isArray(selected)) {
            selected = [selected];
        }
        selected = selected.filter(id => id);

        if (props.filterFunc) {
            if (typeof props.filterFunc === 'string') {
                try {
                    this.filterFunc = new Function('obj', props.filterFunc) as (obj: ioBroker.Object) => boolean;
                } catch {
                    console.error(`Cannot parse filter function: "obj => ${props.filterFunc}"`);
                    this.filterFunc = undefined;
                }
            } else {
                this.filterFunc = props.filterFunc;
            }
        }

        const types = props.types ? (Array.isArray(props.types) ? props.types : [props.types]) : ['state'];
        this.devicesPossible = types.includes('state');
        this.viewKey = `${this.dialogName}.view`;

        let view: SelectIDView | null = 'objects';
        if (this.devicesPossible) {
            const stored = ((window as any)._localStorage || window.localStorage).getItem(this.viewKey);
            if (stored === 'objects' || stored === 'rooms' || stored === 'functions') {
                view = stored;
            } else {
                view = props.defaultView || null;
            }
        }

        this.state = {
            selected,
            name: '',
            selectionBlocked: false,
            view,
            expertMode:
                props.expertMode !== undefined
                    ? props.expertMode
                    : (((window as any)._sessionStorage as Storage) || window.sessionStorage).getItem(
                          'App.expertMode',
                      ) === 'true',
            device: null,
        };
    }

    componentDidMount(): void {
        if (this.state.view === null) {
            // rooms, if the user has rooms with something in them
            this.props.socket
                .getEnums('rooms')
                .then(enums =>
                    this.setState({
                        view: Object.values(enums || {}).some(item => item?.common?.members?.length)
                            ? 'rooms'
                            : 'objects',
                    }),
                )
                .catch(() => this.setState({ view: 'objects' }));
        }
    }

    /** The filters of the caller, for the states in the views by room and by function */
    private stateFilter = (obj: ioBroker.StateObject): boolean => {
        if (this.filterFunc) {
            try {
                if (!this.filterFunc(obj)) {
                    return false;
                }
            } catch {
                return false;
            }
        }
        if (this.props.customFilter && !passesCustomFilter(obj, this.props.customFilter)) {
            return false;
        }
        const role = this.props.filters?.role;
        if (role?.length && !role.some(item => (obj.common?.role || '').startsWith(item))) {
            return false;
        }
        return true;
    };

    private changeView(view: SelectIDView, selected?: string[]): void {
        this.setState({ view, selected: selected || this.state.selected });
    }

    private async onSelect(
        _selected: string | string[],
        name: string | null,
        isDouble?: boolean,
        device?: CatalogDevice | null,
    ): Promise<void> {
        const selected: string[] = Array.isArray(_selected) ? _selected : [_selected];

        if (
            JSON.stringify(selected) !== JSON.stringify(this.state.selected) ||
            (device || null) !== this.state.device
        ) {
            let selectionAllowed = true;
            if (this.props.onSelectConfirm) {
                const objects: Record<string, ioBroker.Object | null | undefined> = {};
                for (const id of selected) {
                    try {
                        objects[id] = await this.props.socket.getObject(id);
                    } catch {
                        // ignore
                    }
                }

                selectionAllowed = await this.props.onSelectConfirm(selected, objects);
            }

            this.setState(
                { selected, name, selectionBlocked: !selectionAllowed, device: device || null },
                () => isDouble && this.handleOk(),
            );
        } else if (isDouble) {
            this.handleOk();
        }
    }

    private renderViewSwitch(): React.JSX.Element | null {
        if (!this.devicesPossible || !this.state.view) {
            return null;
        }
        const views: { view: SelectIDView; label: string; icon: React.JSX.Element }[] = [
            { view: 'objects', label: I18n.t('ra_Objects'), icon: <IconObjects fontSize="small" /> },
            { view: 'rooms', label: I18n.t('ra_Rooms'), icon: <IconRoom size={20} /> },
            { view: 'functions', label: I18n.t('ra_Functions'), icon: <IconFunctions fontSize="small" /> },
        ];
        return (
            <ToggleButtonGroup
                size="small"
                exclusive
                value={this.state.view}
                onChange={(_e, view: SelectIDView | null) => {
                    if (view) {
                        ((window as any)._localStorage || window.localStorage).setItem(this.viewKey, view);
                        this.changeView(view);
                    }
                }}
                sx={{ flexShrink: 0 }}
            >
                {views.map(item => (
                    <ToggleButton
                        key={item.view}
                        value={item.view}
                        sx={{ gap: 0.5, py: 0.25, textTransform: 'none' }}
                    >
                        <Tooltip title={item.label}>
                            <Box sx={{ display: 'flex' }}>{item.icon}</Box>
                        </Tooltip>
                        <Box
                            component="span"
                            sx={{ display: { xs: 'none', md: 'inline' } }}
                        >
                            {item.label}
                        </Box>
                    </ToggleButton>
                ))}
            </ToggleButtonGroup>
        );
    }

    handleCancel(): void {
        this.props.onClose();
    }

    handleOk(): void {
        const device =
            !this.props.multiSelect && this.state.device && this.state.selected.length === 1
                ? this.state.device
                : undefined;
        if (device) {
            this.props.onOk(this.state.selected[0], this.state.name, device);
        } else {
            this.props.onOk(
                this.props.multiSelect ? this.state.selected : this.state.selected[0] || '',
                this.state.name,
            );
        }
        this.props.onClose();
    }

    private renderContent(): React.JSX.Element | null {
        if (!this.state.view) {
            return null;
        }
        if (this.state.view !== 'objects') {
            return (
                <DeviceSelector
                    socket={this.props.socket}
                    view={this.state.view}
                    lang={this.props.lang || I18n.getLanguage()}
                    theme={this.props.theme}
                    dialogName={this.dialogName}
                    selected={this.state.selected}
                    multiSelect={this.props.multiSelect}
                    allowDevice={this.props.allowDevice}
                    deviceTypes={this.props.deviceTypes}
                    expertMode={this.props.expertMode !== undefined ? this.props.expertMode : this.state.expertMode}
                    showExpertButton={
                        this.props.expertMode === undefined &&
                        (this.props.showExpertButton !== undefined ? this.props.showExpertButton : true)
                    }
                    onExpertModeChange={expertMode => this.setState({ expertMode })}
                    stateFilter={this.stateFilter}
                    root={this.props.root}
                    isFloatComma={this.props.isFloatComma}
                    onSelect={(selected, name, device, isDouble) => this.onSelect(selected, name, isDouble, device)}
                    onShowInTree={id => this.changeView('objects', id && !this.props.multiSelect ? [id] : undefined)}
                    onAllLoaded={() => this.setState({ allLoaded: true })}
                />
            );
        }
        return (
            <ObjectBrowser
                foldersFirst={this.props.foldersFirst}
                imagePrefix={this.props.imagePrefix || this.props.prefix} // prefix is for back compatibility
                dateFormat={this.props.dateFormat}
                defaultFilters={this.filters}
                dialogName={this.dialogName}
                isFloatComma={this.props.isFloatComma}
                showExpertButton={this.props.showExpertButton !== undefined ? this.props.showExpertButton : true}
                expertMode={this.props.expertMode}
                defaultExpertMode={this.state.expertMode}
                // style={{ width: '100%', height: '100%' }}
                columns={this.props.columns || ['name', 'type', 'role', 'room', 'func', 'val']}
                types={
                    this.props.types
                        ? Array.isArray(this.props.types)
                            ? this.props.types
                            : [this.props.types]
                        : ['state']
                }
                root={this.props.root}
                t={I18n.t}
                lang={this.props.lang || I18n.getLanguage()}
                socket={this.props.socket}
                selected={this.state.selected}
                multiSelect={this.props.multiSelect}
                notEditable={this.props.notEditable === undefined ? true : this.props.notEditable}
                // name={this.state.name}
                themeName={this.props.themeName || this.props.theme.name}
                themeType={this.props.themeType || this.props.theme.palette.mode}
                theme={this.props.theme}
                customFilter={this.props.customFilter}
                allowNonObjects={this.props.allowNonObjects}
                onFilterChanged={(filterConfig: ObjectBrowserFilter) => {
                    this.filters = filterConfig;
                    if (filterConfig.expertMode !== undefined && filterConfig.expertMode !== this.state.expertMode) {
                        this.setState({ expertMode: !!filterConfig.expertMode });
                    }
                    ((window as any)._localStorage || window.localStorage).setItem(
                        this.dialogName,
                        JSON.stringify(filterConfig),
                    );
                }}
                onSelect={(selected: string | string[], name: string | null, isDouble?: boolean) =>
                    this.onSelect(selected, name, isDouble)
                }
                filterFunc={this.filterFunc}
                onAllLoaded={() => this.setState({ allLoaded: true })}
            />
        );
    }

    render(): JSX.Element {
        let title;
        if (this.state.name || this.state.selected.length) {
            if (this.state.selected.length === 1) {
                title = [
                    <span key="selected">
                        {I18n.t('ra_Selected')}
                        &nbsp;
                    </span>,
                    <span
                        key="id"
                        style={{ fontWeight: 'bold', fontStyle: 'italic' }}
                    >
                        {(this.state.name || this.state.selected[0]) +
                            (this.state.name ? ` [${this.state.selected[0]}]` : '')}
                    </span>,
                ];
            } else {
                title = [
                    <span key="selected">
                        {I18n.t('ra_Selected')}
                        &nbsp;
                    </span>,
                    <span
                        key="id"
                        style={{ fontWeight: 'bold', fontStyle: 'italic' }}
                    >
                        {I18n.t('%s items', this.state.selected.length.toString())}
                    </span>,
                ];
            }
        } else {
            title = this.props.title || I18n.t('ra_Please select object ID...');
        }

        return (
            <Dialog
                onClose={() => {}}
                maxWidth={false}
                style={{ zIndex: this.props.zIndex || undefined }}
                sx={{
                    '& .MuiDialog-paper': {
                        height: '95%',
                        p: '4px',
                        width: '100%',
                        maxWidth: '100%',
                        maxHeight: 'calc(100% - 16px)',
                    },
                }}
                fullWidth
                open={!0}
                aria-labelledby="ar_dialog_selectid_title"
            >
                <DialogTitle
                    id="ar_dialog_selectid_title"
                    style={{ display: 'flex', alignItems: 'center', gap: 16 }}
                >
                    <Box
                        component="span"
                        sx={{
                            flex: 1,
                            minWidth: 0,
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                        }}
                    >
                        {title}
                    </Box>
                    {this.renderViewSwitch()}
                </DialogTitle>
                <DialogContent
                    style={{
                        height: '100%',
                        overflow: 'hidden',
                        padding: '8px 4px',
                    }}
                >
                    {this.renderContent()}
                </DialogContent>
                <DialogActions>
                    <Button
                        id={`ar_dialog_selectid_ok_${this.props.dialogName || ''}`}
                        variant="contained"
                        onClick={() => this.handleOk()}
                        startIcon={<IconOk />}
                        disabled={!this.state.allLoaded || !this.state.selected.length || this.state.selectionBlocked}
                        color="primary"
                    >
                        {this.props.ok || I18n.t('ra_Ok')}
                    </Button>
                    <Button
                        id={`ar_dialog_selectid_cancel_${this.props.dialogName || ''}`}
                        color="grey"
                        variant="contained"
                        onClick={() => this.handleCancel()}
                        startIcon={<IconCancel />}
                    >
                        {this.props.cancel || I18n.t('ra_Cancel')}
                    </Button>
                </DialogActions>
            </Dialog>
        );
    }
}
