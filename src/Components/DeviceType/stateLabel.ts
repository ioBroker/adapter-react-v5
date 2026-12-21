import { Types } from '@iobroker/type-detector';
import { I18n } from '../../i18n';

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
    'CHART',
    'KEY',
    'VOLUME_ACTUAL',
    'VOLUME_UP',
    'VOLUME_DOWN',
    'PLAY',
    'NEXT',
    'PREV',
    'INPUT',
    'APP',
    'ART_MODE',
    'SHUFFLE',
    'REPEAT',
    'ARTIST',
    'ALBUM',
    'TITLE',
    'COVER',
    'DURATION',
    'ELAPSED',
    'SEEK',
    'TRACK',
    'EPISODE',
    'SEASON',
    'PLAYER_NAME',
    'PLAYER_TYPE',
    'IGNORE',
    'ICON',
    'TEMP',
    'TEMP_MIN',
    'TEMP_MAX',
    'HUMIDITY_MAX',
    'PRECIPITATION',
    'PRECIPITATION_CHANCE',
    'PRECIPITATION_TYPE',
    'DATE',
    'DOW',
    'TIME_SUNRISE',
    'TIME_SUNSET',
    'WIND_CHILL',
    'FEELS_LIKE',
    'REAL_FEEL_TEMPERATURE',
    'WIND_SPEED',
    'WIND_GUST',
    'WIND_DIRECTION',
    'WIND_DIRECTION_STR',
    'WIND_ICON',
    'HISTORY_CHART',
    'FORECAST_CHART',
    'LOCATION',
    'PRESSURE_TENDENCY',
    'UV',
    'WEATHER',
    'RED',
    'GREEN',
    'BLUE',
    'WHITE',
    'RGB',
    'RGBW',
    'CIE',
    'EFFECT',
    'TRANSITION_TIME',
    'ON_TIME',
    'INFO',
    'START',
    'END',
    'DESC',
    'SET_HEATING',
    'SET_COOLING',
    'WORKING_MODE',
    'SPEED',
    'SPEED_LEVEL',
    'SWING',
    'AIRFLOW_DIRECTION',
    'FILTER_CONDITION',
    'FILTER_CONDITION_CARBON',
    'FILTER_CHANGE',
    'VALVE',
    'WINDOW',
    'MAP_BASE64',
    'MAP_URL',
    'WORK_MODE',
    'RUN_MODE',
    'WATER',
    'WASTE',
    'WATER_ALARM',
    'WASTE_ALARM',
    'FILTER',
    'BRUSH',
    'SIDE_BRUSH',
    'SENSORS',
    'HOME',
    'PROGRESS',
    'PHASE',
    'TILT_OPEN',
    'TILT_CLOSE',
    'TILT_STOP',
    'DIRECTION_ENUM',
    'OPENED',
    'CLOSED',
    'URL',
    'AUTOFOCUS',
    'AUTOWHITEBALANCE',
    'NIGHTMODE',
    'PTZ',
    'DOOR_STATE',
    'SEVERITY',
    'MUTED',
    'TEST',
    'GPS',
    'LONGITUDE',
    'LATITUDE',
    'ELEVATION',
    'RADIUS',
    'ACCURACY',
    'FLOW',
    'AQI',
    'CO',
    'CO2',
    'TVOC',
    'PM1',
    'PM25',
    'PM10',
    'NO2',
    'O3',
    'CH2O',
    'RN',
    'SO2',
];

/** Names that mean something else for some types: the translation `ra_state_<value>` is taken there */
const LABELS_OF_TYPE: Partial<Record<Types, Record<string, string>>> = {
    [Types.thermostat]: { SET: 'SET' },
    [Types.airCondition]: { SET: 'SET' },
    [Types.button]: { SET: 'PUSH' },
    [Types.light]: { SET: 'ON' },
    [Types.socket]: { SET: 'ON' },
    [Types.motion]: { SECOND: 'BRIGHTNESS' },
    [Types.temperature]: { SECOND: 'HUMIDITY' },
    [Types.warning]: { LEVEL: 'WARNING_LEVEL' },
    [Types.pump]: { LEVEL: 'PUMP_LEVEL' },
    [Types.weatherForecast]: { STATE: 'WEATHER' },
};

function translate(name: string, type?: Types): string | null {
    const ofType = type && LABELS_OF_TYPE[type]?.[name];
    if (ofType) {
        return I18n.t(`ra_state_${ofType}`);
    }
    if (name === 'SET' && type) {
        return I18n.t('ra_state_CONTROL');
    }
    return STATE_LABELS.includes(name) ? I18n.t(`ra_state_${name}`) : null;
}

/**
 * The name of a state in words, like "Setpoint" for `SET`
 *
 * @param name the name type-detector gives the state
 * @param type the type of the device the state belongs to
 * @returns the translated name, or the name itself if there is no translation
 */
export function stateLabel(name: string, type?: Types): string {
    const label = translate(name, type);
    if (label) {
        return label;
    }
    // `CO2_LEVEL`: how a measured value is rated
    const rated = name.endsWith('_LEVEL') && translate(name.slice(0, -'_LEVEL'.length), type);
    if (rated) {
        return I18n.t('ra_state_%s level', rated);
    }
    // `TEMP_MIN2`: the forecast for a day. Names like `PM10` were found above
    const [, base, index] = name.match(/^(.*\D)(\d+)$/) || [];
    const forecast = base && translate(base, type);
    return forecast ? `${forecast} ${index}` : name;
}
