/**
 * Copyright 2026 Denis Haev (bluefox) <dogafox@gmail.com>
 *
 * MIT License
 *
 */
import React, { useCallback, useEffect, useMemo, useRef, useState, type JSX } from 'react';

import { Box, Button, Checkbox, IconButton, InputAdornment, LinearProgress, TextField, Tooltip } from '@mui/material';
import {
    AccountTree as IconTree,
    Close as IconClear,
    ExpandMore as IconExpanded,
    ChevronRight as IconCollapsed,
    Search as IconSearch,
    Category as IconFunction,
    Circle as IconStateDefault,
} from '@mui/icons-material';

import {
    detectDevicesAsync,
    type CatalogDevice,
    type CatalogEnum,
    type DeviceCatalog,
    Types,
} from '@iobroker/type-detector';

import type { Connection } from '../Connection';
import { I18n } from '../i18n';
import type { IobTheme } from '../types';
import { Utils } from './Utils';
import { Icon } from './Icon';
import { DeviceTypeIcon } from './DeviceType/DeviceTypeIcon';
import { STATES_NAME_ICONS } from './DeviceType/DeviceTypeOptions';
import { IconExpertMode } from './AnimatedIcons/IconExpertMode';
import { IconRoom } from '../icons/IconRoom';

export type DeviceSelectorView = 'rooms' | 'functions';

/** The id the devices without a room, or without a function, are listed under */
const NO_GROUP = '';

/** How long a catalog is used again, if the objects did not change, in ms */
const CACHE_TTL = 60_000;

/** At most this many main states are subscribed for the values in the list */
const MAX_SUBSCRIBED = 300;

/** State names of type-detector with a translation `ra_state_<NAME>` */
const STATE_LABELS = [
    'SET',
    'ACTUAL',
    'ON',
    'ON_SET',
    'ON_ACTUAL',
    'OPEN',
    'CLOSE',
    'STOP',
    'DIRECTION',
    'WORKING',
    'UNREACH',
    'LOWBAT',
    'MAINTAIN',
    'ERROR',
    'BATTERY',
    'HUMIDITY',
    'TEMPERATURE',
    'BRIGHTNESS',
    'DIMMER',
    'POWER',
    'MODE',
    'BOOST',
    'PARTY',
    'HUE',
    'SATURATION',
    'ELECTRIC_POWER',
    'CURRENT',
    'VOLTAGE',
    'CONSUMPTION',
    'FREQUENCY',
    'MUTE',
    'VOLUME',
    'PRESS',
    'PRESS_LONG',
    'RSSI',
    'TILT_SET',
    'TILT_ACTUAL',
    'CONNECTED',
    'STATE',
    'PAUSE',
    'PRESSURE',
];

let cache: { objects: Record<string, ioBroker.Object>; lang: string; ts: number; catalog: DeviceCatalog } | null = null;

/**
 * Connections whose objects were read from the server once.
 *
 * Without `update`, `getObjects()` answers from the cache of the connection, and that cache is not complete unless
 * someone filled it: `doNotLoadAllObjects` is the default, so it holds only `system.config` (web) or nothing at all
 * (admin). The ObjectBrowser reads with `update` on its first mount, but it cannot be relied upon here - the dialog
 * may open in a room before the tree was ever shown, and admin loads the tree through its objects worker, which
 * leaves the cache of the connection empty.
 */
const objectsRead = new WeakSet<Connection>();

export interface DeviceSelectorProps {
    socket: Connection;
    /** Group the devices by room or by function */
    view: DeviceSelectorView;
    lang: ioBroker.Languages;
    theme: IobTheme;
    /** The name of the dialog, to remember the last room or function */
    dialogName: string;
    /** The selected state IDs */
    selected: string[];
    multiSelect?: boolean;
    /** A click on a device selects it as a whole: its main state, and the device as third argument */
    allowDevice?: boolean;
    /** Only these kinds of devices */
    deviceTypes?: Types[];
    /** Hide the states with `common.expert`, as long as false */
    expertMode: boolean;
    /** Show the button for the expert mode */
    showExpertButton?: boolean;
    onExpertModeChange: (expertMode: boolean) => void;
    /** The filters of the caller: a state that does not pass is not shown */
    stateFilter?: (obj: ioBroker.StateObject) => boolean;
    /** Only states below this ID */
    root?: string;
    isFloatComma?: boolean;
    onSelect: (selected: string[], name: string | null, device: CatalogDevice | null, isDouble?: boolean) => void;
    /** Switch to the tree, with this ID selected */
    onShowInTree: (id?: string) => void;
    /** Called once the devices are known */
    onAllLoaded?: () => void;
}

