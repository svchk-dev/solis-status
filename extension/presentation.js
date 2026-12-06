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

export function present(snapshot, previousSample, now = Date.now()) {
    const sample = snapshot ? snapshot.lastSuccess : previousSample;
    const readings = sample?.readings;
    const age = sample ? now - sample.sampledAtMs : 0;
    const stale = Boolean(sample && (!snapshot || snapshot.status === 'stale' || age < 0 || age >= STALE_AFTER_MS));
    const staleSuffix = stale ? ' · stale' : '';
    const charge = readings?.batteryPercent == null ? unavailable : `${readings.batteryPercent}%`;
    const accessibleCharge = charge === unavailable ? 'charge unavailable' : charge;
    const lastReading = sample ? `${times.format(new Date(sample.sampledAtMs))}${staleSuffix}` : unavailable;

    return {
        panel: `${charge}${staleSuffix}`,
        accessibleName: `Solis inverter battery: ${accessibleCharge}${stale ? ', stale reading' : ''}`,
        rows: [
            ['Battery charge', charge],
            ['Battery power', batteryPower(readings)],
            ['Last reading', lastReading],
        ],
    };
}
