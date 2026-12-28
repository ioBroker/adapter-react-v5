import React, { type JSX } from 'react';

/**
 * An SVG picture of a data URL, written into the page, so that `currentColor` is the color of the theme.
 *
 * Such a picture is not trusted: icons come from objects, that every adapter and every import can write. In the page
 * it could run scripts, load something from the internet or change the look of everything. So only a plain drawing is
 * written into the page. Every other picture is shown by `<img>`, where the browser runs and loads nothing.
 */

const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';
const DATA_SVG = /^data:image\/svg[^,]*?(;base64)?,([\s\S]*)$/i;
/** Only a part of the same picture */
const LOCAL_URL = /url\(\s*(["']?)#[\w:.-]+\1\s*\)/gi;

/** What a plain drawing consists of. No `style` (it is valid for the whole page), no links, no foreign content */
const DRAWING = new Set(
    (
        'svg g defs symbol use path rect circle ellipse line polyline polygon text tspan textPath marker pattern mask ' +
        'clipPath linearGradient radialGradient stop filter feBlend feColorMatrix feComponentTransfer feComposite ' +
        'feConvolveMatrix feDiffuseLighting feDisplacementMap feDistantLight feDropShadow feFlood feFuncA feFuncB ' +
        'feFuncG feFuncR feGaussianBlur feMerge feMergeNode feMorphology feOffset fePointLight feSpecularLighting ' +
        'feSpotLight feTile feTurbulence'
    ).split(' '),
);

/** Not visible, so it is just left out. The names with a colon are the notes of the drawing programs */
const NOTES = /^(?:title|desc|metadata)$|:/;

/** How something is painted: as an attribute and as a property of `style` */
const PAINT = (
    'color fill fill-opacity fill-rule stroke stroke-dasharray stroke-dashoffset stroke-linecap stroke-linejoin ' +
    'stroke-miterlimit stroke-opacity stroke-width opacity clip-path clip-rule mask filter marker-start marker-mid ' +
    'marker-end stop-color stop-opacity flood-color flood-opacity lighting-color color-interpolation ' +
    'color-interpolation-filters display visibility overflow paint-order vector-effect shape-rendering ' +
    'text-rendering text-anchor dominant-baseline alignment-baseline baseline-shift font-family font-size ' +
    'font-style font-weight font-stretch letter-spacing word-spacing transform transform-origin mix-blend-mode ' +
    'isolation'
).split(' ');

const PAINT_PROPERTIES = new Set(PAINT);

const ATTRIBUTES = new Set([
    ...PAINT,
    ...(
        'id d x y x1 y1 x2 y2 cx cy r rx ry fx fy fr dx dy rotate width height points viewBox preserveAspectRatio ' +
        'pathLength offset gradientUnits gradientTransform spreadMethod patternUnits patternContentUnits ' +
        'patternTransform clipPathUnits maskUnits maskContentUnits markerUnits markerWidth markerHeight refX refY ' +
        'orient textLength lengthAdjust startOffset filterUnits primitiveUnits in in2 result mode operator type ' +
        'values tableValues slope intercept amplitude exponent k1 k2 k3 k4 stdDeviation scale xChannelSelector ' +
        'yChannelSelector radius order kernelMatrix divisor bias targetX targetY edgeMode preserveAlpha ' +
        'surfaceScale diffuseConstant specularConstant specularExponent kernelUnitLength azimuth elevation z ' +
        'pointsAtX pointsAtY pointsAtZ limitingConeAngle baseFrequency numOctaves seed stitchTiles'
    ).split(' '),
]);

export interface InlineSvgPicture {
    /** The attributes of `<svg>` for React */
    attributes: Record<string, string>;
    /** Its style for React, if it has one */
    style?: React.CSSProperties;
    /** What is in `<svg>` */
    html: string;
}

function toCamelCase(name: string): string {
    return name.replace(/-([a-z])/g, (_all, letter: string) => letter.toUpperCase());
}

/** Whether a value refers to nothing outside of the picture */
function isLocal(value: string): boolean {
    return !/url\s*\(|image\s*\(|image-set|src\s*\(|\\/i.test(value.replace(LOCAL_URL, ''));
}

/** The properties of `style` that paint, or `null` if they refer to something outside of the picture */
function readStyle(element: SVGElement): Record<string, string> | null {
    const result: Record<string, string> = {};
    for (const name of Array.from(element.style)) {
        if (PAINT_PROPERTIES.has(name)) {
            const value = element.style.getPropertyValue(name);
            if (!isLocal(value)) {
                return null;
            }
            result[name] = value;
        }
    }
    return result;
}

/** Leaves only the drawing. `false` if the element is or refers to something else */
function cleanElement(element: Element, root: Element): boolean {
    if (element.namespaceURI !== SVG_NAMESPACE || !DRAWING.has(element.localName)) {
        return false;
    }

    const style = readStyle(element as SVGElement);
    if (!style) {
        return false;
    }

    for (const { name, value } of Array.from(element.attributes)) {
        if (name === 'href' || name === 'xlink:href') {
            if (!/^#[\w:.-]+$/.test(value)) {
                return false;
            }
            if (element.localName === 'use') {
                // copies of copies can become endless
                const target = Array.from(root.querySelectorAll('[id]')).find(el => el.id === value.substring(1));
                if (!target || target.localName === 'use' || target.querySelector('use')) {
                    return false;
                }
            }
        } else if (!ATTRIBUTES.has(name)) {
            element.removeAttribute(name);
        } else if (!isLocal(value)) {
            return false;
        }
    }

    const names = Object.keys(style);
    if (names.length) {
        element.setAttribute('style', names.map(name => `${name}: ${style[name]}`).join('; '));
    }

    return true;
}

function decode(src: string): string | null {
    const parts = DATA_SVG.exec(src);
    if (!parts) {
        return null;
    }
    if (!parts[1]) {
        return decodeURIComponent(parts[2]);
    }
    const binary = window.atob(parts[2]);
    return new TextDecoder().decode(Uint8Array.from(binary, char => char.charCodeAt(0)));
}

function readPicture(src: string): InlineSvgPicture | null {
    const text = decode(src);
    if (!text) {
        return null;
    }

    // The document has no window, so nothing is run or loaded in it. It must be parsed as HTML, because React
    // writes the result into the page as HTML too: read in two ways, a text could become an element.
    const svg = new DOMParser().parseFromString(text, 'text/html').querySelector('body > svg');
    if (!svg) {
        return null;
    }

    const walker = svg.ownerDocument.createTreeWalker(svg, NodeFilter.SHOW_COMMENT | NodeFilter.SHOW_ELEMENT);
    const notes: ChildNode[] = [];
    while (walker.nextNode()) {
        const node = walker.currentNode;
        if (node.nodeType === Node.COMMENT_NODE || NOTES.test((node as Element).localName)) {
            notes.push(node as ChildNode);
        }
    }
    notes.forEach(node => node.remove());

    if (![svg, ...Array.from(svg.querySelectorAll('*'))].every(element => cleanElement(element, svg))) {
        return null;
    }

    const attributes: Record<string, string> = {};
    for (const { name, value } of Array.from(svg.attributes)) {
        if (name !== 'style' && !name.endsWith('href')) {
            attributes[toCamelCase(name)] = value;
        }
    }

    const style = Object.entries(readStyle(svg as SVGElement) || {});

    return {
        attributes,
        style: style.length ? Object.fromEntries(style.map(([name, value]) => [toCamelCase(name), value])) : undefined,
        html: svg.innerHTML,
    };
}

/** The same icon is shown in many rows */
const cache = new Map<string, InlineSvgPicture | null>();
const MAX_CACHE = 500;

/**
 * Reads the SVG picture of a data URL
 *
 * @param src the data URL
 * @returns the drawing, safe to be written into the page, or `null` if the picture must be shown by `<img>`
 */
export function getInlineSvg(src: string): InlineSvgPicture | null {
    let picture = cache.get(src);
    if (picture === undefined) {
        try {
            picture = readPicture(src);
        } catch {
            // not a valid data URL
            picture = null;
        }
        if (cache.size >= MAX_CACHE) {
            cache.clear();
        }
        cache.set(src, picture);
    }
    return picture;
}

function escapeHtml(text: string): string {
    return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

interface InlineSvgProps {
    /** Data URL of an SVG picture: data:image/svg... */
    src: string;
    className?: string;
    style?: React.CSSProperties;
    width?: number | string;
    height?: number | string;
    /** Tooltip */
    title?: string;
    /** Alternative text, if the picture is shown by `<img>` */
    alt?: string;
    /** Called if the picture cannot be shown */
    onError?: React.ReactEventHandler<HTMLImageElement>;
}

/** Shows the SVG picture of a data URL: in the page if it is a plain drawing, else by `<img>` */
export function InlineSvg(props: InlineSvgProps): JSX.Element {
    const picture = getInlineSvg(props.src);
    if (!picture) {
        return (
            <img
                src={props.src}
                className={props.className}
                style={props.style}
                width={props.width}
                height={props.height}
                title={props.title}
                alt={props.alt}
                onError={props.onError}
            />
        );
    }

    return (
        <svg
            {...picture.attributes}
            className={props.className}
            style={picture.style || props.style ? { ...picture.style, ...props.style } : undefined}
            width={props.width ?? picture.attributes.width}
            height={props.height ?? picture.attributes.height}
            dangerouslySetInnerHTML={{
                __html: (props.title ? `<title>${escapeHtml(props.title)}</title>` : '') + picture.html,
            }}
        />
    );
}
