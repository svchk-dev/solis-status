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
assert(show.panel === 'Solis 81%', 'The panel displays the inverter battery percentage');
assert(rows['Battery power'].startsWith('Discharging '), 'Shows battery flow direction');
assert(rows['Grid power'].startsWith('Importing '), 'Shows grid flow direction');
assert(rows['Solar power'] === '0 W', 'Preserves a valid zero');
assert(rows['Last reading'] !== '—', 'Shows a reading time');
assert(present(snapshot, null, now + 120_000).panel.endsWith('stale'), 'An old reading is marked stale');
assert(present({...snapshot, status: 'stale'}, null, now).panel.endsWith('stale'), 'A failed poll is marked stale immediately');
assert(present(null, sample, now).panel.endsWith('stale'), 'A missing feed retains the last visible sample');
assert(present(null, null, now).panel === 'Solis —', 'Startup with missing data shows unavailable');
assert(present(snapshot, sample, now).panel === 'Solis 81%', 'A recovered snapshot clears the stale state');
let rejected = false;
try {
    parseSnapshot('{"schemaVersion":1,"status":"current","lastSuccess":null}');
} catch {
    rejected = true;
}
assert(rejected, 'Rejects malformed snapshots');
print('GNOME presentation checks passed');
