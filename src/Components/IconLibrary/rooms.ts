/**
 * Which line icon and which colour a room gets, found from its name and the ID of its enum.
 * The icons are the line icons of the icon library (`ICON_LIBRARY_LINES`); their drawings are in
 * `roomLineIcons.ts`, so that a room can be drawn without loading the library.
 */

export type IconRoomKind =
    | 'living'
    | 'kitchen'
    | 'dining'
    | 'pantry'
    | 'bedroom'
    | 'guest'
    | 'nursery'
    | 'bath'
    | 'shower'
    | 'wc'
    | 'laundry'
    | 'dressing'
    | 'office'
    | 'hobby'
    | 'workshop'
    | 'fitness'
    | 'media'
    | 'hall'
    | 'stairs'
    | 'cellar'
    | 'storeroom'
    | 'attic'
    | 'garage'
    | 'shed'
    | 'garden'
    | 'terrace'
    | 'balcony'
    | 'outdoor'
    | 'pool'
    | 'sauna'
    | 'heating'
    | 'energy'
    | 'technik'
    | 'security'
    | 'pets'
    | 'floor'
    | 'house';

export type IconRoomHue = 'teal' | 'pink' | 'green' | 'amber' | 'blue' | 'violet' | 'orange' | 'slate';

/** Ink of each hue on the dark and on the light surface */
export const ICON_ROOM_HUES: Record<IconRoomHue, { dark: string; light: string }> = {
    teal: { dark: '#4FD1C5', light: '#0F8F84' },
    pink: { dark: '#E879B9', light: '#C2418A' },
    green: { dark: '#7BC67E', light: '#2F8A3A' },
    amber: { dark: '#FFC24B', light: '#B7791F' },
    blue: { dark: '#5AB8F0', light: '#1D7FC0' },
    violet: { dark: '#A78BFA', light: '#7C5CD6' },
    orange: { dark: '#FF8A3D', light: '#C9551A' },
    slate: { dark: '#8FA9C7', light: '#4A6787' },
};

/**
 * Kinds in the order they are tried: the more specific words come first, so "Waschküche" is a
 * laundry and not a kitchen, "Gartenhaus" a shed and "Schwimmbad" a pool. Words are compared
 * after lower-casing and spelling out the umlauts; words of up to three letters must stand alone.
 */
