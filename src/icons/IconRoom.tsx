import React from 'react';

import { Icon } from '../Components/Icon';
import { getIconRoomLook, isOwnRoomIcon } from '../Components/IconLibrary/rooms';
import { ROOM_LINE_ICONS } from '../Components/IconLibrary/roomLineIcons';

export interface IconRoomProps {
    /** Name of the room, e.g. "Wohnzimmer" */
    name?: string;
    /** ID of the room, e.g. enum.rooms.living_room */
    id?: string;
    /** `common.icon` of the room: a picture, file or emoji of the user stays */
    icon?: string | null;
    /** Width and height in pixels, default 24 */
    size?: number;
    /** Stroke width of the line icon on the view box of 24, default 2 */
    strokeWidth?: number;
    style?: React.CSSProperties;
    className?: string;
    title?: string;
}

/**
 * The icon of a room: the picture, file or emoji that the user picked, otherwise the line icon of
 * the kind of room, found from its name and ID. The detailed inline SVGs that the admin offers for
 * rooms give way to the line icon. Drawn in `currentColor`.
 */
export function IconRoom(props: IconRoomProps): React.JSX.Element {
    const size = props.size || 24;
    if (props.icon && isOwnRoomIcon(props.icon)) {
        return (
            <Icon
                src={props.icon}
                title={props.title}
                className={props.className}
                style={{ width: size, height: size, ...props.style }}
                styleUTF8={{ marginTop: 0, height: 'auto', lineHeight: 1, fontSize: size, ...props.style }}
            />
        );
    }
    const look = getIconRoomLook(props.name, props.id);
    if (!look && props.icon) {
        // an inline SVG of the user for a room of no known kind
        return (
            <Icon
                src={props.icon}
                title={props.title}
                className={props.className}
                style={{ width: size, height: size, ...props.style }}
            />
        );
    }
    const node = ROOM_LINE_ICONS[look?.icon || 'house'] || ROOM_LINE_ICONS.house;
    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={props.strokeWidth || 2}
            strokeLinecap="round"
            strokeLinejoin="round"
            className={props.className}
            role={props.title ? 'img' : undefined}
            aria-hidden={props.title ? undefined : true}
            style={{ display: 'block', flexShrink: 0, ...props.style }}
        >
            {props.title ? <title>{props.title}</title> : null}
            {node.map(([tag, attrs], i) => React.createElement(tag, { key: i, ...attrs }))}
        </svg>
    );
}