interface Group extends CatalogEnum {
    depth: number;
}

interface StateRow {
    /** The name type-detector gives the state, like `SET`, or '' for a state that is in no device */
    name: string;
    id: string;
    label: string;
    objName: string;
    expert: boolean;
    obj: ioBroker.StateObject;
}

interface DeviceRow {
    device: CatalogDevice;
    states: StateRow[];
    /** How many states are hidden, as they are for experts only */
    hiddenExpert: number;
}

function getText(text: ioBroker.StringOrTranslated | undefined, lang: ioBroker.Languages): string {
    if (!text) {
        return '';
    }
    if (typeof text === 'object') {
        return text[lang] || text.en || '';
    }
    return String(text);
}

/** `SET` is a setpoint only for a thermostat: a light is switched with it, a button pushed, a blind moved */
function stateLabel(name: string, type?: Types): string {
    if (name === 'SET' && type) {
        if (type === Types.thermostat || type === Types.airCondition) {
            return I18n.t('ra_state_SET');
        }
        if (type === Types.button) {
            return I18n.t('ra_state_PUSH');
        }
        if (type === Types.light || type === Types.socket) {
            return I18n.t('ra_state_ON');
        }
        return I18n.t('ra_state_CONTROL');
    }
    return STATE_LABELS.includes(name) ? I18n.t(`ra_state_${name}`) : name;
}

/** Parents before their children, which follow right after them */
function buildGroups(enums: CatalogEnum[]): Group[] {
    const byParent = new Map<string, CatalogEnum[]>();
    for (const item of enums) {
        const parent = item.parent || '';
        const list = byParent.get(parent);
        if (list) {
            list.push(item);
        } else {
            byParent.set(parent, [item]);
        }
    }
    const result: Group[] = [];
    const walk = (parent: string, depth: number): void => {
        for (const item of byParent.get(parent) || []) {
            result.push({ ...item, depth });
            walk(item.id, depth + 1);
        }
    };
    walk('', 0);
    return result;
}

function inGroup(places: string[], groupId: string): boolean {
    if (groupId === NO_GROUP) {
        return !places.length;
    }
    return places.some(place => place === groupId || place.startsWith(`${groupId}.`));
}

function formatValue(
    obj: ioBroker.StateObject | undefined,
    state: ioBroker.State | null | undefined,
    isFloatComma?: boolean,
): string {
    if (!obj || !state || state.val === null || state.val === undefined) {
        return '';
    }
    const states = Utils.getStates(obj);
    const val = state.val;
    if (states?.[String(val)] !== undefined) {
        return states[String(val)];
    }
    if (typeof val === 'number') {
        let text = String(Math.round(val * 100) / 100);
        if (isFloatComma) {
            text = text.replace('.', ',');
        }
        return obj.common.unit ? `${text} ${obj.common.unit}` : text;
    }
    if (typeof val === 'boolean') {
        return I18n.t(val ? 'ra_true' : 'ra_false');
    }
    const text = typeof val === 'object' ? JSON.stringify(val) : String(val);
    return text.length > 40 ? `${text.substring(0, 40)}…` : text;
}