const KINDS: { kind: IconRoomKind; icon: string; hue: IconRoomHue; words: string[] }[] = [
    {
        kind: 'laundry',
        icon: 'washing-machine',
        hue: 'blue',
        words: [
            'waschkueche',
            'waschraum',
            'hauswirtschaft',
            'hwr',
            'laundry',
            'utility',
            'buegel',
            'прачечн',
            'wasruimte',
            'lavanderia',
            'buanderie',
            'pralnia',
        ],
    },
    {
        kind: 'pool',
        icon: 'droplets',
        hue: 'blue',
        words: ['schwimmbad', 'pool', 'бассейн', 'zwembad', 'piscina', 'piscine', 'basen'],
    },
    { kind: 'sauna', icon: 'flame', hue: 'orange', words: ['sauna', 'баня', 'сауна'] },
    {
        kind: 'shed',
        icon: 'fence',
        hue: 'green',
        words: [
            'gartenhaus',
            'gartenhuette',
            'schuppen',
            'shed',
            'сарай',
            'беседк',
            'tuinhuis',
            'capanno',
            'cobertizo',
            'abri',
            'altana',
        ],
    },
    {
        kind: 'guest',
        icon: 'bed-single',
        hue: 'green',
        words: [
            'gaestezimmer',
            'gastzimmer',
            'guest room',
            'guest',
            'гостев',
            'logeerkamer',
            'camera degli ospiti',
            'habitacion de invitados',
            'chambre d amis',
            'pokoj goscinny',
        ],
    },
    {
        kind: 'wc',
        icon: 'toilet',
        hue: 'blue',
        words: [
            'wc',
            'gaeste wc',
            'toilette',
            'toilet',
            'туалет',
            'уборн',
            'toalett',
            'bagno di servizio',
            'aseo',
            'toaleta',
        ],
    },
    {
        kind: 'shower',
        icon: 'shower-head',
        hue: 'blue',
        words: ['dusche', 'duschbad', 'shower', 'душ', 'douche', 'doccia', 'ducha', 'prysznic'],
    },
    {
        kind: 'bath',
        icon: 'bath',
        hue: 'blue',
        words: [
            'badezimmer',
            'bad',
            'bathroom',
            'bath',
            'ванн',
            'санузел',
            'badkamer',
            'bagno',
            'bano',
            'salle de bain',
            'lazienk',
        ],
    },
    {
        kind: 'nursery',
        icon: 'toy-brick',
        hue: 'amber',
        words: [
            'kinderzimmer',
            'kinder',
            'kind',
            'nursery',
            'kids',
            'kid',
            'child',
            'children',
            'baby',
            'детск',
            'kinderkamer',
            'cameretta',
            'infantil',
            'enfant',
            'dzieci',
            'pokoj dziecka',
        ],
    },
    {
        kind: 'bedroom',
        icon: 'bed-double',
        hue: 'green',
        words: [
            'schlafzimmer',
            'schlafen',
            'bedroom',
            'bed room',
            'спальн',
            'slaapkamer',
            'camera da letto',
            'dormitorio',
            'chambre',
            'sypialnia',
        ],
    },
    {
        kind: 'dining',
        icon: 'utensils',
        hue: 'pink',
        words: [
            'esszimmer',
            'essbereich',
            'essen',
            'dining',
            'столов',
            'eetkamer',
            'sala da pranzo',
            'comedor',
            'salle a manger',
            'jadalnia',
        ],
    },
    {
        kind: 'pantry',
        icon: 'refrigerator',
        hue: 'pink',
        words: [
            'speisekammer',
            'vorratsraum',
            'vorrat',
            'pantry',
            'larder',
            'voorraadkast',
            'dispensa',
            'despensa',
            'garde manger',
            'spizarnia',
        ],
    },
    {
        kind: 'kitchen',
        icon: 'cooking-pot',
        hue: 'pink',
        words: ['kueche', 'kochen', 'kitchen', 'кухн', 'keuken', 'cucina', 'cocina', 'cuisine', 'kuchnia'],
    },
    {
        kind: 'dressing',
        icon: 'shirt',
        hue: 'slate',
        words: [
            'ankleide',
            'ankleidezimmer',
            'garderobe',
            'dressing',
            'closet',
            'wardrobe',
            'гардероб',
            'kleedkamer',
            'cabina armadio',
            'vestidor',
            'garderoba',
        ],
    },
    {
        kind: 'office',
        icon: 'lamp-desk',
        hue: 'violet',
        words: [
            'buero',
            'arbeitszimmer',
            'homeoffice',
            'home office',
            'office',
            'study',
            'кабинет',
            'офис',
            'kantoor',
            'werkkamer',
            'ufficio',
            'studio',
            'oficina',
            'despacho',
            'bureau',
            'biuro',
            'gabinet',
        ],
    },
    {
        kind: 'workshop',
        icon: 'hammer',
        hue: 'orange',
        words: [
            'werkstatt',
            'werkraum',
            'bastelraum',
            'workshop',
            'мастерск',
            'werkplaats',
            'officina',
            'taller',
            'atelier bricolage',
            'warsztat',
        ],
    },
    { kind: 'hobby', icon: 'palette', hue: 'amber', words: ['hobby', 'hobbyraum', 'atelier', 'хобби', 'hobbykamer'] },
    {
        kind: 'fitness',
        icon: 'dumbbell',
        hue: 'orange',
        words: [
            'fitness',
            'fitnessraum',
            'gym',
            'sportraum',
            'sport',
            'тренаж',
            'спортзал',
            'palestra',
            'gimnasio',
            'silownia',
        ],
    },
    {
        kind: 'media',
        icon: 'popcorn',
        hue: 'teal',
        words: ['heimkino', 'kino', 'cinema', 'home theater', 'кинотеатр', 'thuisbioscoop', 'cine'],
    },
    {
        kind: 'media',
        icon: 'tv',
        hue: 'teal',
        words: ['medien', 'media', 'multimedia', 'fernsehen', 'fernsehzimmer', 'tv', 'медиа', 'тв'],
    },
    {
        kind: 'living',
        icon: 'sofa',
        hue: 'teal',
        words: [
            'wohnzimmer',
            'wohnen',
            'wohnbereich',
            'stube',
            'living',
            'lounge',
            'гостин',
            'зал',
            'woonkamer',
            'soggiorno',
            'salotto',
            'salon',
            'sala de estar',
            'sala',
            'salle de sejour',
            'sejour',
            'pokoj dzienny',
        ],
    },
    {
        kind: 'stairs',
        icon: 'footprints',
        hue: 'slate',
        words: [
            'treppenhaus',
            'treppe',
            'stairs',
            'staircase',
            'stairway',
            'лестниц',
            'trappenhuis',
            'trap',
            'scale',
            'escalera',
            'escalier',
            'schody',
        ],
    },
    {
        kind: 'hall',
        icon: 'door-open',
        hue: 'slate',
        words: [
            'flur',
            'diele',
            'eingang',
            'eingangsbereich',
            'windfang',
            'gang',
            'hall',
            'hallway',
            'corridor',
            'entrance',
            'entry',
            'коридор',
            'прихож',
            'холл',
            'gang',
            'hal',
            'ingresso',
            'corridoio',
            'pasillo',
            'entrada',
            'entree',
            'couloir',
            'korytarz',
            'przedpokoj',
        ],
    },
    {
        kind: 'heating',
        icon: 'heater',
        hue: 'orange',
        words: [
            'heizraum',
            'heizungsraum',
            'heizung',
            'boiler',
            'котельн',
            'отоплен',
            'stookruimte',
            'caldaia',
            'calefaccion',
            'chaufferie',
            'kotlownia',
        ],
    },
    {
        kind: 'energy',
        icon: 'zap',
        hue: 'violet',
        words: [
            'energie',
            'strom',
            'zaehler',
            'photovoltaik',
            'solar',
            'energy',
            'power',
            'электр',
            'энерг',
            'energia',
            'energie',
        ],
    },
    {
        kind: 'technik',
        icon: 'server',
        hue: 'violet',
        words: [
            'technik',
            'technikraum',
            'hausanschluss',
            'serverraum',
            'server',
            'netzwerk',
            'technical',
            'network',
            'rack',
            'техни',
            'сервер',
            'techniek',
            'tecnico',
            'tecnica',
            'technique',
            'serwerownia',
        ],
    },
    {
        kind: 'security',
        icon: 'shield',
        hue: 'violet',
        words: [
            'sicherheit',
            'alarm',
            'alarmanlage',
            'security',
            'безопасн',
            'охран',
            'beveiliging',
            'sicurezza',
            'seguridad',
            'securite',
            'bezpieczenstwo',
        ],
    },
    {
        kind: 'cellar',
        icon: 'warehouse',
        hue: 'slate',
        words: [
            'keller',
            'untergeschoss',
            'souterrain',
            'cellar',
            'basement',
            'подвал',
            'погреб',
            'kelder',
            'cantina',
            'seminterrato',
            'sotano',
            'cave',
            'piwnica',
        ],
    },
    {
        kind: 'storeroom',
        icon: 'package',
        hue: 'slate',
        words: [
            'abstellraum',
            'abstellkammer',
            'lager',
            'lagerraum',
            'storeroom',
            'storage',
            'store room',
            'кладов',
            'berging',
            'ripostiglio',
            'trastero',
            'debarras',
            'schowek',
            'komorka',
        ],
    },
    {
        kind: 'attic',
        icon: 'archive',
        hue: 'slate',
        words: [
            'dachboden',
            'speicher',
            'spitzboden',
            'attic',
            'loft',
            'чердак',
            'мансард',
            'zolder',
            'soffitta',
            'desvan',
            'buhardilla',
            'grenier',
            'strych',
        ],
    },
    {
        kind: 'garage',
        icon: 'car',
        hue: 'slate',
        words: ['garage', 'carport', 'tiefgarage', 'stellplatz', 'гараж', 'garaje', 'garaz'],
    },
    {
        kind: 'pets',
        icon: 'paw-print',
        hue: 'amber',
        words: ['haustier', 'hund', 'katze', 'pets', 'pet', 'dog', 'cat', 'питом', 'huisdier', 'animali', 'mascotas'],
    },
    {
        kind: 'terrace',
        icon: 'sun',
        hue: 'amber',
        words: [
            'terrasse',
            'terrace',
            'patio',
            'deck',
            'veranda',
            'wintergarten',
            'террас',
            'веранд',
            'terras',
            'terrazza',
            'terraza',
            'taras',
        ],
    },
    {
        kind: 'balcony',
        icon: 'flower-2',
        hue: 'green',
        words: ['balkon', 'loggia', 'balcony', 'балкон', 'лоджи', 'balcone', 'balcon'],
    },
    {
        kind: 'garden',
        icon: 'trees',
        hue: 'green',
        words: [
            'garten',
            'vorgarten',
            'rasen',
            'garden',
            'yard',
            'lawn',
            'сад',
            'двор',
            'tuin',
            'giardino',
            'jardin',
            'ogrod',
        ],
    },
    {
        kind: 'outdoor',
        icon: 'land-plot',
        hue: 'green',
        words: [
            'aussen',
            'aussenbereich',
            'draussen',
            'hof',
            'grundstueck',
            'outdoor',
            'outside',
            'exterior',
            'улица',
            'снаружи',
            'buiten',
            'esterno',
            'exterieur',
            'zewnatrz',
        ],
    },
    {
        kind: 'floor',
        icon: 'layers',
        hue: 'slate',
        words: [
            'etage',
            'geschoss',
            'stockwerk',
            'erdgeschoss',
            'obergeschoss',
            'dachgeschoss',
            'eg',
            'og',
            'ug',
            'dg',
            'floor',
            'level',
            'storey',
            'этаж',
            'verdieping',
            'planta',
            'pietro',
        ],
    },
    {
        kind: 'house',
        icon: 'house',
        hue: 'slate',
        words: [
            'haus',
            'wohnung',
            'zuhause',
            'home',
            'house',
            'apartment',
            'flat',
            'дом',
            'квартир',
            'huis',
            'casa',
            'maison',
            'dom',
            'mieszkanie',
        ],
    },
];

