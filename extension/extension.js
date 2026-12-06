import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import St from 'gi://St';

import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

import {parseSnapshot, present} from './presentation.js';

export default class SolisStatusExtension extends Extension {
    #dateMenu = null;
    #clockGroup = null;
    #notificationsColumn = null;
    #originalAccessibleName = null;
    #label = null;
    #rows = [];
    #file = null;
    #cancellable = null;
    #pending = false;
    #timer = 0;
    #snapshot = null;
    #previousSample = null;

    enable() {
        const dateMenu = Main.panel.statusArea.dateMenu;
        const clock = dateMenu?._clockDisplay;
        const clockBox = dateMenu?.get_first_child();
        const clockContent = clock && clockBox?.get_children().find(child => child === clock || child.contains(clock));
        const messages = dateMenu?._messageList;
        const calendarArea = messages?.get_parent();
        if (!clock || !clockContent || !calendarArea)
            throw new Error('Solis Status could not find the GNOME date menu layout');

        this.#dateMenu = dateMenu;
        this.#originalAccessibleName = dateMenu.accessible_name;

        const reading = new St.BoxLayout({
            style_class: 'solis-charge',
            y_align: Clutter.ActorAlign.CENTER,
        });
        reading.add_child(new St.Icon({
            gicon: new Gio.FileIcon({file: this.dir.get_child('solis-panel-symbolic.svg')}),
            style_class: 'system-status-icon',
            y_align: Clutter.ActorAlign.CENTER,
        }));
        this.#label = new St.Label({y_align: Clutter.ActorAlign.CENTER});
        reading.add_child(this.#label);

        this.#clockGroup = new St.BoxLayout({style_class: 'clock solis-clock'});
        clockBox.replace_child(clockContent, this.#clockGroup);
        this.#clockGroup.add_child(reading);
        this.#clockGroup.add_child(clockContent);
        clock.connectObject('notify::text', () => this.#updateAccessibleName(), this.#clockGroup);

        this.#notificationsColumn = new St.BoxLayout({
            style_class: 'message-list solis-notifications-column',
            orientation: Clutter.Orientation.VERTICAL,
            x_expand: true,
        });
        calendarArea.replace_child(messages, this.#notificationsColumn);
        this.#notificationsColumn.add_child(this.#createTelemetryCard());
        this.#notificationsColumn.add_child(messages);
        dateMenu.menu.connectObject('open-state-changed', (_menu, open) => {
            if (open)
                this.#refresh();
        }, this.#clockGroup);

        const runtime = GLib.getenv('XDG_RUNTIME_DIR');
        if (runtime && GLib.path_is_absolute(runtime)) {
            const path = GLib.build_filenamev([runtime, 'solis-status', 'snapshot.json']);
            this.#file = Gio.File.new_for_path(path);
        }
        this.#cancellable = new Gio.Cancellable();
        this.#refresh();
        this.#timer = GLib.timeout_add_seconds(GLib.PRIORITY_DEFAULT, 5, () => {
            this.#refresh();
            return GLib.SOURCE_CONTINUE;
        });
    }

    disable() {
        if (this.#timer)
            GLib.Source.remove(this.#timer);
        this.#timer = 0;
        this.#cancellable?.cancel();
        this.#cancellable = null;
        this.#pending = false;
        if (this.#dateMenu) {
            // Weather O'Clock can swap the clock actor inside the group while Solis is enabled.
            const clockContent = this.#clockGroup?.get_children()[1];
            this.#unwrap(this.#clockGroup, clockContent);
            this.#unwrap(this.#notificationsColumn, this.#dateMenu._messageList);
            this.#dateMenu.accessible_name = this.#originalAccessibleName;
        }
        this.#dateMenu = null;
        this.#clockGroup = null;
        this.#notificationsColumn = null;
        this.#originalAccessibleName = null;
        this.#label = null;
        this.#rows = [];
        this.#file = null;
        this.#snapshot = null;
        this.#previousSample = null;
    }

    #unwrap(wrapper, child) {
        const parent = wrapper?.get_parent();
        if (parent && child?.get_parent() === wrapper) {
            wrapper.remove_child(child);
            parent.replace_child(wrapper, child);
        }
        wrapper?.destroy();
    }

    #createTelemetryCard() {
        const card = new St.BoxLayout({
            style_class: 'events-button solis-telemetry-card',
            orientation: Clutter.Orientation.VERTICAL,
        });
        card.add_child(new St.Label({text: 'Solis Status', style_class: 'solis-telemetry-title'}));
        this.#rows = present(null, null).rows.map(([name]) => {
            const row = new St.BoxLayout({style_class: 'solis-telemetry-row'});
            const value = new St.Label();
            row.add_child(new St.Label({text: name, x_expand: true}));
            row.add_child(value);
            card.add_child(row);
            return value;
        });
        return card;
    }

    #refresh() {
        this.#render();
        if (!this.#file || this.#pending || !this.#cancellable)
            return;

        const cancellable = this.#cancellable;
        this.#pending = true;
        this.#file.load_contents_async(cancellable, (file, result) => {
            // Ignore completions from a previous enable cycle.
            if (this.#cancellable !== cancellable)
                return;

            this.#pending = false;
            try {
                const [ok, contents] = file.load_contents_finish(result);
                this.#snapshot = ok ? parseSnapshot(new TextDecoder().decode(contents)) : null;
                if (this.#snapshot?.lastSuccess)
                    this.#previousSample = this.#snapshot.lastSuccess;
            } catch {
                this.#snapshot = null;
            }
            this.#render();
        });
    }

    #render() {
        const view = present(this.#snapshot, this.#previousSample);
        this.#label.text = view.panel;
        this.#label.accessible_name = view.accessibleName;
        this.#updateAccessibleName();
        view.rows.forEach(([, value], index) => {
            this.#rows[index].text = value;
        });
    }

    #updateAccessibleName() {
        const clockName = this.#originalAccessibleName || this.#dateMenu._clockDisplay.text;
        this.#dateMenu.accessible_name = `${clockName}, ${this.#label.accessible_name}`;
    }
}