const styles: Record<string, any> = {
    root: { display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 },
    toolbar: { display: 'flex', alignItems: 'center', gap: 1, px: 1, pb: 1 },
    body: { display: 'flex', flex: 1, minHeight: 0, gap: 1 },
    groups: (theme: IobTheme) => ({
        width: { xs: 110, sm: 220 },
        flexShrink: 0,
        overflowY: 'auto',
        borderRight: `1px solid ${theme.palette.divider}`,
    }),
    group: (theme: IobTheme, selected: boolean) => ({
        display: 'flex',
        alignItems: 'center',
        gap: 1,
        py: 0.75,
        pr: 1,
        cursor: 'pointer',
        borderRadius: 1,
        background: selected ? theme.palette.action.selected : undefined,
        '&:hover': { background: theme.palette.action.hover },
    }),
    groupIcon: { width: 20, height: 20, flexShrink: 0 },
    groupName: { flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: 14 },
    count: { fontSize: 12, opacity: 0.6 },
    list: { flex: 1, overflowY: 'auto', minWidth: 0 },
    device: (theme: IobTheme, selected: boolean) => ({
        display: 'flex',
        alignItems: 'center',
        gap: 1,
        minHeight: 40,
        pr: 1,
        cursor: 'pointer',
        borderTop: `1px solid ${theme.palette.divider}`,
        background: selected ? theme.palette.action.selected : undefined,
        '&:hover': { background: selected ? theme.palette.action.selected : theme.palette.action.hover },
    }),
    state: (theme: IobTheme, selected: boolean) => ({
        display: 'flex',
        alignItems: 'center',
        gap: 1,
        minHeight: 36,
        pl: 5,
        pr: 1,
        cursor: 'pointer',
        background: selected ? theme.palette.action.selected : undefined,
        '&:hover': { background: selected ? theme.palette.action.selected : theme.palette.action.hover },
    }),
    names: { flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', lineHeight: 1.2 },
    name: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
    secondary: {
        fontSize: 12,
        opacity: 0.7,
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
    },
    id: { fontSize: 11, opacity: 0.55, fontFamily: 'monospace', overflow: 'hidden', textOverflow: 'ellipsis' },
    value: { fontSize: 13, opacity: 0.85, whiteSpace: 'nowrap', maxWidth: 160, overflow: 'hidden', textAlign: 'right' },
    stateIcon: { width: 18, height: 18, flexShrink: 0, opacity: 0.8 },
    deviceIcon: { width: 24, height: 24, flexShrink: 0 },
    expert: (theme: IobTheme) => ({
        fontSize: 10,
        px: 0.5,
        borderRadius: 0.5,
        border: `1px solid ${theme.palette.expert}`,
        color: theme.palette.expert,
        whiteSpace: 'nowrap',
    }),
    hint: { pl: 5, py: 0.75, fontSize: 13 },
    link: (theme: IobTheme) => ({
        color: theme.palette.primary.main,
        cursor: 'pointer',
        textDecoration: 'underline',
        background: 'none',
        border: 0,
        p: 0,
        font: 'inherit',
    }),
    empty: { p: 2, opacity: 0.8 },
    otherHeader: (theme: IobTheme) => ({
        display: 'flex',
        alignItems: 'center',
        gap: 1,
        minHeight: 36,
        cursor: 'pointer',
        borderTop: `1px solid ${theme.palette.divider}`,
        fontStyle: 'italic',
    }),
};

/**
 * The devices that type-detector finds, by room or by function: a second way to the states besides the tree.
 *
 * What comes back are state IDs, as from the tree, so callers need not change. With `allowDevice`, a device can be
 * chosen as a whole.
 */
export function DeviceSelector(props: DeviceSelectorProps): JSX.Element {
    const { socket, view, lang, theme, selected, expertMode, onSelect, deviceTypes, root, stateFilter } = props;

    const [catalog, setCatalog] = useState<DeviceCatalog | null>(null);
    const [objects, setObjects] = useState<Record<string, ioBroker.Object> | null>(null);
    const [progress, setProgress] = useState(0);
    const [error, setError] = useState('');
    const [search, setSearch] = useState('');
    const [expanded, setExpanded] = useState<string[]>([]);
    const [otherOpened, setOtherOpened] = useState(false);
    const [values, setValues] = useState<Record<string, ioBroker.State | null | undefined>>({});
    const storageKey = `${props.dialogName}.${view}`;
    const [groupId, setGroupId] = useState<string | null>(null);
    // Rooms and functions have groups of their own. The dialog keeps this component when it switches between them,
    // so the group of the other view has to go, and the start group is chosen anew for this one.
    const [groupView, setGroupView] = useState(view);
    if (groupView !== view) {
        setGroupView(view);
        setGroupId(null);
    }

    const onAllLoaded = useRef(props.onAllLoaded);
    useEffect(() => {
        onAllLoaded.current = props.onAllLoaded;
    });
    const selectedRef = useRef<HTMLDivElement | null>(null);
    const scrolled = useRef(false);

    // read the objects and find the devices
    useEffect(() => {
        const controller = new AbortController();
        (async (): Promise<void> => {
            const allObjects = (await socket.getObjects(!objectsRead.has(socket), true)) || {};
            objectsRead.add(socket);
            setObjects(allObjects);
            if (cache?.objects === allObjects && cache.lang === lang && Date.now() - cache.ts < CACHE_TTL) {
                setCatalog(cache.catalog);
                return;
            }
            const result = await detectDevicesAsync(allObjects, {
                lang,
                chunk: 20,
                signal: controller.signal,
                onProgress: (done, total) => setProgress(total ? done / total : 1),
            });
            cache = { objects: allObjects, lang, ts: Date.now(), catalog: result };
            setCatalog(result);
        })().catch(e => {
            if (e?.name !== 'AbortError') {
                console.error(`Cannot detect devices: ${e}`);
                setError(String(e?.message || e));
            }
        });
        return () => controller.abort();
    }, [socket, lang]);

    useEffect(() => {
        if (catalog) {
            onAllLoaded.current?.();
        }
    }, [catalog]);

    const groups = useMemo<Group[]>(() => {
        if (!catalog) {
            return [];
        }
        return buildGroups(view === 'rooms' ? catalog.rooms : catalog.functions);
    }, [catalog, view]);

    const placesOf = useCallback(
        (item: { rooms: string[]; functions: string[] }): string[] => (view === 'rooms' ? item.rooms : item.functions),
        [view],
    );

    const query = search.trim().toLowerCase();

    // the states of every device that may be shown, with the filters of the caller, the expert mode and the search
    const rows = useMemo<DeviceRow[]>(() => {
        if (!catalog || !objects) {
            return [];
        }
        const result: DeviceRow[] = [];
        for (const device of catalog.devices) {
            if (deviceTypes?.length && !deviceTypes.includes(device.type)) {
                continue;
            }
            const nameMatches = !query || device.name.toLowerCase().includes(query);
            const row: DeviceRow = { device, states: [], hiddenExpert: 0 };
            for (const [name, id] of Object.entries(device.states)) {
                const obj = objects[id] as ioBroker.StateObject | undefined;
                if (obj?.type !== 'state') {
                    continue;
                }
                if (root && !id.startsWith(`${root}.`)) {
                    continue;
                }
                if (stateFilter && !stateFilter(obj)) {
                    continue;
                }
                const label = stateLabel(name, device.type);
                const objName = getText(obj.common?.name, lang);
                if (
                    !nameMatches &&
                    !label.toLowerCase().includes(query) &&
                    !objName.toLowerCase().includes(query) &&
                    !id.toLowerCase().includes(query)
                ) {
                    continue;
                }
                const expert = device.expert.includes(name);
                // a state that is already chosen stays visible
                if (expert && !expertMode && !selected.includes(id)) {
                    row.hiddenExpert++;
                    continue;
                }
                row.states.push({ name, id, label, objName, expert, obj });
            }
            if (row.states.length || row.hiddenExpert) {
                result.push(row);
            }
        }
        return result;
    }, [catalog, objects, deviceTypes, root, stateFilter, query, expertMode, selected, lang]);

    const otherRows = useMemo<(StateRow & { rooms: string[]; functions: string[] })[]>(() => {
        if (!catalog || !objects) {
            return [];
        }
        const result: (StateRow & { rooms: string[]; functions: string[] })[] = [];
        for (const item of catalog.other) {
            const obj = objects[item.id] as ioBroker.StateObject | undefined;
            if (obj?.type !== 'state') {
                continue;
            }
            if (root && !item.id.startsWith(`${root}.`)) {
                continue;
            }
            if (stateFilter && !stateFilter(obj)) {
                continue;
            }
            if (item.expert && !expertMode && !selected.includes(item.id)) {
                continue;
            }
            const objName = getText(obj.common?.name, lang) || item.name;
            if (query && !objName.toLowerCase().includes(query) && !item.id.toLowerCase().includes(query)) {
                continue;
            }
            result.push({
                name: '',
                id: item.id,
                label: objName,
                objName,
                expert: !!item.expert,
                obj,
                rooms: item.rooms,
                functions: item.functions,
            });
        }
        return result;
    }, [catalog, objects, root, stateFilter, expertMode, selected, query, lang]);

    const visibleRows = useMemo(() => rows.filter(row => row.states.length), [rows]);

    // the rooms or functions with the number of their devices
    const counts = useMemo(() => {
        const result = new Map<string, number>();
        for (const group of groups) {
            result.set(group.id, visibleRows.filter(row => inGroup(placesOf(row.device), group.id)).length);
        }
        result.set(NO_GROUP, visibleRows.filter(row => inGroup(placesOf(row.device), NO_GROUP)).length);
        return result;
    }, [groups, visibleRows, placesOf]);

    const showNoGroup = !!counts.get(NO_GROUP) || otherRows.some(row => !placesOf(row).length);

    // a room without anything to choose in it, or in the rooms inside it, is left out
    const shownGroups = useMemo(
        () => groups.filter(group => counts.get(group.id) || otherRows.some(row => inGroup(placesOf(row), group.id))),
        [groups, counts, otherRows, placesOf],
    );

    // where to start: the room of the selected state, the last one, or the first one
    useEffect(() => {
        if (!catalog || groupId !== null) {
            return;
        }
        let start: string | undefined;
        if (selected.length) {
            const device = catalog.devices.find(item => Object.values(item.states).includes(selected[0]));
            const other = device ? undefined : catalog.other.find(item => item.id === selected[0]);
            if (device) {
                start = placesOf(device)[0] ?? NO_GROUP;
                setExpanded([device.id]);
            } else if (other) {
                start = placesOf(other)[0] ?? NO_GROUP;
                setOtherOpened(true);
            }
        }
        if (start === undefined) {
            const stored = ((window as any)._localStorage || window.localStorage).getItem(storageKey);
            if (stored !== null && (stored === NO_GROUP || shownGroups.find(group => group.id === stored))) {
                start = stored;
            }
        }
        setGroupId(start ?? shownGroups[0]?.id ?? NO_GROUP);
    }, [catalog, shownGroups, groupId, selected, placesOf, storageKey]);

    const selectGroup = (id: string): void => {
        setGroupId(id);
        setOtherOpened(false);
        ((window as any)._localStorage || window.localStorage).setItem(storageKey, id);
    };

    // with a search, the devices of all rooms are listed
    const shownRows = useMemo(
        () =>
            query
                ? visibleRows
                : groupId === null
                  ? []
                  : visibleRows.filter(row => inGroup(placesOf(row.device), groupId)),
        [query, visibleRows, groupId, placesOf],
    );
    const shownOther = useMemo(
        () => (query ? otherRows : groupId === null ? [] : otherRows.filter(row => inGroup(placesOf(row), groupId))),
        [query, otherRows, groupId, placesOf],
    );
    const hiddenDevices = useMemo(
        () =>
            rows.filter(
                row =>
                    !row.states.length &&
                    row.hiddenExpert &&
                    (query || (groupId !== null && inGroup(placesOf(row.device), groupId))),
            ).length,
        [rows, query, groupId, placesOf],
    );

    // the values: the main state of every device in the list, and every state that is open
    const subscribeKey = useMemo(() => {
        const ids = new Set<string>();
        for (const row of shownRows) {
            if (ids.size >= MAX_SUBSCRIBED) {
                break;
            }
            const main = row.states.find(state => state.id === row.device.mainStateId) || row.states[0];
            ids.add(main.id);
            if (expanded.includes(row.device.id)) {
                row.states.forEach(state => ids.add(state.id));
            }
        }
        if (otherOpened || query) {
            shownOther.slice(0, MAX_SUBSCRIBED).forEach(row => ids.add(row.id));
        }
        return [...ids].sort().join('\n');
    }, [shownRows, shownOther, expanded, otherOpened, query]);

    const pending = useRef<Record<string, ioBroker.State | null | undefined>>({});
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const onStateChange = useCallback((id: string, state: ioBroker.State | null | undefined): void => {
        pending.current[id] = state;
        timer.current ||= setTimeout(() => {
            timer.current = null;
            const changed = pending.current;
            pending.current = {};
            setValues(old => ({ ...old, ...changed }));
        }, 200);
    }, []);

    useEffect(() => {
        const ids = subscribeKey ? subscribeKey.split('\n') : [];
        if (!ids.length) {
            return;
        }
        void socket.subscribeState(ids, onStateChange);
        return () => socket.unsubscribeState(ids, onStateChange);
    }, [socket, subscribeKey, onStateChange]);

    useEffect(
        () => () => {
            if (timer.current) {
                clearTimeout(timer.current);
                timer.current = null;
            }
        },
        [],
    );

    // the selected state comes into view once
    useEffect(() => {
        if (!scrolled.current && selectedRef.current) {
            scrolled.current = true;
            selectedRef.current.scrollIntoView({ block: 'nearest' });
        }
    });

    const toggleExpanded = (id: string): void =>
        setExpanded(old => (old.includes(id) ? old.filter(item => item !== id) : [...old, id]));

    const groupName = (id: string): string =>
        groups.find(group => group.id === id)?.name ||
        (id === NO_GROUP ? I18n.t(view === 'rooms' ? 'ra_Without room' : 'ra_Without function') : id);

    const onStateClick = (row: StateRow, isDouble?: boolean): void => {
        if (props.multiSelect) {
            if (isDouble) {
                return;
            }
            onSelect(
                selected.includes(row.id) ? selected.filter(id => id !== row.id) : [...selected, row.id],
                null,
                null,
            );
        } else {
            onSelect([row.id], row.objName || null, null, isDouble);
        }
    };

    const onDeviceClick = (row: DeviceRow, isDouble?: boolean): void => {
        if (props.allowDevice && !props.multiSelect) {
            const main = row.states.find(state => state.id === row.device.mainStateId) || row.states[0];
            onSelect([main.id], row.device.name, row.device, isDouble);
        } else if (!isDouble) {
            toggleExpanded(row.device.id);
        }
    };

    const onDeviceCheck = (row: DeviceRow): void => {
        const ids = row.states.map(state => state.id);
        const all = ids.every(id => selected.includes(id));
        onSelect(
            all ? selected.filter(id => !ids.includes(id)) : [...selected, ...ids.filter(id => !selected.includes(id))],
            null,
            null,
        );
    };

    const renderExpertButton = (): JSX.Element | null =>
        props.showExpertButton ? (
            <Tooltip title={I18n.t('ra_expertMode')}>
                <IconButton
                    size="small"
                    onClick={() => props.onExpertModeChange(!expertMode)}
                    style={{ color: expertMode ? theme.palette.expert : undefined }}
                >
                    <IconExpertMode active={expertMode} />
                </IconButton>
            </Tooltip>
        ) : null;

    const renderExpertHint = (count: number, style?: Record<string, any>): JSX.Element | null =>
        count && !expertMode ? (
            <Box sx={{ ...styles.hint, ...style }}>
                <Box
                    component="button"
                    sx={styles.link(theme)}
                    onClick={() => props.onExpertModeChange(true)}
                >
                    {I18n.t('ra_%s more only in expert mode', count.toString())}
                </Box>
            </Box>
        ) : null;

    const renderState = (row: StateRow, places?: string): JSX.Element => {
        const isSelected = selected.includes(row.id);
        const StateIcon = (row.name && STATES_NAME_ICONS[row.name]) || null;
        return (
            <Box
                key={row.id + row.name}
                ref={isSelected ? selectedRef : undefined}
                sx={styles.state(theme, isSelected)}
                onClick={() => onStateClick(row)}
                onDoubleClick={() => onStateClick(row, true)}
                title={row.id}
            >
                {props.multiSelect ? (
                    <Checkbox
                        size="small"
                        checked={isSelected}
                        sx={{ p: 0 }}
                        tabIndex={-1}
                    />
                ) : null}
                {StateIcon ? (
                    <StateIcon style={styles.stateIcon} />
                ) : (
                    <IconStateDefault sx={{ ...styles.stateIcon, transform: 'scale(0.4)' }} />
                )}
                <Box sx={styles.names}>
                    <Box sx={styles.name}>
                        {row.label}
                        {row.objName && row.objName !== row.label ? (
                            <Box
                                component="span"
                                sx={{ ...styles.secondary, ml: 1 }}
                            >
                                {row.objName}
                            </Box>
                        ) : null}
                    </Box>
                    <Box sx={styles.id}>{places ? `${places} · ${row.id}` : row.id}</Box>
                </Box>
                {row.expert ? <Box sx={styles.expert(theme)}>{I18n.t('ra_Expert')}</Box> : null}
                <Box sx={styles.value}>{formatValue(row.obj, values[row.id], props.isFloatComma)}</Box>
            </Box>
        );
    };

    const renderDevice = (row: DeviceRow): JSX.Element => {
        const { device } = row;
        const isExpanded = expanded.includes(device.id) || (!!query && !device.name.toLowerCase().includes(query));
        const ids = row.states.map(state => state.id);
        const checkedCount = ids.filter(id => selected.includes(id)).length;
        const main = row.states.find(state => state.id === device.mainStateId) || row.states[0];
        const deviceSelected = !!props.allowDevice && !props.multiSelect && selected[0] === main.id;
        // in a list of rooms, the functions tell what it is; with a search, the rooms tell where it is
        const places = (query ? device.rooms : view === 'rooms' ? device.functions : device.rooms)
            .map(
                id =>
                    (catalog?.rooms.find(item => item.id === id) || catalog?.functions.find(item => item.id === id))
                        ?.name || id,
            )
            .join(', ');

        return (
            <React.Fragment key={device.id}>
                <Box
                    sx={styles.device(theme, deviceSelected)}
                    ref={deviceSelected ? selectedRef : undefined}
                    onClick={() => onDeviceClick(row)}
                    onDoubleClick={() => onDeviceClick(row, true)}
                >
                    <IconButton
                        size="small"
                        onClick={e => {
                            e.stopPropagation();
                            toggleExpanded(device.id);
                        }}
                    >
                        {isExpanded ? <IconExpanded fontSize="small" /> : <IconCollapsed fontSize="small" />}
                    </IconButton>
                    {props.multiSelect ? (
                        <Tooltip title={I18n.t('ra_Whole device')}>
                            <Checkbox
                                size="small"
                                sx={{ p: 0 }}
                                checked={!!checkedCount && checkedCount === ids.length}
                                indeterminate={!!checkedCount && checkedCount < ids.length}
                                onClick={e => {
                                    e.stopPropagation();
                                    onDeviceCheck(row);
                                }}
                            />
                        </Tooltip>
                    ) : null}
                    <DeviceTypeIcon
                        type={device.type}
                        title
                        style={styles.deviceIcon}
                    />
                    <Box sx={styles.names}>
                        <Box sx={{ ...styles.name, fontWeight: 500 }}>{device.name}</Box>
                        {places ? <Box sx={styles.secondary}>{places}</Box> : null}
                    </Box>
                    <Box sx={styles.value}>{formatValue(main.obj, values[main.id], props.isFloatComma)}</Box>
                    <Tooltip title={I18n.t('ra_Show in object tree')}>
                        <IconButton
                            size="small"
                            onClick={e => {
                                e.stopPropagation();
                                props.onShowInTree(ids.find(id => selected.includes(id)) || main.id);
                            }}
                        >
                            <IconTree fontSize="small" />
                        </IconButton>
                    </Tooltip>
                </Box>
                {isExpanded ? row.states.map(state => renderState(state)) : null}
                {isExpanded ? renderExpertHint(row.hiddenExpert) : null}
            </React.Fragment>
        );
    };

    const renderOther = (): JSX.Element | null => {
        if (!shownOther.length) {
            return null;
        }
        const opened = otherOpened || !!query;
        return (
            <>
                <Box
                    sx={styles.otherHeader(theme)}
                    onClick={() => setOtherOpened(!otherOpened)}
                >
                    <IconButton size="small">
                        {opened ? <IconExpanded fontSize="small" /> : <IconCollapsed fontSize="small" />}
                    </IconButton>
                    {I18n.t('ra_Other states')}
                    <Box sx={styles.count}>{shownOther.length}</Box>
                </Box>
                {opened
                    ? shownOther.map(row =>
                          renderState(row, query ? row.rooms.map(id => groupName(id)).join(', ') : undefined),
                      )
                    : null}
            </>
        );
    };

    const renderGroups = (): JSX.Element => (
        <Box sx={styles.groups(theme)}>
            {shownGroups.map(group => (
                <Box
                    key={group.id}
                    sx={styles.group(theme, !query && group.id === groupId)}
                    style={{ paddingLeft: 8 + group.depth * 16 }}
                    onClick={() => {
                        setSearch('');
                        selectGroup(group.id);
                    }}
                    title={group.id}
                >
                    {view === 'rooms' ? (
                        <IconRoom
                            id={group.id}
                            name={group.name}
                            icon={group.icon}
                            size={20}
                            style={{ flexShrink: 0 }}
                        />
                    ) : group.icon ? (
                        <Icon
                            src={group.icon}
                            style={styles.groupIcon}
                        />
                    ) : (
                        <IconFunction sx={styles.groupIcon} />
                    )}
                    <Box sx={styles.groupName}>{group.name}</Box>
                    <Box sx={styles.count}>{counts.get(group.id) || ''}</Box>
                </Box>
            ))}
            {showNoGroup ? (
                <Box
                    sx={{ ...styles.group(theme, !query && groupId === NO_GROUP), fontStyle: 'italic' }}
                    style={{ paddingLeft: 8 }}
                    onClick={() => {
                        setSearch('');
                        selectGroup(NO_GROUP);
                    }}
                >
                    <Box sx={styles.groupIcon} />
                    <Box sx={styles.groupName}>{groupName(NO_GROUP)}</Box>
                    <Box sx={styles.count}>{counts.get(NO_GROUP) || ''}</Box>
                </Box>
            ) : null}
        </Box>
    );

    const renderList = (): JSX.Element => {
        if (!shownRows.length && !shownOther.length) {
            return (
                <Box sx={styles.list}>
                    <Box sx={styles.empty}>
                        {query ? I18n.t('ra_Nothing found') : I18n.t('ra_No matching devices')}
                        {hiddenDevices && !expertMode ? (
                            <>
                                <br />
                                <Box
                                    component="button"
                                    sx={styles.link(theme)}
                                    onClick={() => props.onExpertModeChange(true)}
                                >
                                    {I18n.t('ra_Found only in expert mode: %s', hiddenDevices.toString())}
                                </Box>
                            </>
                        ) : null}
                    </Box>
                </Box>
            );
        }
        return (
            <Box sx={styles.list}>
                {shownRows.map(row => renderDevice(row))}
                {renderOther()}
                {renderExpertHint(hiddenDevices, { pl: 2 })}
            </Box>
        );
    };

    let content: JSX.Element;
    if (error) {
        content = <Box sx={styles.empty}>{error}</Box>;
    } else if (!catalog) {
        content = (
            <Box sx={styles.empty}>
                {I18n.t('ra_Detecting devices')}
                <LinearProgress
                    variant={progress ? 'determinate' : 'indeterminate'}
                    value={progress * 100}
                    sx={{ mt: 1 }}
                />
            </Box>
        );
    } else if (!groups.length && !showNoGroup) {
        content = (
            <Box sx={styles.empty}>
                {I18n.t(view === 'rooms' ? 'ra_No rooms yet' : 'ra_No functions yet')}
                <br />
                <Button
                    sx={{ mt: 1 }}
                    variant="outlined"
                    size="small"
                    startIcon={<IconTree />}
                    onClick={() => props.onShowInTree()}
                >
                    {I18n.t('ra_Show in object tree')}
                </Button>
            </Box>
        );
    } else {
        content = (
            <Box sx={styles.body}>
                {renderGroups()}
                {renderList()}
            </Box>
        );
    }

    return (
        <Box sx={styles.root}>
            <Box sx={styles.toolbar}>
                <TextField
                    variant="standard"
                    size="small"
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    placeholder={I18n.t('ra_Search devices and states')}
                    sx={{ flex: 1, maxWidth: 400 }}
                    slotProps={{
                        input: {
                            startAdornment: (
                                <InputAdornment position="start">
                                    <IconSearch fontSize="small" />
                                </InputAdornment>
                            ),
                            endAdornment: search ? (
                                <InputAdornment position="end">
                                    <IconButton
                                        size="small"
                                        onClick={() => setSearch('')}
                                    >
                                        <IconClear fontSize="small" />
                                    </IconButton>
                                </InputAdornment>
                            ) : null,
                        },
                    }}
                />
                {renderExpertButton()}
            </Box>
            {content}
        </Box>
    );
}
