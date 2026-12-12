/**
 * Copyright 2018-2026 bluefox <dogafox@gmail.com>
 *
 * MIT License
 *
 */
// This script is executed directly by node (>= 22.18 / >= 23.6), which strips the types at load time.
// It therefore must stay CommonJS and use only erasable TypeScript syntax:
// `typeof import(...)` annotations give full typings while `require()` keeps `__dirname` available.
const {
    writeFileSync,
    readFileSync,
    existsSync,
    mkdirSync,
    readdirSync,
}: typeof import('node:fs') = require('node:fs');
const { copyFiles, deleteFoldersRecursive }: typeof import('@iobroker/build-tools') = require('@iobroker/build-tools');
const { dirname }: typeof import('node:path') = require('node:path');

function patchFiles(): void {
    const pack: { version: string } = require('./package.json');
    let readme = readFileSync(`${__dirname}/README.md`).toString('utf8');
    readme = readme.replace(
        /"@iobroker\/gui-components": "\^\d+\.\d+\.\d+",/g,
        `"@iobroker/gui-components": "^${pack.version}",`,
    );
    writeFileSync(`${__dirname}/README.md`, readme);
}

function createIconSets(folder: string, destFile: string): void {
    const files = readdirSync(folder).filter(file => file.endsWith('.svg'));
    const result: Record<string, string> = {};
    for (let f = 0; f < files.length; f++) {
        const data = readFileSync(`${folder}/${files[f]}`).toString('utf8');
        result[files[f].replace('.svg', '')] = Buffer.from(data).toString('base64');
    }
    existsSync(dirname(destFile)) || mkdirSync(dirname(destFile), { recursive: true });
    writeFileSync(destFile, JSON.stringify(result));
}

/**
 * Check that the `DeviceType` component is in sync with the `Types` enum of `@iobroker/type-detector`.
 *
 * Every type-detector release may add device types. Without this check they silently reach the UI as a
 * bare first letter with the raw translation key as a label, because `DeviceTypeIcon` falls back to
 * `type[0].toUpperCase()` and `DeviceTypeSelector` labels every entry with `I18n.t('type-' + id)`.
 */
function checkDeviceTypes(): void {
    const { Types }: typeof import('@iobroker/type-detector') = require('@iobroker/type-detector');
    const folder = `${__dirname}/src/Components/DeviceType`;
    const typeIds: string[] = Object.keys(Types);
    const errors: string[] = [];

    // 1. Every type must have an icon in `TYPE_ICONS`.
    //    `tsc` already enforces this, as `TYPE_ICONS` is a complete `Record<TypesExtended, ...>`, but a
    //    single `@ts-expect-error` inside the object literal silently disables that check for the whole
    //    object - which is exactly how ten types once lost their icon.
    const iconSource = readFileSync(`${folder}/DeviceTypeIcon.tsx`).toString('utf8');
    const iconStart = iconSource.indexOf('const TYPE_ICONS');
    const iconEnd = iconSource.indexOf('\n};', iconStart);
    if (iconStart === -1 || iconEnd === -1) {
        errors.push('DeviceTypeIcon.tsx: cannot find the TYPE_ICONS map - please adapt this check');
    } else {
        const block = iconSource.substring(iconStart, iconEnd);
        if (block.includes('@ts-expect-error')) {
            errors.push(
                'DeviceTypeIcon.tsx: "@ts-expect-error" inside TYPE_ICONS disables the completeness check ' +
                    'for the whole map. Move the entry to ROLE_ICONS instead.',
            );
        }
        const mapped: string[] = [];
        for (const line of block.split('\n')) {
            if (line.trim().startsWith('//')) {
                continue;
            }
            const match = /\[Types\.(\w+)\]/.exec(line);
            if (match) {
                mapped.push(match[1]);
            }
        }
        for (const id of typeIds) {
            if (!mapped.includes(id)) {
                errors.push(`DeviceTypeIcon.tsx: no icon for the device type "${id}"`);
            }
        }
    }

    // 2. Every language file must be loaded, otherwise none of its translations is ever used
    const loaderSource = readFileSync(`${folder}/deviceTypeTranslations.ts`).toString('utf8');
    const languages = readdirSync(`${folder}/i18n`)
        .filter(file => file.endsWith('.json'))
        .map(file => file.replace('.json', ''));

    for (const lang of languages) {
        if (!loaderSource.includes(`./i18n/${lang}.json`)) {
            errors.push(`deviceTypeTranslations.ts: "${lang}.json" is never imported, so it is never used`);
        }
    }

    // 3. Every language must name every type, and must not name types that no longer exist
    for (const lang of languages) {
        const words: Record<string, string> = JSON.parse(readFileSync(`${folder}/i18n/${lang}.json`).toString('utf8'));
        const translated = Object.keys(words)
            .filter(key => key.startsWith('type-'))
            .map(key => key.substring('type-'.length))
            .filter(id => id !== 'Device type');

        for (const id of typeIds) {
            if (!translated.includes(id)) {
                errors.push(`i18n/${lang}.json: no name for the device type "${id}"`);
            }
        }
        for (const id of translated) {
            if (!typeIds.includes(id)) {
                errors.push(`i18n/${lang}.json: "type-${id}" names a device type that no longer exists`);
            }
        }
        for (const key of Object.keys(words)) {
            if (!words[key] || !words[key].trim()) {
                errors.push(`i18n/${lang}.json: "${key}" is empty`);
            }
        }
    }

    if (errors.length) {
        console.error(`Found ${errors.length} problem(s) in src/Components/DeviceType:\n`);
        for (const error of errors) {
            console.error(`  - ${error}`);
        }
        console.error(
            '\nA new "@iobroker/type-detector" version normally causes this. Add an icon in ' +
                'DeviceTypeIcon.tsx and a name in every src/Components/DeviceType/i18n/*.json.',
        );
        process.exit(1);
    }

    console.log(
        `Device types OK: all ${typeIds.length} types have an icon and a name in all ${languages.length} languages`,
    );
}

