export { Theme } from './Theme';
export { getModernTheme, MODERN_DARK, MODERN_LIGHT, type ModernTokens } from './ThemeModern';
export { GenericApp } from './GenericApp';
export { I18n } from './i18n';
export { printPrompt } from './Prompt';
export { ColorPicker, parseColor, formatColor } from './Components/ColorPicker';
export type { ColorPickerFormat, RGBColor } from './Components/ColorPicker';
export { ComplexCron } from './Components/ComplexCron';
export { copy } from './Components/CopyToClipboard';
export { CustomModal } from './Components/CustomModal';
export {
    FileBrowser,
    type MetaACL,
    type MetaObject,
    type FileBrowserProps,
    type FileBrowserNavigation,
    type FolderOrFileItem,
    type Folders,
    FileBrowserClass,
} from './Components/FileBrowser';
export {
    EXTENSIONS,
    FileViewer,
    FileViewerClass,
    type FileViewerProps,
    type FileViewerState,
} from './Components/FileViewer';
export { getSystemIcon, getSelectIdIcon, Icon } from './Components/Icon';
export { IconPicker } from './Components/IconPicker';
export { IconSelector } from './Components/IconSelector';
export {
    loadIconLibrary,
    getIconLibrarySvg,
    getIconLibraryLineSvgCode,
    getIconLibraryName,
    isIconLibraryMatch,
    type IconLibrary,
} from './Components/IconLibrary/iconLibrary';
export type {
    IconLibraryCategory,
    IconLibraryItem,
    IconLibraryLineItem,
    IconLibraryLineNode,
} from './Components/IconLibrary/types';
export {
    getIconRoomLook,
    getIconRoomColor,
    isOwnRoomIcon,
    ICON_ROOM_HUES,
    type IconRoomLook,
    type IconRoomKind,
    type IconRoomHue,
} from './Components/IconLibrary/rooms';
export { getClassicIconTemplates, type ClassicIconTemplate } from './Components/IconLibrary/classicIcons';
export { Image } from './Components/Image';
export { DeviceTypeSelector } from './Components/DeviceType/DeviceTypeSelector';
export { DeviceSelector, type DeviceSelectorProps, type DeviceSelectorView } from './Components/DeviceSelector';
export { DeviceTypeIcon } from './Components/DeviceType/DeviceTypeIcon';
export { STATES_NAME_ICONS } from './Components/DeviceType/DeviceTypeOptions';
export { extendDeviceTypeTranslation } from './Components/DeviceType/deviceTypeTranslations';
export {
    type IconPropsSVG,
    Cleaner,
    DoorClosed,
    DoorOpened,
    FireOff,
    FireOn,
    FloodOff,
    FloodOn,
    Gate,
    HeatValve,
    Home,
    Humidity,
    IconHome,
    Jalousie,
    Material,
    MotionOff,
    MotionOn,
    PushButton,
    RepairExpert,
    RGB,
    Socket,
    Thermometer,
    ThermometerSimple,
    Thermostat,
    Valve,
    WindowClosed,
    WindowOpened,
    WindowTilted,
} from './Components/DeviceType/icons';
export { Loader } from './Components/Loader';
export { Logo } from './Components/Logo';
export { MDUtils } from './Components/MDUtils';
export { ObjectBrowserClass, ObjectBrowser, getSelectIdIconFromObjects, ITEM_IMAGES } from './Components/ObjectBrowser';
export {
    type TreeItemData,
    type TreeItem,
    type ObjectBrowserFilter,
    type ObjectBrowserCustomFilter,
    type ObjectBrowserColumn,
    type ObjectBrowserProps,
    type ObjectBrowserNavigation,
    type ObjectBrowserUsage,
} from './Components/ObjectBrowser/types';

