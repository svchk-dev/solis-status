const STALE_AFTER_MS = 120_000;
const unavailable = '—';
const numbers = new Intl.NumberFormat(undefined, {maximumFractionDigits: 1});
const times = new Intl.DateTimeFormat(undefined, {dateStyle: 'medium', timeStyle: 'medium'});

const numericFields = [
    'batteryWatts', 'solarWatts', 'solarTodayKwh', 'gridMeterWatts',
    'gridPortVolts', 'gridSideLoadWatts', 'backupLoadWatts',
];

export function parseSnapshot(text) {
    const snapshot = JSON.parse(text);
    if (snapshot?.schemaVersion !== 1 || !['current', 'stale', 'unavailable'].includes(snapshot.status))
        throw new Error('Unsupported telemetry snapshot');

    const sample = snapshot.lastSuccess;
    if (snapshot.status === 'unavailable' && sample === null)
        return snapshot;

    if (snapshot.status === 'unavailable' || !Number.isSafeInteger(sample?.sampledAtMs) ||
        sample.sampledAtMs < 0 || sample.sampledAtMs > 8.64e15 || !sample.readings)
        throw new Error('Invalid telemetry sample');

    const readings = sample.readings;
    if (!numericFields.every(field => Number.isFinite(readings[field])) ||
        ![null, 'charging', 'discharging', 'idle'].includes(readings.batteryDirection) ||
        (readings.batteryPercent !== null && (!Number.isInteger(readings.batteryPercent) ||
            readings.batteryPercent < 1 || readings.batteryPercent > 100)))
        throw new Error('Invalid telemetry measurements');

    return snapshot;
}

function withUnit(value, unit) {
    return value == null ? unavailable : `${numbers.format(value)} ${unit}`;
}

function batteryPower(readings) {
    if (!readings || readings.batteryDirection === null)
        return unavailable;

    if (readings.batteryDirection === 'idle')
        return 'Idle';

    const direction = readings.batteryDirection === 'charging' ? 'Charging' : 'Discharging';
    return `${direction} ${withUnit(readings.batteryWatts, 'W')}`;
}

function gridPower(watts) {
    if (watts == null)
        return unavailable;

    if (watts === 0)
        return withUnit(0, 'W');

    return `${watts > 0 ? 'Exporting' : 'Importing'} ${withUnit(Math.abs(watts), 'W')}`;
}

export function present(snapshot, previousSample, now = Date.now()) {
    const sample = snapshot ? snapshot.lastSuccess : previousSample;
    const readings = sample?.readings;
    const age = sample ? now - sample.sampledAtMs : 0;
    const stale = Boolean(sample && (!snapshot || snapshot.status === 'stale' || age < 0 || age >= STALE_AFTER_MS));
    const charge = readings?.batteryPercent == null ? unavailable : `${readings.batteryPercent}%`;

    return {
        panel: `Solis ${charge}${stale ? ' · stale' : ''}`,
        status: stale ? 'Readings are out of date' : sample ? '' : 'Waiting for inverter data',
        rows: [
            ['Battery charge', charge],
            ['Battery power', batteryPower(readings)],
            ['Solar power', withUnit(readings?.solarWatts, 'W')],
            ['Solar today', withUnit(readings?.solarTodayKwh, 'kWh')],
            ['Grid power', gridPower(readings?.gridMeterWatts)],
            ['Grid voltage', withUnit(readings?.gridPortVolts, 'V')],
            ['Grid-side load', withUnit(readings?.gridSideLoadWatts, 'W')],
            ['Backup load', withUnit(readings?.backupLoadWatts, 'W')],
            ['Last reading', sample ? times.format(new Date(sample.sampledAtMs)) : unavailable],
        ],
    };
}
