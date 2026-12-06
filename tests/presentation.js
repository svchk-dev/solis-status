import {parseSnapshot, present} from '../extension/presentation.js';

function assert(condition, message) {
    if (!condition)
        throw new Error(message);
}

const now = Date.UTC(2026, 0, 2, 0, 0, 0);
const sample = {
    sampledAtMs: now,
    readings: {
        batteryPercent: 81, batteryWatts: 362, batteryDirection: 'discharging',
        solarWatts: 0, solarTodayKwh: 14.2, gridMeterWatts: -400,
        gridPortVolts: 230.1, gridSideLoadWatts: 43, backupLoadWatts: 340,
    },
};

const snapshot = parseSnapshot(JSON.stringify({schemaVersion: 1, status: 'current', lastSuccess: sample}));
const show = present(snapshot, null, now);
const rows = Object.fromEntries(show.rows);
assert(show.panel === '81%', 'The panel displays the inverter battery percentage');
assert(show.accessibleName === 'Solis inverter battery: 81%', 'The accessible name identifies the battery and its charge');
assert(Object.keys(rows).join(', ') === 'Battery charge, Battery power, Last reading',
    'The card shows exactly the three requested rows in order');
assert(rows['Battery charge'] === '81%', 'The card displays the inverter battery percentage');
assert(rows['Battery power'].startsWith('Discharging '), 'Shows battery flow direction');
assert(rows['Last reading'] !== '—', 'Shows a reading time');

function presentCharge(batteryPercent) {
    const lastSuccess = {...sample, readings: {...sample.readings, batteryPercent}};
    return present(parseSnapshot(JSON.stringify({...snapshot, lastSuccess})), null, now);
}

const full = presentCharge(100);
assert(full.panel === '100%' && full.accessibleName === 'Solis inverter battery: 100%',
    'Shows the full charge in the panel and its accessible name');
const missing = presentCharge(null);
assert(missing.panel === '—' && missing.accessibleName === 'Solis inverter battery: charge unavailable',
    'Shows a dash and announces that the charge is unavailable');
const missingRows = Object.fromEntries(missing.rows);
assert(missingRows['Battery power'] === rows['Battery power'] && missingRows['Last reading'] === rows['Last reading'],
    'Keeps the battery power and reading time when charge is unavailable');

const stale = present(snapshot, null, now + 120_000);
assert(stale.panel === '81% · stale' && stale.accessibleName === 'Solis inverter battery: 81%, stale reading',
    'Retains the last charge and marks it stale in the panel and accessible name');
assert(Object.fromEntries(stale.rows)['Last reading'] === `${rows['Last reading']} · stale`,
    'Marks the original timestamp as stale');
assert(present({...snapshot, status: 'stale'}, null, now).panel.endsWith('stale'), 'A failed poll is marked stale immediately');
assert(present(null, sample, now).panel.endsWith('stale'), 'A missing feed retains the last visible sample');
const unavailable = present(null, null, now);
assert(unavailable.panel === '—' && unavailable.rows.length === 3 && unavailable.rows.every(([, value]) => value === '—'),
    'Startup with missing data shows three unavailable values');
assert(present(snapshot, sample, now).panel === '81%', 'A recovered snapshot clears the stale state');
let rejected = false;
try {
    parseSnapshot('{"schemaVersion":1,"status":"current","lastSuccess":null}');
} catch {
    rejected = true;
}
assert(rejected, 'Rejects malformed snapshots');
print('GNOME presentation checks passed');