/** Lower case, umlauts spelled out, accents dropped, separators turned into single spaces */
function normalize(text: string): string {
    return ` ${text
        .toLowerCase()
        .replace(/ä/g, 'ae')
        .replace(/ö/g, 'oe')
        .replace(/ü/g, 'ue')
        .replace(/ß/g, 'ss')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/ł/g, 'l')
        .replace(/[^\p{L}\p{N}]+/gu, ' ')
        .trim()} `;
}

function matches(text: string, word: string): boolean {
    // Short words ("wc", "eg", "tv") only as words of their own, so "og" does not hide in "blog"
    return word.length <= 3 ? text.includes(` ${word} `) : text.includes(word);
}

export interface IconRoomLook {
    kind: IconRoomKind;
    icon: string;
    hue: IconRoomHue;
}

/**
 * The kind of room, from its name and from the last part of its ID (enum.rooms.living_room):
 * the name decides first, as the user wrote it.
 */
export function getIconRoomLook(name: string | undefined, id?: string | number): IconRoomLook | null {
    const texts = [name ? normalize(name) : '', id !== undefined ? normalize(String(id).split('.').pop() || '') : ''];
    for (const text of texts) {
        if (!text.trim()) {
            continue;
        }
        for (const entry of KINDS) {
            if (entry.words.some(word => matches(text, word))) {
                return { kind: entry.kind, icon: entry.icon, hue: entry.hue };
            }
        }
    }
    return null;
}

/** Colour of a room kind on the dark or the light surface */
export function getIconRoomColor(look: IconRoomLook, mode: 'dark' | 'light'): string {
    return ICON_ROOM_HUES[look.hue][mode];
}

/**
 * Whether an icon is one that the user picked on purpose and should stay. An empty icon and an
 * inline SVG are not: the room icons that the admin offers are inline SVGs in a detailed, dated
 * drawing style, and they give way to the modern symbol. Pictures, files and emojis stay.
 */
export function isOwnRoomIcon(icon: string | null | undefined): boolean {
    if (!icon) {
        return false;
    }
    return !icon.startsWith('data:image/svg+xml');
}