/**
 * Generate `src/Components/IconLibrary/iconLibraryData.ts` from the curated lists and the path data of `@mdi/js`.
 *
 * `list/index.json` defines the categories and their order, `list/<category>.json` the icons of a category.
 * An icon takes the path of the `@mdi/js` icon named `mdi` (or `id`, if `mdi` is not set).
 * Categories marked as `builtin` have no list: they show the classic room and device icons.
 */
function createIconLibrary(): void {
    const mdi: Record<string, string> = require('@mdi/js');
    const mdiVersion: string = JSON.parse(
        readFileSync(`${__dirname}/node_modules/@mdi/js/package.json`).toString('utf8'),
    ).version;
    const folder = `${__dirname}/src/Components/IconLibrary`;
    const languages = ['en', 'de', 'ru', 'pt', 'nl', 'fr', 'it', 'es', 'pl', 'uk', 'zh-cn'];
    const errors: string[] = [];

    const checkName = (where: string, name: Record<string, string> | undefined): void => {
        for (const lang of languages) {
            if (!name?.[lang]?.trim()) {
                errors.push(`${where}: no name in "${lang}"`);
            }
        }
        for (const lang of Object.keys(name || {})) {
            if (!languages.includes(lang)) {
                errors.push(`${where}: unknown language "${lang}"`);
            }
        }
    };

    const categories: { id: string; name: Record<string, string>; builtin?: boolean }[] = JSON.parse(
        readFileSync(`${folder}/list/index.json`).toString('utf8'),
    );
    const icons: { c: string; id: string; n: Record<string, string>; p: string }[] = [];
    const ids: string[] = [];

    for (const category of categories) {
        checkName(`list/index.json "${category.id}"`, category.name);
        const file = `${folder}/list/${category.id}.json`;
        if (category.builtin) {
            if (existsSync(file)) {
                errors.push(`list/${category.id}.json: the category is builtin, so this list would be ignored`);
            }
            continue;
        }
        if (!existsSync(file)) {
            errors.push(`list/${category.id}.json is missing`);
            continue;
        }
        const list: { id: string; mdi?: string; name: Record<string, string> }[] = JSON.parse(
            readFileSync(file).toString('utf8'),
        );
        for (const item of list) {
            const where = `list/${category.id}.json "${item.id}"`;
            if (ids.includes(item.id)) {
                errors.push(`${where}: the ID is used more than once`);
            }
            ids.push(item.id);
            checkName(where, item.name);
            const mdiName = item.mdi || item.id;
            const key = `mdi${mdiName
                .split('-')
                .map(part => part[0].toUpperCase() + part.substring(1))
                .join('')}`;
            if (!mdi[key]) {
                errors.push(`${where}: "${mdiName}" is not an icon of @mdi/js ${mdiVersion}`);
                continue;
            }
            icons.push({ c: category.id, id: item.id, n: item.name, p: mdi[key] });
        }
    }
    for (const file of readdirSync(`${folder}/list`)) {
        if (file !== 'index.json' && !categories.find(category => `${category.id}.json` === file)) {
            errors.push(`list/${file}: the category is not defined in list/index.json`);
        }
    }

    // Line icons: drawings from Lucide (ISC license) or of our own in lines/drawings.json, a name in
    // every language and a category of the library in lines/lines.json
    const lucide: Record<string, [string, Record<string, string | number>][]> = require('lucide').icons;
    const lucideVersion: string = JSON.parse(
        readFileSync(`${__dirname}/node_modules/lucide/package.json`).toString('utf8'),
    ).version;
    const drawings: Record<string, [string, Record<string, string>][]> = JSON.parse(
        readFileSync(`${folder}/lines/drawings.json`).toString('utf8'),
    );
    const lineList: { id: string; c: string; name: Record<string, string> }[] = JSON.parse(
        readFileSync(`${folder}/lines/lines.json`).toString('utf8'),
    );
    const lines: { c: string; id: string; n: Record<string, string>; l: [string, Record<string, string>][] }[] = [];
    const lineIds: string[] = [];
    // A rect becomes a path: the cells of the object browser set `* { width: initial }`, and a CSS
    // width overrides the width attribute of a rect
    const toPath = ([tag, attrs]: [string, Record<string, string | number>]): [string, Record<string, string>] => {
        const a: Record<string, string> = {};
        for (const [key, value] of Object.entries(attrs)) {
            if (key !== 'key') {
                a[key] = String(value);
            }
        }
        if (tag !== 'rect') {
            return [tag, a];
        }
        const x = parseFloat(a.x || '0');
        const y = parseFloat(a.y || '0');
        const w = parseFloat(a.width);
        const h = parseFloat(a.height);
        const r = Math.min(parseFloat(a.rx || a.ry || '0'), w / 2, h / 2);
        const n = (value: number): string => String(Math.round(value * 1000) / 1000);
        const d = r
            ? `M${n(x + r)} ${n(y)}h${n(w - 2 * r)}a${n(r)} ${n(r)} 0 0 1 ${n(r)} ${n(r)}v${n(h - 2 * r)}` +
              `a${n(r)} ${n(r)} 0 0 1 -${n(r)} ${n(r)}h-${n(w - 2 * r)}a${n(r)} ${n(r)} 0 0 1 -${n(r)} -${n(r)}` +
              `v-${n(h - 2 * r)}a${n(r)} ${n(r)} 0 0 1 ${n(r)} -${n(r)}z`
            : `M${n(x)} ${n(y)}h${n(w)}v${n(h)}h-${n(w)}z`;
        return ['path', { d }];
    };
    for (const item of lineList) {
        const where = `lines/lines.json "${item.id}"`;
        if (lineIds.includes(item.id)) {
            errors.push(`${where}: the ID is used more than once`);
        }
        lineIds.push(item.id);
        checkName(where, item.name);
        if (!categories.find(category => category.id === item.c && !category.builtin)) {
            errors.push(`${where}: "${item.c}" is not a category of list/index.json`);
        }
        const pascal = item.id
            .split('-')
            .map(part => part[0].toUpperCase() + part.substring(1))
            .join('');
        const node = drawings[item.id] || lucide[pascal];
        if (!node) {
            errors.push(
                `${where}: "${item.id}" is neither in lines/drawings.json nor an icon of lucide ${lucideVersion}`,
            );
            continue;
        }
        lines.push({ c: item.c, id: item.id, n: item.name, l: node.map(toPath) });
    }
    for (const id of Object.keys(drawings)) {
        if (!lineIds.includes(id)) {
            errors.push(`lines/drawings.json "${id}": the drawing is not used in lines/lines.json`);
        }
    }
    const roomsSource = readFileSync(`${folder}/rooms.ts`).toString('utf8');
    const roomIconIds = [
        ...new Set([...roomsSource.matchAll(/icon: '([\w-]+)'/g)].map(match => match[1]).concat('house')),
    ];
    for (const id of roomIconIds) {
        if (!lineIds.includes(id)) {
            errors.push(`rooms.ts: the room icon "${id}" is not in lines/lines.json`);
        }
    }

    if (errors.length) {
        console.error(`Found ${errors.length} problem(s) in src/Components/IconLibrary/list:\n`);
        for (const error of errors) {
            console.error(`  - ${error}`);
        }
        process.exit(1);
    }

    const fileLines = [
        '// Generated by "npm run icon-library" from src/Components/IconLibrary/list/*.json - do not edit.',
        `// The icons are taken from Material Design Icons ${mdiVersion} (https://pictogrammers.com/library/mdi/),`,
        '// licensed under the Apache License 2.0.',
        "import type { IconLibraryCategory, IconLibraryItem, IconLibraryLineItem } from './types';",
        '',
        `export const ICON_LIBRARY_CATEGORIES: IconLibraryCategory[] = ${JSON.stringify(categories)};`,
        '',
        'export const ICON_LIBRARY: IconLibraryItem[] = [',
        ...icons.map(icon => `    ${JSON.stringify(icon)},`),
        '];',
        '',
        `// Line icons: drawn with strokes in currentColor. From Lucide ${lucideVersion} (https://lucide.dev),`,
        '// licensed under the ISC license, and drawn for ioBroker in the same style (lines/drawings.json).',
        'export const ICON_LIBRARY_LINES: IconLibraryLineItem[] = [',
        ...lines.map(icon => `    ${JSON.stringify(icon)},`),
        '];',
        '',
    ];
    writeFileSync(`${folder}/iconLibraryData.ts`, fileLines.join('\n'));

    const roomLines = [
        '// Generated by "npm run icon-library" from src/Components/IconLibrary/lines - do not edit.',
        `// The line icons of the rooms, from Lucide ${lucideVersion} (ISC license) and drawn for ioBroker.`,
        "import type { IconLibraryLineNode } from './types';",
        '',
        'export const ROOM_LINE_ICONS: Record<string, IconLibraryLineNode> = {',
        ...roomIconIds.map(
            id => `    ${JSON.stringify(id)}: ${JSON.stringify(lines.find(icon => icon.id === id)?.l)},`,
        ),
        '};',
        '',
    ];
    writeFileSync(`${folder}/roomLineIcons.ts`, roomLines.join('\n'));
    console.log(
        `Icon library: ${icons.length} icons in ${categories.length} categories, ${lines.length} line icons, ${roomIconIds.length} room icons`,
    );
}

