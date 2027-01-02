# ioBroker GUI components

`@iobroker/gui-components` is the shared React component library for ioBroker adapter configuration
pages, admin tabs and web applications: theme system, i18n, socket connection handling, object and file
browser, and a set of ready-to-use dialogs.

- Requires **React 19** and **MUI 9** (both are peer dependencies)
- Successor of `@iobroker/adapter-react-v5` (React 18 / MUI 6), which is still maintained on the
  `adapter-react-v5` branch for older systems.
  See [migration from 8.x to 10.x](MIGRATION_8_10.md)

You can find a demo on https://github.com/ioBroker/adapter-react-demo

## Getting started

The GUI of an adapter is a standalone React application in the `src` directory of the adapter.
It is built with [vite](https://vite.dev/) and the result is copied into the `admin` directory.

1. Create the GitHub repository for the adapter (e.g., with `npx @iobroker/create-adapter`).

2. Create the GUI project in the `src` directory:

```bash
npm create vite@latest src -- --template react-ts
```

3. Modify `src/package.json`:

```json
{
    "name": "ADAPTERNAME-admin",
    "version": "0.1.0",
    "private": true,
    "type": "module",
    "homepage": ".",
    "dependencies": {
        "@emotion/react": "^11.14.0",
        "@emotion/styled": "^11.14.1",
        "@iobroker/gui-components": "^10.8.7",
        "@mui/icons-material": "^9.0.1",
        "@mui/material": "^9.0.1",
        "react": "^19.2.5",
        "react-dom": "^19.2.5"
    },
    "devDependencies": {
        "@types/react": "^19.2.0",
        "@types/react-dom": "^19.2.0",
        "@vitejs/plugin-react": "^6.0.4",
        "typescript": "~5.9.3",
        "vite": "^8.1.5"
    },
    "scripts": {
        "start": "vite",
        "build": "vite build",
        "preview": "vite preview"
    }
}
```

Of course, replace `ADAPTERNAME` with your adapter name. The versions can be higher, but React must
stay at 19 and MUI at 9.

4. Write the vite configuration `src/vite.config.ts`. Important are `base` (the GUI is served from a
   subdirectory of the admin) and `build.outDir` (the build script expects the result in `src/build`):

```ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
    plugins: [react()],
    base: './',
    build: {
        outDir: 'build',
    },
    server: {
        port: 3000,
    },
});
```

5. Install the packages: `cd src && npm install && cd ..`

6. Copy the build script into the root of the adapter:

```bash
cp src/node_modules/@iobroker/gui-components/tasksExample.ts tasks.ts
```

The build script is TypeScript and is executed directly by node, which strips the types at load
time. This requires **node >= 22.18** (or >= 23.6). Note that node does not resolve the extension
for TypeScript, so the scripts below must call `node tasks.ts` and not `node tasks`.

7. Add `@iobroker/build-tools` to the `devDependencies` of the **adapter** `package.json` and the
   following scripts:

```json
{
    "scripts": {
        "0-clean": "node tasks.ts --0-clean",
        "1-npm": "node tasks.ts --1-npm",
        "2-build": "node tasks.ts --2-build",
        "3-copy": "node tasks.ts --3-copy",
        "4-patch": "node tasks.ts --4-patch",
        "build": "node tasks.ts"
    }
}
```

8. Develop with `cd src && npm run start` (vite dev server on port 3000) or build everything with
   `npm run build` in the adapter root. The build copies all files into the `admin` directory and
   patches the socket.io script tag in `index.html`.

## Development

### 1. Load socket.io in `src/index.html`

The GUI does not bundle socket.io. It is delivered by the admin instance and must be loaded before the
application starts. Add this to the `<head>` of `src/index.html`:

```html
<script>
    const script = document.createElement('script');
    window.registerSocketOnLoad = function (cb) {
        window.socketLoadedHandler = cb;
    };
    const parts = (window.location.search || '').replace(/^\?/, '').split('&');
    const query = {};
    parts.forEach(item => {
        const [name, val] = item.split('=');
        query[decodeURIComponent(name)] = val !== undefined ? decodeURIComponent(val) : true;
    });
    script.onload = function () {
        typeof window.socketLoadedHandler === 'function' && window.socketLoadedHandler();
    };
    // On the vite dev server (port 3000) the socket must be loaded from the admin instance (port 8081)
    script.src =
        window.location.port === '3000'
            ? `${window.location.protocol}//${query.host || window.location.hostname}:${query.port || 8081}/lib/js/socket.io.js`
            : './../../lib/js/socket.io.js';

    document.head.appendChild(script);
</script>
```

`node tasks.ts --4-patch` replaces this block in the built `index.html` with a direct include of
`./../../lib/js/socket.io.js`.

### 2. Extend `GenericApp` in `src/src/App.tsx`

`GenericApp` handles the socket connection, the theme, loading and saving of the instance
configuration, the save/close buttons, and the Sentry initialization.

```tsx
import React from 'react';
import { ThemeProvider, StyledEngineProvider } from '@mui/material/styles';
import {
    GenericApp,
    Loader,
    I18n,
    type GenericAppProps,
    type GenericAppSettings,
    type GenericAppState,
} from '@iobroker/gui-components';

import en from './i18n/en.json';
import de from './i18n/de.json';
import ru from './i18n/ru.json';
import pt from './i18n/pt.json';
import nl from './i18n/nl.json';
import fr from './i18n/fr.json';
import it from './i18n/it.json';
import es from './i18n/es.json';
import pl from './i18n/pl.json';
import uk from './i18n/uk.json';
import zhCn from './i18n/zh-cn.json';

interface AppState extends GenericAppState {
    // your own state
}

export default class App extends GenericApp<GenericAppProps, AppState> {
    constructor(props: GenericAppProps) {
        const extendedProps: GenericAppSettings = { ...props };
        // these fields will be encrypted and decrypted automatically
        extendedProps.encryptedFields = ['pass'];
        extendedProps.translations = { en, de, ru, pt, nl, fr, it, es, pl, uk, 'zh-cn': zhCn };
        // get the actual admin port
        extendedProps.socket = { port: parseInt(window.location.port, 10) };

        // only if the save/close buttons at the bottom are not required (e.g., for an admin tab)
        // extendedProps.bottomButtons = false;

        // only for debug purposes: the vite dev server runs on 3000, the admin on 8081
        if (extendedProps.socket.port === 3000) {
            extendedProps.socket.port = 8081;
        }

        // let GenericApp manage the Sentry initialization. Do not set it if no Sentry is available
        extendedProps.sentryDSN = 'https://yyy@sentry.iobroker.net/xx';

        super(props, extendedProps);
    }

    onConnectionReady(): void {
        // called after the socket is connected and the configuration is loaded
    }

    render(): React.JSX.Element {
        if (!this.state.loaded) {
            return (
                <StyledEngineProvider injectFirst>
                    <ThemeProvider theme={this.state.theme}>
                        <Loader themeType={this.state.themeType} />
                    </ThemeProvider>
                </StyledEngineProvider>
            );
        }

        return (
            <StyledEngineProvider injectFirst>
                <ThemeProvider theme={this.state.theme}>
                    <div
                        className="App"
                        style={{
                            background: this.state.theme.palette.background.default,
                            color: this.state.theme.palette.text.primary,
                        }}
                    >
                        <div>
                            {I18n.t('Port')}:
                            <input
                                value={this.state.native.port || ''}
                                onChange={e => this.updateNativeValue('port', e.target.value)}
                            />
                        </div>
                        {/* renders the error, toast, alert dialogs and the save/close buttons */}
                        {this.renderHelperDialogs()}
                    </div>
                </ThemeProvider>
            </StyledEngineProvider>
        );
    }
}
```

### 3. Entry point `src/src/index.tsx`

```tsx
import React from 'react';
import { createRoot } from 'react-dom/client';

import './index.css';
import App from './App';
import { version } from '../package.json';

console.log(`iobroker.ADAPTERNAME@${version}`);

const container = document.getElementById('root');
if (container) {
    createRoot(container).render(<App />);
}
```

### 4. Encrypt and decrypt values

Fields listed in `encryptedFields` are encrypted and decrypted automatically. If you need more control,
override the hooks:

```tsx
class App extends GenericApp<GenericAppProps, AppState> {
    // ...
    onPrepareLoad(settings: Record<string, any>, encryptedNative?: string[]): void {
        settings.pass = this.decrypt(settings.pass);
    }

    onPrepareSave(settings: Record<string, any>): boolean {
        settings.pass = this.encrypt(settings.pass);
        return true;
    }
}
```

### 5. Validate the data before saving (optional)

```tsx
onPrepareSave(settings: Record<string, any>): boolean {
    super.onPrepareSave(settings);
    if (DATA_INVALID) {
        return false; // the configuration will not be saved
    }
    return true;
}
```

## Components

All components, dialogs, icons, and types are exported from the package root:

```ts
import { GenericApp, ObjectBrowser, DialogSelectID, I18n, Utils } from '@iobroker/gui-components';
```

### Core modules

| Module                           | Description                                                                                      |
| -------------------------------- | ------------------------------------------------------------------------------------------------ |
| `GenericApp`                     | Base class of every adapter GUI: connection, theme, config load/save, save/close buttons, Sentry |
| `Connection` / `AdminConnection` | Re-export of the socket classes from `@iobroker/socket-client`                                   |
| `I18n`                           | Static translation class (`I18n.t`, `I18n.setLanguage`, `I18n.getLanguage`)                      |
| `Theme`                          | MUI theme factory that produces the ioBroker themes (`IobTheme`)                                 |
| `Router`                         | Simple hash-based router                                                                         |
| `Utils`                          | Helper functions for names, icons, colors, clipboard, ...                                        |

### Dialogs

Some dialogs are predefined and can be used out of the box. In all dialogs, the OK button is first (on
the left) and the cancel button is last (on the right).

| Dialog              | Deprecated alias    | Description                           |
| ------------------- | ------------------- | ------------------------------------- |
| `DialogConfirm`     | `Confirm`           | Yes/no question, can be suppressed    |
| `DialogError`       | `Error`             | Error message                         |
| `DialogMessage`     | `Message`           | Information message                   |
| `DialogTextInput`   | `TextInput`         | Ask for a text                        |
| `DialogSelectID`    | `SelectID`          | Object ID selector                    |
| `DialogSelectFile`  | `SelectFile`        | File selector                         |
| `DialogSelectDiskPath` |                 | File or folder on the disk of a host  |
| `DialogCron`        | `Cron`              | CRON editor (wizard, simple, complex) |
| `DialogSimpleCron`  | `SimpleCronDialog`  | Only the simple CRON editor           |
| `DialogComplexCron` | `ComplexCronDialog` | Only the complex CRON editor          |

#### DialogConfirm

<!-- TODO: Provide screenshot here -->

```tsx
import React from 'react';
import { Button } from '@mui/material';
import { I18n, DialogConfirm } from '@iobroker/gui-components';

export default function ExportImportDialog(): React.JSX.Element {
    const [confirmDialog, setConfirmDialog] = React.useState(false);

    return (
        <div>
            <Button onClick={() => setConfirmDialog(true)}>Click</Button>
            {confirmDialog ? (
                <DialogConfirm
                    title={I18n.t('Scene will be overwritten.')}
                    text={I18n.t('All data will be lost. Confirm?')}
                    ok={I18n.t('Yes')}
                    cancel={I18n.t('Cancel')}
                    suppressQuestionMinutes={5}
                    // `dialogName` is required if `suppressQuestionMinutes` is used
                    dialogName="myConfirmDialogThatCouldBeSuppressed"
                    suppressText={I18n.t('Suppress question for next %s minutes', 5)}
                    onClose={(isYes: boolean) => {
                        setConfirmDialog(false);
                        if (isYes) {
                            // do something
                        }
                    }}
                />
            ) : null}
        </div>
    );
}
```

#### DialogError

<!-- TODO: Provide screenshot here -->

```tsx
{
    this.state.errorText ? (
        <DialogError
            text={this.state.errorText}
            onClose={() => this.setState({ errorText: '' })}
        />
    ) : null;
}
```

#### DialogMessage

<!-- TODO: Provide screenshot here -->

```tsx
{
    this.state.showMessage ? (
        <DialogMessage
            text={this.state.showMessage}
            onClose={() => this.setState({ showMessage: '' })}
        />
    ) : null;
}
```

#### DialogSelectID

<!-- TODO: Provide screenshot here -->

```tsx
import React, { Component } from 'react';
import { DialogSelectID, type IobTheme } from '@iobroker/gui-components';
import type { AdminConnection } from '@iobroker/socket-client';

interface MyComponentProps {
    socket: AdminConnection;
    theme: IobTheme;
    themeType: 'dark' | 'light';
    adapterName: string;
}

class MyComponent extends Component<MyComponentProps, { showSelectId: boolean; selectIdValue: string }> {
    renderSelectIdDialog(): React.JSX.Element | null {
        if (!this.state.showSelectId) {
            return null;
        }
        return (
            <DialogSelectID
                imagePrefix="../.."
                dialogName={this.props.adapterName}
                // `theme` is mandatory, without it the dialog will crash
                theme={this.props.theme}
                themeType={this.props.themeType}
                socket={this.props.socket}
                types={['state']}
                selected={this.state.selectIdValue}
                onClose={() => this.setState({ showSelectId: false })}
                onOk={(selected, _name) => this.setState({ showSelectId: false, selectIdValue: selected as string })}
            />
        );
    }

    render(): React.JSX.Element | null {
        return this.renderSelectIdDialog();
    }
}
```

Besides the tree of objects, the dialog shows the devices that `@iobroker/type-detector` finds, in two levels: room and
then function ("Rooms"), or function and then room ("Functions"). A click on a room shows all its devices and opens the
list of its functions, a click on a function only the devices in both.
It opens in "Rooms" if there are rooms, and remembers the view the user chose per `dialogName`. What comes back are
state IDs, as from the tree, so nothing has to change in a caller. The filters of the caller (`filterFunc`,
`customFilter`, `filters.role`, `root`) apply to the states there too. States with `common.expert` are hidden without
expert mode, and a hint tells how many.

| Property      | Description                                                                                         |
| ------------- | --------------------------------------------------------------------------------------------------- |
| `defaultView` | `'objects'`, `'rooms'` or `'functions'`: the view to open with, as long as the user chose none      |
| `deviceTypes` | Only these kinds of devices in the views by room and by function, e.g. `['blind', 'dimmer']`        |
| `allowDevice` | A click on a device chooses it as a whole: `onOk` gets its main state and the device as third value |

```tsx
<DialogSelectID
    socket={socket}
    theme={theme}
    dialogName="myWidget"
    deviceTypes={[Types.blind]}
    allowDevice
    onOk={(id, name, device) => {
        // device: { id, type, name, mainStateId, rooms, functions, states: { SET: '...', ACTUAL: '...' }, expert }
    }}
    onClose={() => setShowDialog(false)}
/>
```

#### DialogSelectDiskPath

Selects a file or a folder on the disk of an ioBroker host (not in the ioBroker file storage like `DialogSelectFile`).
The host lists its directories with the command `readDiskDir` of js-controller, as the user ioBroker runs as. The socket
server lets only users with the permission for `cmdExec` send it. A js-controller without this command is reported in the dialog.

```tsx
import { DialogSelectDiskPath } from '@iobroker/gui-components';

function renderDiskDialog(): React.JSX.Element | null {
    if (!showDialog) {
        return null;
    }
    return (
        <DialogSelectDiskPath
            socket={socket}
            host={instanceObj.common.host}
            mode="file" // or "folder"
            selected={path} // starts in the folder of this path
            root="/opt/iobroker/iobroker-data/files/myAdapter.0" // optional: the user cannot leave this folder
            pattern="*.json" // optional: only these files
            instance="myAdapter.0" // optional: written into the log of the host
            access="write" // optional: "read" (default), "write" or "execute", see below
            onOk={newPath => setPath(newPath)}
            onClose={() => setShowDialog(false)}
        />
    );
}
```

`access` tells the host what the adapter does with the path, and the host decides what may be selected (js-controller 8.0 or newer):

- `read` (default): everything listed
- `write`: a folder or file the user ioBroker runs as may write to, but not inside the installation of ioBroker (except the data
  directories of `instance`), the folders of the operating system or `~/.ssh`, and no folder that contains one of them, e.g. `/`,
  `/opt` or the home directory. For a folder for recordings, backups or temporary files
- `execute`: a program, e.g. ffmpeg. Only the files the user ioBroker runs as may execute are listed, none of the file storage

What may not be selected is greyed out with the reason; such a folder can still be opened to select a folder inside it.

#### DialogCron

<!-- TODO: Provide screenshot here -->

```tsx
function renderCron(): React.JSX.Element | null {
    if (!showCron) {
        return null;
    }
    return (
        <DialogCron
            cron={this.state.cronValue || '* * * * *'}
            // `theme` is mandatory
            theme={this.props.theme}
            // noWizard, simple or complex can limit the available editors
            onClose={() => this.setState({ showCron: false })}
            onOk={(cronValue: string) => this.setState({ cronValue })}
        />
    );
}
```

### Component examples

#### Utils

##### getObjectNameFromObj

`getObjectNameFromObj(obj, settings, options, isDesc, noTrim)`

Get the name from a single object.

Usage: `Utils.getObjectNameFromObj(this.objects[id], null, { language: I18n.getLanguage() })`

##### getObjectIcon

`getObjectIcon(id, obj)`

Get the icon from the object.

```tsx
const icon = Utils.getObjectIcon(id, this.objects[id]);
return (
    <img
        src={icon}
        alt=""
    />
);
```

##### isUseBright

`isUseBright(color, defaultValue)`

Returns `true` if a bright (white) text must be used on the given background color.

Usage: `const textColor = Utils.isUseBright(backgroundColor) ? '#FFF' : '#000';`

#### Loader

<!-- TODO: Provide screenshot here -->

The loader detects the vendor (`window.vendorPrefix`) and shows the corresponding animation.

```tsx
render(): React.JSX.Element {
    if (!this.state.loaded) {
        return (
            <StyledEngineProvider injectFirst>
                <ThemeProvider theme={this.state.theme}>
                    <Loader themeType={this.state.themeType} />
                </ThemeProvider>
            </StyledEngineProvider>
        );
    }
    // render the loaded data
}
```

#### Logo

<!-- TODO: Provide screenshot here -->

Shows the adapter logo and the import/export buttons for the configuration.

```tsx
render(): React.JSX.Element {
    return (
        <form style={styles.tab}>
            <Logo
                instance={this.props.instance}
                common={this.props.common}
                native={this.props.native}
                onError={(text: string) => this.setState({ errorText: text })}
                onLoad={this.props.onLoad}
            />
            ...
        </form>
    );
}
```

#### ObjectBrowser

It is better to use `DialogSelectID`, but if you want:

<!-- TODO: Provide screenshot here -->

```tsx
<ObjectBrowser
    foldersFirst={this.props.foldersFirst}
    imagePrefix={this.props.imagePrefix}
    defaultFilters={this.filters}
    dialogName={this.dialogName}
    showExpertButton={this.props.showExpertButton !== undefined ? this.props.showExpertButton : true}
    style={{ width: '100%', height: '100%' }}
    columns={this.props.columns || ['name', 'type', 'role', 'room', 'func', 'val']}
    types={this.props.types || ['state']}
    t={I18n.t}
    lang={this.props.lang || I18n.getLanguage()}
    socket={this.props.socket}
    selected={this.state.selected}
    multiSelect={this.props.multiSelect}
    notEditable={this.props.notEditable === undefined ? true : this.props.notEditable}
    name={this.state.name}
    theme={this.props.theme}
    themeName={this.props.themeName}
    themeType={this.props.themeType}
    customFilter={this.props.customFilter}
    onFilterChanged={filterConfig => {
        this.filters = filterConfig;
        window.localStorage.setItem(this.dialogName, JSON.stringify(filterConfig));
    }}
    onSelect={(selected, name, isDouble) => {
        if (JSON.stringify(selected) !== JSON.stringify(this.state.selected)) {
            this.setState({ selected, name }, () => isDouble && this.handleOk());
        } else if (isDouble) {
            this.handleOk();
        }
    }}
/>
```

#### TreeTable

<!-- TODO: Provide screenshot here -->

```tsx
// STYLES
const styles: Record<string, React.CSSProperties> = {
    tableDiv: {
        width: '100%',
        overflow: 'hidden',
        height: 'calc(100% - 48px)',
    },
};

class MyComponent extends Component<MyComponentProps, MyComponentState> {
    // the `Column` type is not exported, the structure is described below
    private readonly columns: Record<string, any>[];

    constructor(props: MyComponentProps) {
        super(props);

        this.state = {
            data: [
                {
                    id: 'UniqueID1', // required
                    fieldIdInData: 'Name1',
                    myType: 'number',
                },
                {
                    id: 'UniqueID2', // required
                    fieldIdInData: 'Name12',
                    myType: 'string',
                },
            ],
        };

        this.columns = [
            {
                title: 'Name of field', // required, else it will be "field"
                field: 'fieldIdInData', // required
                editable: false, // or true [default - true]
                cellStyle: {
                    // CSS style - // optional
                    maxWidth: '12rem',
                    overflow: 'hidden',
                    wordBreak: 'break-word',
                },
                lookup: {
                    // optional => edit will be automatically "SELECT"
                    value1: 'text1',
                    value2: 'text2',
                },
            },
            {
                title: 'Type', // required, else it will be "field"
                field: 'myType', // required
                editable: true, // or true [default - true]
                lookup: {
                    // optional => edit will be automatically "SELECT"
                    number: 'Number',
                    string: 'String',
                    boolean: 'Boolean',
                },
                type: 'number/string/color/oid/icon/boolean', // oid=ObjectID,icon=base64-icon
                editComponent: props => (
                    <div>
                        Prefix&#123; <br />
                        <textarea
                            rows={4}
                            style={{ width: '100%', resize: 'vertical' }}
                            value={props.value}
                            onChange={e => props.onChange(e.target.value)}
                        />
                        Suffix
                    </div>
                ),
            },
        ];
    }

    render(): React.JSX.Element {
        return (
            <div style={styles.tableDiv}>
                <TreeTable
                    columns={this.columns}
                    data={this.state.data}
                    // `theme` and `adapterName` are mandatory
                    theme={this.props.theme}
                    adapterName={this.props.adapterName}
                    onUpdate={(newData, oldData) => {
                        const data = JSON.parse(JSON.stringify(this.state.data));

                        // Added new line
                        if (newData === true) {
                            // find unique ID
                            let i = 1;
                            let id = `line_${i}`;

                            while (this.state.data.find(item => item.id === id)) {
                                i++;
                                id = `line_${i}`;
                            }

                            data.push({
                                id,
                                name: `${I18n.t('New resource')}_${i}`,
                                color: '',
                                icon: '',
                                unit: '',
                                price: 0,
                            });
                        } else {
                            // an existing line was modified
                            const pos = this.state.data.indexOf(oldData);
                            if (pos !== -1) {
                                Object.keys(newData).forEach(attr => (data[pos][attr] = newData[attr]));
                            }
                        }

                        this.setState({ data });
                    }}
                    onDelete={oldData => {
                        const pos = this.state.data.indexOf(oldData);
                        if (pos !== -1) {
                            const data = JSON.parse(JSON.stringify(this.state.data));
                            data.splice(pos, 1);
                            this.setState({ data });
                        }
                    }}
                />
            </div>
        );
    }
}
```

#### Toast

<!-- TODO: Provide screenshot here -->

Toast is not a part of this package, but this is an example of how to use a toast in the application.
`GenericApp` already provides one via `this.showToast('text')`.

```tsx
import React, { Component } from 'react';
import { IconButton, Snackbar } from '@mui/material';
import { Close as IconClose } from '@mui/icons-material';

class MyComponent extends Component<MyComponentProps, { toast: string }> {
    renderToast(): React.JSX.Element | null {
        if (!this.state.toast) {
            return null;
        }
        return (
            <Snackbar
                anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
                open
                autoHideDuration={6000}
                onClose={() => this.setState({ toast: '' })}
                // MUI 9: `ContentProps` was replaced by `slotProps`
                slotProps={{ content: { 'aria-describedby': 'message-id' } }}
                message={<span id="message-id">{this.state.toast}</span>}
                action={
                    <IconButton
                        key="close"
                        aria-label="Close"
                        color="inherit"
                        onClick={() => this.setState({ toast: '' })}
                    >
                        <IconClose />
                    </IconButton>
                }
            />
        );
    }

    render(): React.JSX.Element {
        return <div>{this.renderToast()}</div>;
    }
}
```

### Further components

| Component                                 | Description                                                                |
| ----------------------------------------- | -------------------------------------------------------------------------- |
| `ColorPicker`                             | Color selector with a custom palette                                       |
| `CustomModal`                             | Simple modal dialog with OK/Cancel                                         |
| `DeviceTypeSelector` / `DeviceTypeIcon`   | Selector and icons for the device types of `@iobroker/type-detector`       |
| `FileBrowser`                             | Browser for the files of the ioBroker file system                          |
| `FileViewer`                              | Viewer/editor for a single file                                            |
| `IconPicker` / `IconSelector`             | Selection of an icon (base64 or from the icon sets)                        |
| `Icon` / `Image`                          | Renders an icon or an image from any source (base64, URL, UTF-8 character) |
| `InfoBox`                                 | Colored box for hints, warnings, and errors                                |
| `Loader`, `LoaderPT`, `LoaderMV`, ...     | Vendor-specific loading animations                                         |
| `Logo`                                    | Adapter logo with import/export of the configuration                       |
| `SaveCloseButtons`                        | Save and close buttons (used by `GenericApp`)                              |
| `Schedule`                                | Editor for the ioBroker schedule format                                    |
| `SelectWithIcon`                          | Select box with icons (e.g., for rooms and functions)                      |
| `SimpleCron` / `ComplexCron`              | Inline CRON editors                                                        |
| `TabContainer`, `TabHeader`, `TabContent` | Layout components for tabs in the adapter configuration                    |
| `TableResize`                             | Table with resizable columns                                               |
| `TextWithIcon`                            | Text with the icon of the object in front                                  |
| `ToggleThemeMenu`                         | Menu to switch between the themes                                          |
| `UploadImage`                             | Upload with drag-and-drop and cropper                                      |
| `iobUriParse` / `iobUriRead`              | Helpers to parse and read `iob://` URIs                                    |

### Module federation

The ioBroker admin loads the adapter GUIs as micro-frontends. The list of the packages that must be
shared is delivered with this package:

```js
const { moduleFederationShared } = require('@iobroker/gui-components/modulefederation.admin.config');
```

Custom components of the JSON config must additionally be built with `manifest: true` and ship the
generated `mf-manifest.json` next to `customComponents.js`, as the admin reads from it against which
component library the build was made. See
[the migration instructions](MIGRATION_8_10.md#6-custom-admin-components) for the details.

## Test GUI

The `test-gui` directory contains a vite application to develop and test the components visually.
It imports directly from `../../src`, so changes are visible immediately:

```bash
cd test-gui
npm install
npm start
```

It expects a running ioBroker admin on `127.0.0.1:8081`.

## Checks

There is no unit test suite. The following checks run in CI and should be run before a pull request:

```bash
npm run check              # type check (tsc --noEmit)
npm run lint               # eslint
npm run check-device-types # device types are in sync with @iobroker/type-detector
```

`check-device-types` fails if a device type of `@iobroker/type-detector` has no icon in
`DeviceTypeIcon.tsx` or no name in one of the `src/Components/DeviceType/i18n/*.json` files, if a
name is left over for a type that no longer exists, or if a language file is not imported by
`deviceTypeTranslations.ts`. See [the DeviceType readme](src/Components/DeviceType/README.md) for
the details.

## List of adapters that use this library

- Admin
- Backitup
- iot
- echarts
- text2command
- scenes
- javascript
- devices
- eventlist
- cameras
- web
- vis-2
- vis-2-widgets-xxx
- fullcalendar
- openweathermap

## Usability

In dialogs, the OK button is first (on the left) and the cancel button is last (on the right)

## Used icons

This project uses icons from [Flaticon](https://www.flaticon.com/).

ioBroker GmbH has a valid license for all the used icons.
The icons may not be reused in other projects without the proper flaticon license or flaticon subscription.

## Migration instructions

You can find the migration instructions:

- [from adapter-react-v5@8.x to gui-components@10.x](MIGRATION_8_10.md)
- [from adapter-react-v5@6.x to adapter-react-v5@7.x](MIGRATION_6_7.md)
- [from adapter-react-v5@5.x to adapter-react-v5@6.x](MIGRATION_5_6.md)
- [from adapter-react to adapter-react-v5@5.x](MIGRATION_4_5.md)

<!--
	Placeholder for the next version (at the beginning of the line):
	### **WORK IN PROGRESS**
-->
### **WORK IN PROGRESS**

- (@GermanBluefox) `Schedule`: a weekly, monthly, yearly or one-time schedule is no longer changed to a daily one when the dialog is opened and confirmed again
- (@GermanBluefox) `Schedule`: "Every month" can be selected again after "Every N months", and the description of a single day of the month no longer shows `%s`

### 10.8.7 (2026-12-31)

- (@GermanBluefox) `ObjectBrowser`: a duration (role `value.timer`) is no longer shown as a date

### 10.8.6 (2026-12-29)

- (@GermanBluefox) `DialogCron`: the lower end of the schedule wizard (validity) is no longer cut off in low windows

### 10.8.5 (2026-12-29)

- (@GermanBluefox) `ObjectBrowser`: the filter by name shows everything below a found object too, like the filter by ID
- (@GermanBluefox) `ObjectBrowser`: a broken object (e.g. without `common`) no longer crashes the page, and the import skips such objects

### 10.8.4 (2026-12-28)

- (@GermanBluefox) `ColorPicker`: dragging the sliders no longer crashes the page if the parent gives the value back

### 10.8.3 (2026-12-28)

- (@GermanBluefox) Security: SVG icons given as a data URL (`Icon`, `Image`, object browser) can no longer run scripts, load something from the internet or change the style of the page. Only plain drawings are written into the page, all others are shown by `<img>`
- (@GermanBluefox) SVG icons given as a data URL show special characters and keep the style of their root element
- (@GermanBluefox) `Image` shows all data URLs, not only SVG in base64
- (@GermanBluefox) Removed the dependency `react-inlinesvg`

### 10.8.2 (2026-12-26)
- (@GermanBluefox) `StatCard`: a long chip moves below the value instead of being cut off by the edge of the card; the chip can have an icon and a tooltip

### 10.8.1 (2026-12-24)
- (@GermanBluefox) `ObjectBrowser`: the buttons to expand show the open folder again and the buttons to collapse the closed one

### 10.8.0 (2026-12-21)
- (@GermanBluefox) `DialogSelectID`: all states of the known device types have a translated name in the views "Rooms" and "Functions", e.g. of TVs, weather forecasts and air quality sensors

### 10.7.0 (2026-12-21)
- (@GermanBluefox) `DialogSelectID`: the views "Rooms" and "Functions" show the type of every device and the role of every state
- (@GermanBluefox) `DialogSelectID`: the states of a device are divided into those its type requires and the optional ones
- (@GermanBluefox) `DialogSelectID`: the search in these views also finds device types and roles

### 10.6.0 (2026-12-21)
- (@GermanBluefox) `DialogSelectID`: two levels in the views "Rooms" (room, then function) and "Functions" (function, then room)
- (@GermanBluefox) `DialogSelectID`: the states of an opened device stand out from the devices: indented on a line, in a block of their own

### 10.5.1 (2026-12-20)
- (@GermanBluefox) `DialogSelectID`: the views "Rooms" and "Functions" said there were no rooms or functions when the dialog opened in them before the object tree was ever shown (in vis-2 and admin)
- (@GermanBluefox) `DialogSelectID`: switching between "Rooms" and "Functions" showed no devices until a group was clicked

### 10.5.0 (2026-12-19)
- (@GermanBluefox) `DialogSelectID`: new views "Rooms" and "Functions" with the devices of type-detector
- (@GermanBluefox) `DeviceTypeIcon`: icon and name for the device type `modeSelect`

### 10.4.20 (2026-12-19)
- (@GermanBluefox) `ObjectBrowser`/`DialogSelectID`: with `types` without `state` (e.g. to select a device), a device shows its connection and error icons again; the states of its `statusStates` were not loaded

### 10.4.19 (2026-12-19)
- (@GermanBluefox) `Home` (device type icon): the icon is drawn with the current text color; before it had no stroke and was invisible

### 10.4.18 (2026-12-19)
- (@GermanBluefox) `ObjectBrowser`: the button for the usages in the toolbar is drawn as big as the other icons there, not bigger

### 10.4.17 (2026-12-17)
- (@GermanBluefox) `Router`: `doNavigate` and the new `Router.setHash` change the hash with `history.pushState` and send `hashchange` themselves: Safari 27 loaded the whole page again on every change of `location.hash` when it came over plain HTTP from a LAN address (ioBroker/ioBroker.admin#3819)

### 10.4.16 (2026-12-16)
- (@GermanBluefox) `ObjectBrowser`: the connection and error icons of a device have a tooltip with their meaning and the state they come from
- (@GermanBluefox) `ObjectBrowser`: the usages stand left of the error and connection icons of a device, and these keep their places, so that the icons of all devices stand one below the other

### 10.4.15 (2026-12-12)
- (@GermanBluefox) Added: 261 line icons in the icon library (`ICON_LIBRARY_LINES`, drawn with strokes in `currentColor`): rooms, lighting, openings, climate, energy, security, appliances, media, weather, people and controls, with a name in all 11 languages. Most come from Lucide (ISC license); 38 that smart homes need are drawn for ioBroker in the same style (window open and tilted, roller shutter, awning, radiator valve, heat pump, home battery, inverter, smart meter, robot mower and more)
- (@GermanBluefox) Added: the icon selector offers line and filled icons; line icons are the default, the choice is remembered
- (@GermanBluefox) Added: `IconRoom` draws the icon of a room: the picture or emoji of the user, otherwise the line icon of its kind, found from its name or enum ID in 8 languages (`getIconRoomLook()`, `getIconRoomColor()` give the kind and its colour)
- (@GermanBluefox) README: the license notice of Lucide (ISC, with the MIT notice of Feather), whose icons the line icons use

### 10.4.14 (2026-12-11)
- (@GermanBluefox) Sentry no longer sends a session on every page load (session tracking off, only errors are reported)

### 10.4.13 (2026-12-10)
- (@GermanBluefox) Fixed: `ObjectBrowser` opened with a route like `edit/<id>` (e.g. a link opened in a new window) replaced it with `select/<id>` while loading, so the dialog did not open

### 10.4.12 (2026-12-10)
- (@GermanBluefox) Added: the list view of `FileBrowser` shows when a file was changed the last time
- (@GermanBluefox) Added: `ObjectBrowser` marks the used objects and filters by usage (props `usages`, `usagesLoading`, `onUsageClick`, `onUsagesReload`)

### 10.4.11 (2026-12-06)
- (@GermanBluefox) Fixed: `common.states` with the keys "0"/"1" are used for booleans if "false"/"true" are missing, in the value column and in the value editor (admin#3771, admin#3772)
- (@GermanBluefox) Added: `access` of `DialogSelectDiskPath` (`read`, `write` or `execute`): the host says what may be selected for it, e.g. no folder inside the installation of ioBroker to write to and only programs to execute (js-controller 8.0). What may not be selected is greyed out with the reason

### 10.4.10 (2026-11-28)
- (@GermanBluefox) Fixed: the room template "office" and the function template "power_consumption" were listed twice
- (@GermanBluefox) Fixed: German names of the room templates: "office" is "Büro", "dining" is "Essecke" (was a second "Esszimmer")

### 10.4.9 (2026-11-24)
- (@GermanBluefox) Changed: the folder buttons in the toolbar of the `ObjectBrowser` do not open or close on hover anymore

### 10.4.8 (2026-11-20)
- (@GermanBluefox) Fixed: ObjectBrowser status icons overlapped a narrow ID column (admin#3741)

### 10.4.7 (2026-11-16)
- (@GermanBluefox) Added: `DialogSelectDiskPath` selects a file or a folder on the disk of a host (moved from the `diskSelector` of `@iobroker/json-config`)
- (@GermanBluefox) Fixed: the description of a CRON schedule was shown in English for Portuguese, Dutch and Chinese

### 10.4.6 (2026-11-08)
- (@GermanBluefox) Added: `SimpleCron` has the new mode "Hourly" for a fixed minute of every hour, e.g. `15 * * * *`
- (@GermanBluefox) Fixed: `SimpleCron` replaced every schedule that it cannot show with `* * * * *`, or dropped the weekdays, as soon as it was opened. Now the schedule stays unchanged and a hint is shown
- (@GermanBluefox) Fixed: `SimpleCron` "Interval between" over midnight gave the invalid `22-6`, and the same hour for from and to ran the whole day
- (@GermanBluefox) Fixed: `SimpleCron` and `ComplexCron` crashed on an invalid CRON. `DialogCron` does not accept it with OK anymore

### 10.4.5 (2026-11-08)
- (@GermanBluefox) Fixed: `ObjectBrowser`: `customFilter` with `common.role` as a string and with `common.custom` as an array hid the matching objects and showed all others

### 10.4.4 (2026-11-06)
- (@GermanBluefox) Changed: the welcome message in the browser console (`printPrompt`) shows a colored banner with the logo and the links as chips instead of ASCII art

### 10.4.3 (2026-11-05)
- (@GermanBluefox) Fixed: `LoaderCommunity` uses the background of the theme (modernDark/modernLight) or neutral #121212 in dark

### 10.4.2 (2026-11-05)
- (@GermanBluefox) Added: `ObjectBrowser` prop `objectsNotEditable`: objects read-only, state values still editable
- (@GermanBluefox) Added: `ObjectBrowser` checks the rights of each object: no edit or delete where the user may not

### 10.4.1 (2026-11-05)
- (@GermanBluefox) Changed: `UploadImage`: the upload symbol is animated (it bobs while a file is dragged over the drop area and moves up while the file is read), the drop area pulses while a file is dragged over it, also over an existing image, and a new image fades in
- (@GermanBluefox) Added: `UploadImage` got the props `uploading` and `uploadError`: while the parent uploads the image (e.g. writes it into a file) an upload arrow is shown in the corner of the image, followed by a check mark or a cross

### 10.4.0 (2026-11-04)
- (@GermanBluefox) Changed: the animated trash can is used for all delete buttons: file browser, `TreeTable`, `ColorPicker`, `DialogComplexCron` and the context menu of the object browser. The lid stays open while the delete confirmation is shown
- (@GermanBluefox) Changed: file browser: the reload button turns while the files are read
- (@GermanBluefox) Changed: object browser: the online/offline symbol of the devices is animated, when the state changes
- (@GermanBluefox) Changed: `DialogError` draws its error symbol
- (@GermanBluefox) Added: animated icons `IconCopyToClipboard` (check mark after copying), `IconThemeMode` (sun and moon turn into each other), `IconUpload` and `IconFilter`; `IconFolder` got the prop `toggleOnHover`
- (@GermanBluefox) Changed: object browser: the copy buttons confirm the copy with a check mark, also in `FileViewer`
- (@GermanBluefox) Changed: object browser: a command (`ack=false`) that the adapter confirms (`ack=true`) gets a check mark next to the value for a moment
- (@GermanBluefox) Changed: `ToggleThemeMenu` animates the change of the theme
- (@GermanBluefox) Changed: file browser: the upload arrow moves up while the files are uploaded, the drop area pulses while files are dragged over it
- (@GermanBluefox) Changed: object browser: the buttons "expand/collapse all" show on hover, what they will do; the import and export buttons have the animated upload symbol
- (@GermanBluefox) Changed: `TreeTable`: the children slide out from under their row, like in the object browser
- (@GermanBluefox) Changed: object browser: placeholder rows with a shimmer while the objects are loading, instead of a progress bar
- (@GermanBluefox) Fixed: object browser: the button "clear filter" in the header of the value column was shown when no filter was set, and hidden when one was set. Now its cross jumps away when the filter is cleared
- (@GermanBluefox) Fixed: object browser under web: the objects of the types `config`, `user` and `group` were listed under their name instead of their ID, and `config` objects outside of `system.` were missing. With `root`, only the objects below it are read, and the way down to it is expanded

### 10.3.16 (2026-11-04)
- (@GermanBluefox) Added: object browser shows an arrow up/down next to a changed number; a changed boolean flips
- (@GermanBluefox) Added: `SaveCloseButtons` shows a check mark after saving

### 10.3.15 (2026-11-03)
- (@GermanBluefox) Added: animated icons `IconPlayPause`, `IconStatusLed`, `IconResult`, `IconRefresh`, `IconBell`, `IconMenuArrow`, `IconTrash`, `IconConnectionState`, `IconExpertMode` and `IconFolder` (CSS/SVG)
- (@GermanBluefox) Changed: the object browser uses the animated reload and delete icons
- (@GermanBluefox) Changed: new expert mode symbol (mortarboard) in the object and file browser
- (@GermanBluefox) Changed: object browser: folders open with an animation, the children slide out from under the row
- (@GermanBluefox) Changed: new loading screen `LoaderCommunity` with the props `status`, `done` and `onFinished`; the previous one is `LoaderCommunityLegacy`

### 10.3.14 (2026-10-25)
- (@GermanBluefox) Added Icons and texts for new type: TV

### 10.3.13 (2026-10-23)
- (@GermanBluefox) Fixed: the object browser showed an object twice and copied its row while scrolling, if a sibling ID began with the same text followed by a space (e.g., `BLE_Steckdose` and `BLE_Steckdose 2`): https://github.com/ioBroker/ioBroker.admin/issues/3693

### 10.3.12 (2026-10-18)
- (@GermanBluefox) Fixed: the object browser did not scroll to the pre-selected object when its folders were not expanded yet, e.g. the first time an ID of a Blockly block was opened in the dialog: https://github.com/ioBroker/ioBroker.javascript/issues/2410

### 10.3.11 (2026-10-14)
- (@GermanBluefox) Changed: `GenericApp` asks for the system configuration, the instance object and the state of the Sentry plugin at once instead of one after the other, and does not wait for the UUID of the system anymore before `onConnectionReady()` - three round trips less before an app gets its turn, which a remote connection pays most for
- (@GermanBluefox) Changed: the Sentry SDK (180 KB) is only loaded when the instance really reports errors. It was part of every app before its first frame. Errors of the very first moment of an app are not reported anymore, as they were not before the UUID was read either
- (@GermanBluefox) Added: `"sideEffects": ["*.css"]` in package.json. Without it a bundler had to keep every module of the package that runs anything at its top level as soon as one export was used - the object browser, the file browser, the cron editor, the icon library. In vis-2 that was 1.5 MB in a runtime that uses ten exports

### 10.3.10 (2026-10-13)
- (@GermanBluefox) Fixed: the labels of the device types `rgb` and `rgbSingle`/`rgbwSingle` were swapped - `rgb` is now "R,G,B light - separate states" and `rgbSingle`/`rgbwSingle` are "RGB(W) light - single state"

### 10.3.9 (2026-10-03)
- (@GermanBluefox) Added: the context menu of the object browser has an entry "Edit name" (Alt+9). Giving an object a name is an everyday operation, so it needs neither the expert mode nor the big "Edit object" dialog, which the expert mode hides - it stands next to "Edit function" and "Edit room" and is offered wherever those are. A name that is translated keeps its other languages: only the language of the GUI is written, and the dialog says which languages stay untouched (ioBroker.admin#3640)

### 10.3.8 (2026-10-03)
- (@GermanBluefox) Added: CTRL+ENTER confirms the dialogs of the object browser - the export ("Only selected"), the rooms/functions of a row and "Edit object field" of a custom column. The confirming button of every one of these dialogs carries the hint as a tooltip

### 10.3.7 (2026-09-29)
- (@GermanBluefox) Improved Statistics card

### 10.3.6 (2026-09-26)

- (@GermanBluefox) Fixed: `Router.doNavigate` wrote the ID into the URL hash as it was, while `Router.getLocation` reads the hash by splitting it at "/" and decoding every part. An ID that contains a "/" - e.g. `ocpp.0./TACW1142021G1543.1.meterValues.Power_Active_Import` - was therefore cut off at its first slash on the way back, and its remainder landed in `arg`. The ID segment is URL-encoded now, so it survives the round trip, including the one a dialog makes when it only changes its tab (ioBroker.admin#3634). **Callers must pass the raw ID**: one that is already encoded is now encoded twice
- (@GermanBluefox) Changed: without the expert mode, the object browser no longer offers to delete an object of an adapter - neither the button in the row nor the entry in the context menu nor the `Delete` key. Deleting such an object can stop the adapter from working, and it is created again on the next start anyway. What a user creates themselves (`0_userdata.*`, `alias.*`) can still be deleted without the expert mode, and with the expert mode everything can be deleted as before (ioBroker.admin#3639)
- (@GermanBluefox) Fixed: the object browser threw `can't access property "<id>", this.objects is undefined` when a navigation target reached it before the object tree was read - which is what a route in the URL does. Such a target now waits for the tree instead of crashing the browser (ioBroker.admin#3634)

### 10.3.5 (2026-09-25)

- (@GermanBluefox) Added function `findObjectIcon`

### 10.3.4 (2026-09-23)

- (@GermanBluefox) Fixed: the schedule wizard threw the time of day away. A schedule with an exact time was saved as `{"time":{"exactTime":true}}` without the time itself, so it ran at 00:00 and the dialog showed `--:--` and "every day at undefined" when it was opened again (ioBroker.javascript#2386). A saved schedule that lacks a setting now also falls back to the default of that setting instead of `undefined`

### 10.3.3 (2026-09-23)

- (@krobipd) Improved: the object browser renders the rows around the visible area instead of every open row of the tree. Selecting a row, applying a filter or folding a node rebuilt every open row, and that cost grows with the size of the tree: measured with 4003 rows open, one click on a row blocked the main thread for 3.9 seconds and a filter for 2.6 seconds - with 603 rows it was 0.4 seconds each. Now it is 0 ms in both cases, and the table holds 38 rows instead of 4003 (1985 instead of 164652 DOM nodes). Scrolling, scrolling to a row and the keyboard navigation reach every row as before
- (@krobipd) Improved: a value that changes no longer rebuilds every open row of the object browser. Until now one state answered with a render of the whole table, and with a few hundred rows open that blocked the main thread for about a fifth of a second per value - on an installation whose adapters report all the time the table never stood still. A row is kept as it is unless its own state changed or something happened that concerns every row (filter, columns, theme, selection, a rebuilt tree). Measured in the admin with 542 open rows and ten state changes: 1937 ms of blocked main thread before, none after, with the new values shown in every case

### 10.3.2 (2026-09-22)

- (@GermanBluefox) Updated packages

### 10.3.1 (2026-09-15)

- (@GermanBluefox) Changed: the details of the selected object in the narrow view of the object browser were reworked - theme colors, the full ID with a copy button, a dash for empty values and buttons with tooltips

### 10.3.0 (2026-09-14)

- (@GermanBluefox) Added: the icon selector offers a library of 448 icons for rooms, buildings, furniture, lighting, climate, windows and shading, security, energy, water, household appliances, multimedia, garden, weather, people and more. Every icon has a name in all 11 languages, and the search looks through all categories. The icons are taken from Material Design Icons (Apache License 2.0), painted with `currentColor` and loaded only when the dialog is opened. The classic room and device icons stay available as their own categories
- (@GermanBluefox) Added: `getClassicIconTemplates()` returns the classic room and function templates with ID, name and icon, so the admin does not need its own copy of them any more. `loadIconLibrary()` and `getIconLibrarySvg()` give access to the icon library
- (@GermanBluefox) Changed: `onlyRooms` and `onlyDevices` of `IconSelector` and `IconPicker` only choose the category that is opened first - all other categories stay available
- (@GermanBluefox) Fixed: the classic room templates used the ID `windscreen` and had no `cellar`, while the admin creates the enums `vestibule` and `cellar`

### 10.2.3 (2026-09-04)

- (@GermanBluefox) Fixed: Expert button highlighted in the object browser

### 10.2.2 (2026-09-03)

- (@GermanBluefox) Fixed: the object browser lost the column widths as soon as the page was left and opened again. Every width class has its own widths, and the stored ones were written into the class that was guessed before the container was measured, so the table fell back to the defaults of the class it really had: https://github.com/ioBroker/ioBroker.admin/issues/3616
- (@GermanBluefox) Fixed: after reopening the object browser, the next resize stored only the two columns it touched and dropped every other width the user had set
- (@GermanBluefox) Fixed: with "Auto" switched off, the checkboxes for "Changed from", "Quality code", "Timestamp" and "Last change" had no effect, and the header of the states view showed those columns although the rows had no cells for them
- (@GermanBluefox) Fixed: the buttons column could not be resized, as neither it nor the value column in front of it had a resize handle
- (@GermanBluefox) Fixed: switching "Auto" off did not store the column selection, so after a reload the table showed nothing but the ID column
- (@GermanBluefox) A double click on a resize handle resets the widths of all width classes now, not only of the current one

### 10.2.1 (2026-08-31)

- (@GermanBluefox) Changed layouts for some components
- (@GermanBluefox) Color picker was updated
- (@GermanBluefox) Schedule wizard was updated

### 10.2.0 (2026-08-26)

- (@krobipd) Corrected: the object browser stayed empty after closing the object customization dialog if any object was changed while the dialog was open (ioBroker/ioBroker.admin#3391)
- (@krobipd) Changed: `ObjectBrowserClass.subscribes` and `.recordStates` are `Set`s instead of arrays now
- (@krobipd) Improved: object browser performance on large installations — bursts of object changes cause one tree rebuild instead of several, state-change echoes no longer trigger redraws, subscription bookkeeping is no longer quadratic, and rows outside the viewport skip layout and paint

### 10.1.0 (2026-08-13)

- (@GermanBluefox) Updated `@iobroker/type-detector` to 6.0.0
- (@GermanBluefox) Added icons and names for the device types `airPurifier`, `airQuality`, `coAlarm`, `contact`, `electricity`, `fan`, `fillLevel`, `flow`, `pressure`, `pump` and `unknown`
- (@GermanBluefox) Removed the names of the no longer existing device types `url` and `valve`
- (@GermanBluefox) Corrected the Spanish translations of the device types, as they were never loaded
- (@GermanBluefox) Added `npm run check-device-types` to detect missing device type icons and names

### 10.0.16 (2026-08-10)

- (@GermanBluefox) Corrected the text color of the filled alerts (snackbars) in the dark themes

### 10.0.15 (2026-08-07)

- (@GermanBluefox) Tuned TextWithIcon component

### 10.0.14 (2026-08-07)

- (@GermanBluefox) Allowed to tap empty value to edit the value in the `TreeTable` component (mobile view)
- (@GermanBluefox) Updated packages

### 10.0.12 (2026-08-02)

- (@GermanBluefox) Replaced the spark line

### 10.0.11 (2026-07-31)

- (@GermanBluefox) Added support of styled scrollbars

### 10.0.6 (2026-07-30)

- (@GermanBluefox) Added modern themes

### 10.0.5 (2026-07-27)

- (@GermanBluefox) I18n was improved

### 10.0.4 (2026-07-26)

- (@GermanBluefox) Better typing for the `ObjectBrowser` component

### 10.0.3 (2026-07-25)

- (@GermanBluefox) Split the object browser into the directory `Components/ObjectBrowser` (no API changes)

### 10.0.2 (2026-07-25)

- (@GermanBluefox) BREAKING: Package renamed from `@iobroker/adapter-react-v5` to `@iobroker/gui-components`
- (@GermanBluefox) BREAKING: React19 + MUI9
- (@GermanBluefox) BREAKING: Removed `LegacyConnection`. Use `Connection`/`AdminConnection` instead
- (@GermanBluefox) Used TypeScript 6
- (@GermanBluefox) Updated README and added the migration guide `MIGRATION_8_10.md`

### 8.3.2 (2026-07-22)

- (@GermanBluefox) Corrected tooltip if object is wrong

### 8.3.1 (2026-07-12)

- (@GermanBluefox) Used strict types

### 8.2.13 (2026-06-21)

- (@GermanBluefox) Updated socket-client package to support web-socket-only mode

### 8.2.12 (2026-06-20)

- (@GermanBluefox) Corrected InfoBox color

### 8.2.11 (2026-06-19)

- (@GermanBluefox) Correcting background of state if overloaded
- (@GermanBluefox) Moved translations for json-config to another package

### 8.2.10 (2026-06-16)

- (@GermanBluefox) Corrected the folder creation

### 8.2.9 (2026-06-12)

- (@GermanBluefox) Updated socket-client package to support reverse proxy

### 8.2.8 (2026-06-11)

- (@GermanBluefox) Added object and file navigation

### 8.2.7 (2026-05-29)

- (@GermanBluefox) Updated loader

### 8.2.6 (2026-05-25)

- (@GermanBluefox) Updated loader

### 8.2.4 (2026-05-15)

- (@GermanBluefox) allowed to define the theme by query parameter `?theme=dark` or `?theme=light` or `?theme=auto`

### 8.2.2 (2026-04-21)

- (@GermanBluefox) Force using React 18

### 8.2.0 (2026-04-17)

- (@GermanBluefox) Added support for a new post-message about the theme change
- (@GermanBluefox) Updated packages

### 8.1.8 (2026-04-11)

- (@GermanBluefox) Fixed some minor bugs

### 8.1.6 (2026-03-24)

- (@GermanBluefox) Added translations

### 8.1.4 (2026-03-21)

- (@GermanBluefox) Optimisations of the translation engine

### 8.1.3 (2026-03-09)

- (@GermanBluefox) Added export of the types icons

### 8.1.2 (2026-03-05)

- (@GermanBluefox) Updated packages

### 8.1.1 (2026-03-02)

- (@GermanBluefox) Force react 18

### 8.0.21 (2026-02-10)

- (@GermanBluefox) Added translations

### 8.0.20 (2026-02-09)

- (@GermanBluefox) Small typing fixes

### 8.0.17 (2026-01-27)

- (@GermanBluefox) Added percentage icon

### 8.0.16 (2025-12-16)

- (@GermanBluefox) Updated packages and used standard GitHub actions

### 8.0.13 (2025-11-13)

- (@GermanBluefox) Changed theme for NW

### 8.0.12 (2025-11-09)

- (@GermanBluefox) Fixing ref for Icon and TabContent components

### 8.0.9 (2025-11-02)

- (@GermanBluefox) Added possibility to import objects from text
- (@GermanBluefox) Object browser was split into a few files

### 8.0.7 (2025-10-28)

- (@GermanBluefox) Added `updateSmartNameEx` function to Utils
- (@GermanBluefox) Corrected expert mode toggle in object browser

### 8.0.5 (2025-10-25)

- (@GermanBluefox) Fixed filter in the object browser

### 8.0.3 (2025-10-23)

- (@GermanBluefox) Split packages from mono-repo

### 7.2.3 (2024-10-05)

- (@GermanBluefox) Corrected error in the simple CRON dialog

### 7.2.2 (2024-10-04)

- (@GermanBluefox) Small layout change for Icon Picker

### 7.2.1 (2024-09-30)

- (@GermanBluefox) Allowed using an array of elements in dialogs
- (@GermanBluefox) Allowed to use `socket.iob` instead of `socket.io`

### 7.1.4 (2024-09-15)

- (@GermanBluefox) Updated socket classes

### 7.1.3 (2024-09-15)

- (@GermanBluefox) Updated socket classes
- (@GermanBluefox) Added additional confirmation dialog for CRONs for every minute execution

### 7.1.1 (2024-09-13)

- (@GermanBluefox) Corrected TabContainer

### 7.1.0 (2024-09-12)

- (@GermanBluefox) Optimized the icon picker
- (@GermanBluefox) Used common eslint-config

### 7.0.2 (2024-09-10)

- (@GermanBluefox) Showed the context menu under cursor position in the object browser
- (@GermanBluefox) Added links to aliases in the object browser

### 7.0.1 (2024-08-29)

- (@GermanBluefox) Updated the object browser
- (@GermanBluefox) Used MUI Library 6.0

### 6.1.10 (2024-08-30)

- (@GermanBluefox) Updated the object browser

### 6.1.9 (2024-08-14)

- (@GermanBluefox) Updated JSON schema

### 6.1.8 (2024-08-03)

- (@GermanBluefox) Added translations

### 6.1.6 (2024-07-23)

- (@GermanBluefox) Optimize package

### 6.1.5 (2024-07-20)

- (@GermanBluefox) Added sources to package

### 6.1.3 (2024-07-20)

- (@GermanBluefox) Better typing of legacy connection

### 6.1.1 (2024-07-16)

- (@GermanBluefox) Added translations

### 6.1.0 (2024-07-15)

- (@GermanBluefox) Replace by CRON to text the package to `cronstrue`

### 6.0.19 (2024-07-14)

- (@GermanBluefox) added some packages for federation

### 6.0.17 (2024-07-14)

- (@GermanBluefox) Allowed playing mp3 files in the file browser
- (@GermanBluefox) Corrected jump by object selection

### 6.0.14 (2024-07-07)

- (@GermanBluefox) Corrected theme type selection

### 6.0.13 (2024-06-30)

- (@GermanBluefox) Corrected color picker

### 6.0.12 (2024-06-29)

- (@GermanBluefox) Added support for the overrides in the theme

### 6.0.10 (2024-06-27)

- (@GermanBluefox) Added translation
- (@GermanBluefox) Mobile object browser improved

### 6.0.9 (2024-06-26)

- (@GermanBluefox) Corrected Icons

### 6.0.8 (2024-06-26)

- (@GermanBluefox) Corrected types of the select ID dialog
- (@GermanBluefox) Made the tooltips neutral to the pointer events

### 6.0.6 (2024-06-24)

- (@GermanBluefox) Synchronised with admin
- (@GermanBluefox) Added translations for time scheduler

### 6.0.4 (2024-06-21)

- (@GermanBluefox) Removed the usage of `withStyles` in favor of `sx` and `style` properties (see [Migration from v5 to v6](#migration-from-v5-to-v6)
- (@GermanBluefox) (BREAKING) Higher version of `@mui/material` (5.15.20) is used

### 5.0.8 (2024-06-15)

- (@GermanBluefox) Added `modulefederation.admin.config.js` for module federation

### 5.0.5 (2024-06-10)

- (@GermanBluefox) Sources were synchronized with admin

### 5.0.4 (2024-06-07)

- (@GermanBluefox) Added better typing

### 5.0.2 (2024-05-30)

- (@GermanBluefox) Added better typing
- (@GermanBluefox) Json-Config is now a separate package and must be installed additionally

### 5.0.0 (2024-05-29)

- (@GermanBluefox) Types are now exported
- (@GermanBluefox) Translator renamed to Translate
- (@GermanBluefox) Breaking: Theme renamed to IobTheme because of the naming conflict

### 4.13.24 (2024-05-25)

- (@GermanBluefox) Updated packages

- ### 4.13.22 (2024-05-23)
- (@GermanBluefox) Updated packages

### 4.13.20 (2024-05-22)

- (@GermanBluefox) Better types added
- (@GermanBluefox) updated theme definitions
- (@GermanBluefox) corrected dates in cron dialog

### 4.13.14 (2024-05-19)

- (@GermanBluefox) Updated packages

### 4.13.13 (2024-05-09)

- (@GermanBluefox) Updated ioBroker types

### 4.13.12 (2024-05-06)

- (@GermanBluefox) All files are migrated to TypeScript

### 4.13.11 (2024-04-23)

- (@GermanBluefox) Corrected the size of icons

### 4.13.10 (2024-04-22)

- (@GermanBluefox) Migrated all icons to TypeScript

### 4.13.9 (2024-04-20)

- (@GermanBluefox) Updated socket-client package

### 4.13.8 (2024-04-19)

- (@GermanBluefox) Corrected CRON selector

### 4.13.7 (2024-04-19)

- (@GermanBluefox) Migrated ColorPicker to TypeScript

### 4.13.6 (2024-04-11)

- (@GermanBluefox) Migrated TreeTable to TypeScript
- (@GermanBluefox) corrected the object subscription

### 4.13.5 (2024-04-02)

- (@GermanBluefox) used new connection classes
- (@GermanBluefox) Improved the `SelectID` dialog

### 4.13.3 (2024-04-01)

- (@GermanBluefox) used new connection classes

### 4.12.3 (2024-03-30)

- (@GermanBluefox) Migrated legacy connection to TypeScript

### 4.12.2 (2024-03-25)

- (@GermanBluefox) Added support for remote cloud

### 4.11.6 (2024-03-19)

- (@GermanBluefox) Corrected rendering of LoaderMV

### 4.11.4 (2024-03-18)

- (@GermanBluefox) Corrected types of IconPicker

### 4.11.3 (2024-03-17)

- (@GermanBluefox) Made filters for the file selector dialog optional

### 4.11.2 (2024-03-16)

- (@GermanBluefox) Migrated GenericApp to TypeScript

### 4.10.4 (2024-03-16)

- (@GermanBluefox) Migrated some components to TypeScript

### 4.10.1 (2024-03-11)

- (@GermanBluefox) Migrated some components to TypeScript

### 4.9.11 (2024-03-08)

- (foxriver76) type GenericApp socket correctly

### 4.9.10 (2024-02-21)

- (@GermanBluefox) translations
- (@GermanBluefox) updated JSON config

### 4.9.9 (2024-02-16)

- (foxriver76) also check plugin state of instance to see if Sentry is explicitly disabled

### 4.9.8 (2024-02-13)

- (@GermanBluefox) allowed hiding wizard in cron dialog

### 4.9.7 (2024-02-03)

- (foxriver76) allow passing down the instance number do avoid determining from url

### 4.9.5 (2024-01-01)

- (foxriver76) make `copyToClipboard` event parameter optional

### 4.9.4 (2024-01-01)

- (foxriver76) try to fix `SelectID` scrolling

### 4.9.2 (2023-12-30)

- (foxriver76) bump version of `@iobroker/json-config`

### 4.9.1 (2023-12-22)

- (foxriver76) `@iobroker/json-config` moved to real dependencies

### 4.9.0 (2023-12-22)

- (foxriver76) migrate to `@iobroker/json-config` module to have a single point of truth
- (@GermanBluefox) Allowed using of `filterFunc` as string

### 4.8.1 (2023-12-14)

- (@GermanBluefox) Added Device manager to JSON Config

### 4.7.15 (2023-12-12)

- (@GermanBluefox) Corrected parsing of a text

### 4.7.13 (2023-12-10)

- (@GermanBluefox) Added possibility to define the root style and embedded property

### 4.7.11 (2023-12-06)

- (@GermanBluefox) Extended color picker with "noInputField" option

### 4.7.9 (2023-12-04)

- (@GermanBluefox) Corrected the icon picker

### 4.7.8 (2023-12-04)

- (foxriver76) port to `@iobroker/types`

### 4.7.6 (2023-11-29)

- (@GermanBluefox) Added translations

### 4.7.5 (2023-11-28)

- (@GermanBluefox) Corrected subscribe on objects in the legacy connection

### 4.7.4 (2023-11-23)

- (@GermanBluefox) Updated packages
- (@GermanBluefox) Made getStates method in legacy connection compatible with new one

### 4.7.3 (2023-11-08)

- (@GermanBluefox) Updated packages

### 4.7.2 (2023-11-03)

- (foxriver76) fixed the problem with color picker, where editing TextField was buggy
- (foxriver76) fixed light mode color of a path in FileBrowser

### 4.7.0 (2023-10-31)

- (@GermanBluefox) Synced with admin
- (@GermanBluefox) Added GIF to image files

### 4.6.7 (2023-10-19)

- (@GermanBluefox) Added return value for `subscribeOnInstance` for Connection class

### 4.6.6 (2023-10-13)

- (@GermanBluefox) Fixed the legacy connection

### 4.6.5 (2023-10-12)

- (foxriver76) fixed object browser with date

### 4.6.4 (2023-10-11)

- (@GermanBluefox) Updated the packages

### 4.6.3 (2023-10-09)

- (@GermanBluefox) Just updated the packages
- (@GermanBluefox) Synced with admin

### 4.6.2 (2023-09-29)

- (@GermanBluefox) Experimental feature added: update states on re-subscribe

### 4.5.5 (2023-09-27)

- (@GermanBluefox) Added export for IconNoIcon

### 4.5.4 (2023-09-17)

- (@GermanBluefox) Added the restricting to folder property for select file dialog

### 4.5.3 (2023-08-20)

- (foxriver76) fixed CSS classes of TableResize, see https://github.com/ioBroker/ioBroker.admin/issues/1860

### 4.5.2 (2023-08-20)

- (foxriver76) added missing export of TableResize

### 4.5.1 (2023-08-19)

- (foxriver76) fix dialog TextInput

### 4.5.0 (2023-08-18)

- (@GermanBluefox) Synchronize components with admin

### 4.4.8 (2023-08-17)

- (@GermanBluefox) Added translations

### 4.4.7 (2023-08-10)

- (@GermanBluefox) Added `subscribeStateAsync` method to wait for answer
- (@GermanBluefox) Added support for arrays for un/subscriptions

### 4.4.5 (2023-08-01)

- (@GermanBluefox) Updated packages

### 4.3.3 (2023-07-28)

- (@GermanBluefox) Added translations

### 4.3.0 (2023-07-19)

- (@GermanBluefox) Updated packages
- (@GermanBluefox) Added translations
- (@GermanBluefox) Synced object browser
- (@GermanBluefox) formatting

### 4.2.1 (2023-07-17)

- (@GermanBluefox) Updated packages
- (@GermanBluefox) Added translations

### 4.2.0 (2023-07-07)

- (@GermanBluefox) Updated packages
- (@GermanBluefox) Added new method `getObjectsById` to the socket communication

### 4.1.2 (2023-06-20)

- (@GermanBluefox) Allowed setting theme name directly by theme toggle

### 4.1.0 (2023-05-10)

- (@GermanBluefox) `craco-module-federation.js` was added. For node 16

### 4.0.27 (2023-05-09)

- (@GermanBluefox) Allowed showing only specific root in SelectIDDialog

### 4.0.26 (2023-05-08)

- (@GermanBluefox) Added IDs to the buttons in the dialog for GUI tests

### 4.0.25 (2023-04-23)

- (@GermanBluefox) Extended `TextWithIcon` with defined color and icon

### 4.0.24 (2023-04-03)

- (@GermanBluefox) Updated the file selector in tile mode

### 4.0.23 (2023-03-27)

- (@GermanBluefox) Added translations

### 4.0.22 (2023-03-22)

- (@GermanBluefox) Re-Activate legacy connection

### 4.0.21 (2023-03-22)

- (@GermanBluefox) Added translations

### 4.0.20 (2023-03-21)

- (@GermanBluefox) Color picker was improved

### 4.0.19 (2023-03-20)

- (@GermanBluefox) Packages were updated
- (@GermanBluefox) Added new translations

### 4.0.18 (2023-03-16)

- (@GermanBluefox) Packages were updated

### 4.0.17 (2023-03-15)

- (@GermanBluefox) Added translations
- (@GermanBluefox) Added port controller to JSON config

### 4.0.15 (2023-03-12)

- (@GermanBluefox) Updated the object browser and file browser

### 4.0.14 (2023-03-03)

- (@GermanBluefox) added handler of alert messages

### 4.0.13 (2023-02-15)

- (@GermanBluefox) Corrected the theme button

### 4.0.12 (2023-02-15)

- (@GermanBluefox) made the fix for `echarts`

### 4.0.11 (2023-02-14)

- (@GermanBluefox) Updated packages
- (@GermanBluefox) The `chartReady` event was omitted

### 4.0.10 (2023-02-10)

- (@GermanBluefox) Updated packages
- (@GermanBluefox) made the fix for `material`

### 4.0.9 (2023-02-02)

- (@GermanBluefox) Updated packages

### 4.0.8 (2022-12-19)

- (@GermanBluefox) Extended socket with `log` command

### 4.0.6 (2022-12-19)

- (@GermanBluefox) Corrected URL for the connection

### 4.0.5 (2022-12-14)

- (@GermanBluefox) Added support of custom palette for color picker

### 4.0.2 (2022-12-01)

- (@GermanBluefox) use `@iobroker/socket-client` instead of `Connection.tsx`

### 3.5.3 (2022-11-30)

- (@GermanBluefox) Improved `renderTextWithA` function to support `<b>` and `<i>` tags

### 3.5.2 (2022-11-30)

- (@GermanBluefox) updated json config component

### 3.4.1 (2022-11-29)

- (@GermanBluefox) Added button text for message dialog

### 3.4.0 (2022-11-29)

- (@GermanBluefox) Added file selector

### 3.3.0 (2022-11-26)

- (@GermanBluefox) Added subscribe on files

### 3.2.7 (2022-11-13)

- (@GermanBluefox) Added `fullWidth` property to `Dialog`

### 3.2.6 (2022-11-08)

- (xXBJXx) Improved TreeTable component

### 3.2.5 (2022-11-08)

- (@GermanBluefox) Added the role filter for the object browser

### 3.2.4 (2022-11-03)

- (@GermanBluefox) Added support for alfa channel for `invertColor`

### 3.2.3 (2022-10-26)

- (@GermanBluefox) Corrected expert mode for object browser

### 3.2.2 (2022-10-25)

- (@GermanBluefox) Added support for prefixes for translations

### 3.2.1 (2022-10-24)

- (@GermanBluefox) Corrected color inversion

### 3.2.0 (2022-10-19)

- (@GermanBluefox) Added ukrainian translation

### 3.1.35 (2022-10-17)

- (@GermanBluefox) small changes for material

### 3.1.34 (2022-08-24)

- (@GermanBluefox) Implemented fallback to english by translations

### 3.1.33 (2022-08-24)

- (@GermanBluefox) Added support for onchange flag

### 3.1.30 (2022-08-23)

- (@GermanBluefox) Added method `getCompactSystemRepositories`
- (@GermanBluefox) corrected error in `ObjectBrowser`

### 3.1.27 (2022-08-01)

- (@GermanBluefox) Disable file editing in FileViewer

### 3.1.26 (2022-08-01)

- (@GermanBluefox) Added translations
- (@GermanBluefox) JSON schema was extended with missing definitions

### 3.1.24 (2022-07-28)

- (@GermanBluefox) Updated file browser and object browser

### 3.1.23 (2022-07-25)

- (@GermanBluefox) Extend custom filter for object selector

### 3.1.22 (2022-07-22)

- (@GermanBluefox) Added i18n tools for development

### 3.1.20 (2022-07-14)

- (@GermanBluefox) Allowed showing the select dialog with the expert mode enabled

### 3.1.19 (2022-07-08)

- (@GermanBluefox) Allowed extending translations for all languages together

### 3.1.18 (2022-07-06)

- (@GermanBluefox) Added translation

### 3.1.17 (2022-07-05)

- (@GermanBluefox) Deactivate JSON editor for JSONConfig because of space

### 3.1.16 (2022-06-27)

- (@GermanBluefox) Update object browser

### 3.1.15 (2022-06-27)

- (@GermanBluefox) Allowed using of spaces in name

### 3.1.14 (2022-06-23)

- (@GermanBluefox) Added translations

### 3.1.11 (2022-06-22)

- (@GermanBluefox) Added preparations for iobroker cloud

### 3.1.10 (2022-06-22)

- (@GermanBluefox) Added translations

### 3.1.9 (2022-06-20)

- (@GermanBluefox) Allowed working behind reverse proxy

### 3.1.7 (2022-06-19)

- (@GermanBluefox) Added file select dialog

### 3.1.3 (2022-06-13)

- (@GermanBluefox) Added table with resized headers

### 3.1.2 (2022-06-09)

- (@GermanBluefox) Added new document icon (read only)

### 3.1.1 (2022-06-09)

- (@GermanBluefox) Allowed working behind reverse proxy

### 3.1.0 (2022-06-07)

- (@GermanBluefox) Some german texts were corrected

### 3.0.17 (2022-06-03)

- (@GermanBluefox) Allowed calling getAdapterInstances not for admin too

### 3.0.15 (2022-06-01)

- (@GermanBluefox) Updated JsonConfigComponent: password, table

### 3.0.14 (2022-05-25)

- (@GermanBluefox) Added ConfigGeneric to import

### 3.0.7 (2022-05-25)

- (@GermanBluefox) Made the module definitions

### 3.0.6 (2022-05-25)

- (@GermanBluefox) Added JsonConfigComponent

### 2.1.11 (2022-05-24)

- (@GermanBluefox) Update file browser. It supports now the file changed events.

### 2.1.10 (2022-05-24)

- (@GermanBluefox) Corrected object browser

### 2.1.9 (2022-05-16)

- (@GermanBluefox) Corrected expert mode in object browser

### 2.1.7 (2022-05-09)

- (@GermanBluefox) Changes were synchronized with adapter-react-v5
- (@GermanBluefox) Added `I18n.disableWarning` method

### 2.1.6 (2022-03-28)

- (@GermanBluefox) Added `log` method to connection
- (@GermanBluefox) Corrected translations

### 2.1.1 (2022-03-27)

- (@GermanBluefox) Corrected error in TreeTable

### 2.1.0 (2022-03-26)

- (@GermanBluefox) BREAKING_CHANGE: Corrected error with readFile(base64=false)

### 2.0.0 (2022-03-26)

- (@GermanBluefox) Initial version

### 0.1.0 (2022-03-23)

- (@GermanBluefox) Fixed theme errors

### 0.0.4 (2022-03-22)

- (@GermanBluefox) Fixed eslint warnings

### 0.0.3 (2022-03-19)

- (@GermanBluefox) beta version

### 0.0.2 (2022-02-24)

- (@GermanBluefox) try to publish a first version

### 0.0.1 (2022-02-24)

- initial commit

## License

The MIT License (MIT)

Copyright (c) 2019-2027 @GermanBluefox <dogafox@gmail.com>

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## Third-party notices

### Lucide

The line icons of the icon library (`ICON_LIBRARY_LINES`, used by `IconSelector` and `IconRoom`) are taken from [Lucide](https://lucide.dev) 1.90.0 or drawn for ioBroker in its style. Its license:

```text
ISC License

Copyright (c) 2026 Lucide Icons and Contributors

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.

---

The following Lucide icons are derived from the Feather project:

airplay, alert-circle, alert-octagon, alert-triangle, aperture, arrow-down-circle, arrow-down-left, arrow-down-right, arrow-down, arrow-left-circle, arrow-left, arrow-right-circle, arrow-right, arrow-up-circle, arrow-up-left, arrow-up-right, arrow-up, at-sign, calendar, cast, check, chevron-down, chevron-left, chevron-right, chevron-up, chevrons-down, chevrons-left, chevrons-right, chevrons-up, circle, clipboard, clock, code, columns, command, compass, corner-down-left, corner-down-right, corner-left-down, corner-left-up, corner-right-down, corner-right-up, corner-up-left, corner-up-right, crosshair, database, divide-circle, divide-square, dollar-sign, download, external-link, feather, frown, hash, headphones, help-circle, info, italic, key, layout, life-buoy, link-2, link, loader, lock, log-in, log-out, maximize, meh, minimize, minimize-2, minus-circle, minus-square, minus, monitor, moon, more-horizontal, more-vertical, move, music, navigation-2, navigation, octagon, pause-circle, percent, plus-circle, plus-square, plus, power, radio, rss, search, server, share, shopping-bag, sidebar, smartphone, smile, square, table-2, tablet, target, terminal, trash-2, trash, triangle, tv, type, upload, x-circle, x-octagon, x-square, x, zoom-in, zoom-out

The MIT License (MIT) (for the icons listed above)

Copyright (c) 2013-present Cole Bemis

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