export { InfoBox } from './Components/InfoBox';
export { Router } from './Components/Router';
export { SaveCloseButtons } from './Components/SaveCloseButtons';
export { Schedule, type ScheduleConfig } from './Components/Schedule';
export { ScrollbarStyles } from './Components/ScrollbarStyles';
export { SelectWithIcon } from './Components/SelectWithIcon';
export { StatCard, CardTitle, InfoRow } from './Components/StatCard';
export { TabContainer } from './Components/TabContainer';
export { TabContent } from './Components/TabContent';
export { TabHeader } from './Components/TabHeader';
export { TableResize } from './Components/TableResize';
export { TextWithIcon } from './Components/TextWithIcon';
export { ToggleThemeMenu } from './Components/ToggleThemeMenu';
export { TreeTable } from './Components/TreeTable';
export { UploadImage } from './Components/UploadImage';
export { Utils } from './Components/Utils';
export { withWidth } from './Components/withWidth';
export { cron2state, SimpleCron } from './Components/SimpleCron';
export { convertCronToText } from './Components/SimpleCron/cronText';
export { LoaderVendor } from './Components/Loaders/Vendor';
export { LoaderPT } from './Components/Loaders/PT';
export { LoaderMV } from './Components/Loaders/MV';
export { LoaderNW } from './Components/Loaders/NW';
export { LoaderHA } from './Components/Loaders/HA';
export { LoaderCommunity } from './Components/Loaders/Community';
export { LoaderCommunityLegacy } from './Components/Loaders/CommunityLegacy';
export { type AnimatedIconProps } from './Components/AnimatedIcons/common';
export { IconPlayPause, type IconPlayPauseProps } from './Components/AnimatedIcons/IconPlayPause';
export { IconStatusLed, type IconStatusLedProps } from './Components/AnimatedIcons/IconStatusLed';
export { IconResult, type IconResultProps } from './Components/AnimatedIcons/IconResult';
export { IconRefresh, type IconRefreshProps } from './Components/AnimatedIcons/IconRefresh';
export { IconBell, type IconBellProps } from './Components/AnimatedIcons/IconBell';
export { IconMenuArrow, type IconMenuArrowProps } from './Components/AnimatedIcons/IconMenuArrow';
export { IconTrash, type IconTrashProps } from './Components/AnimatedIcons/IconTrash';
export { IconConnectionState, type IconConnectionStateProps } from './Components/AnimatedIcons/IconConnectionState';
export { IconExpertMode, type IconExpertModeProps } from './Components/AnimatedIcons/IconExpertMode';
export { IconFolder, type IconFolderProps } from './Components/AnimatedIcons/IconFolder';
export { IconCopyToClipboard, type IconCopyToClipboardProps } from './Components/AnimatedIcons/IconCopyToClipboard';
export { IconThemeMode, type IconThemeModeProps } from './Components/AnimatedIcons/IconThemeMode';
export { IconUpload, type IconUploadProps } from './Components/AnimatedIcons/IconUpload';
export { IconFilter, type IconFilterProps } from './Components/AnimatedIcons/IconFilter';
export { type IconProps } from './Components/Icon';
export { type IconsIconProps } from './icons/types';
export { IconAdapter } from './icons/IconAdapter';
export { IconAlias } from './icons/IconAlias';
export { IconRoom, type IconRoomProps } from './icons/IconRoom';
export { IconButtonImage } from './icons/IconButtonImage';
export { IconChannel } from './icons/IconChannel';
export { IconClearFilter } from './icons/IconClearFilter';
export { IconClosed } from './icons/IconClosed';
export { IconCopy } from './icons/IconCopy';
export { IconDevice } from './icons/IconDevice';
export { IconDocument } from './icons/IconDocument';
export { IconDocumentReadOnly } from './icons/IconDocumentReadOnly';
export { IconExpert } from './icons/IconExpert';
export { IconFx } from './icons/IconFx';
export { IconInstance } from './icons/IconInstance';
export { IconLogout } from './icons/IconLogout';
export { IconNoIcon } from './icons/IconNoIcon';
export { IconOpen } from './icons/IconOpen';
export { IconState } from './icons/IconState';
export { IconVacuum } from './icons/IconVacuum';
export { DialogComplexCron } from './Dialogs/ComplexCron';
export { DialogComplexCron as ComplexCronDialog } from './Dialogs/ComplexCron'; // deprecated
export { DialogConfirm } from './Dialogs/Confirm';
export { DialogConfirm as Confirm } from './Dialogs/Confirm'; // deprecated
export { DialogCron } from './Dialogs/Cron';
export { DialogCron as Cron } from './Dialogs/Cron'; // deprecated
export { DialogError } from './Dialogs/Error';
export { DialogError as Error } from './Dialogs/Error'; // deprecated
export { DialogMessage } from './Dialogs/Message';
export { DialogMessage as Message } from './Dialogs/Message'; // deprecated
export { DialogSelectID, type SelectIDFilters, type SelectIDView } from './Dialogs/SelectID';
export { DialogSelectID as SelectID } from './Dialogs/SelectID'; // deprecated
export { DialogSelectFile } from './Dialogs/SelectFile';
export { DialogSelectFile as SelectFile } from './Dialogs/SelectFile'; // deprecated
export {
    DialogSelectDiskPath,
    type DialogSelectDiskPathProps,
    type DiskDirAnswer,
    type DiskDirEntry,
    type DiskPathAccess,
} from './Dialogs/SelectDiskPath';
export { DialogSimpleCron } from './Dialogs/SimpleCron';
export { DialogSimpleCron as SimpleCronDialog } from './Dialogs/SimpleCron'; // deprecated
export { DialogTextInput } from './Dialogs/TextInput';
export { DialogTextInput as TextInput } from './Dialogs/TextInput'; // deprecated
export { Connection, PROGRESS, ERRORS, PERMISSION_ERROR } from './Connection';
export { AdminConnection } from './AdminConnection';
export { dictionary } from './dictionary';
// `LegacyConnection` was removed in v9. The types it used to re-export now come directly
// from `@iobroker/socket-client`, `pattern2RegEx` from the object browser utils.
export { type ConnectOptions, type SocketClient, type BinaryStateChangeHandler } from '@iobroker/socket-client';
export { pattern2RegEx } from './Components/ObjectBrowser/utils';

export {
    type IobUri,
    type IobUriType,
    type IobUriParsed,
    getAttrInObject,
    setAttrInObject,
    iobUriToString,
    iobUriParse,
    iobUriRead,
} from './Components/IobUri';

export type {
    Translate,
    ConnectionProps,
    OldObject,
    ObjectChangeHandler,
    ThemeName,
    ThemeType,
    GenericAppProps,
    GenericAppSettings,
    IobTheme,
    Width,
    GenericAppState,
} from './types';

export { moduleFederationShared } from './modulefederation.admin.config';