function copyAllFiles(): void {
    try {
        !existsSync('build') && mkdirSync('build');
        copyFiles(['src/*.d.ts'], 'build');
        copyFiles(['src/Components/ObjectBrowser/types.d.ts'], 'build/Components/ObjectBrowser');
        copyFiles(
            ['src/assets/lamp_ceiling.svg', 'src/assets/lamp_table.svg', 'src/assets/no_icon.svg'],
            'build/assets',
        );
        copyFiles(['src/i18n/*.json'], 'i18n');
        copyFiles(['src/index.css'], './');
        // copyFiles(['README.md', 'LICENSE'], 'build');
        // copyFileSync('tasksExample.ts', 'build/tasks.ts');
        copyFiles(['src/*.css'], 'build');
        // copyFiles(['craco-module-federation.js'], 'build');
        // copyFiles(['modulefederation.admin.config.js'], 'build');
        // copyFiles(['src/*/*.tsx', 'src/*/*.css', '!src/assets/devices/parseNames.js'], 'build/src');
        // copyFiles(['src/*.tsx', 'src/*.css'], 'build/src');
        // copyFiles(['src/i18n/*.json'], 'build/i18n');
    } catch (e) {
        console.error(`Cannot copy files: ${e}`);
        process.exit(1);
    }
}

if (process.argv.find(arg => arg === '--0-clean')) {
    deleteFoldersRecursive('build');
} else if (process.argv.find(arg => arg === '--2-copy')) {
    createIconSets('src/assets/devices', 'src/assets/devices.json');
    createIconSets('src/assets/rooms', 'src/assets/rooms.json');
    copyAllFiles();
} else if (process.argv.find(arg => arg === '--3-patchReadme')) {
    patchFiles();
} else if (process.argv.find(arg => arg === '--check-device-types')) {
    checkDeviceTypes();
} else if (process.argv.find(arg => arg === '--icon-library')) {
    createIconLibrary();
} else {
    deleteFoldersRecursive('build');
    createIconSets('src/assets/devices', 'build/assets/devices.json');
    createIconSets('src/assets/rooms', 'build/assets/rooms.json');
    copyAllFiles();
    patchFiles();
}
