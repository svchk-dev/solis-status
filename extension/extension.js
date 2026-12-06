import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import St from 'gi://St';

import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';

import {parseSnapshot, present} from './presentation.js';

export default class SolisStatusExtension extends Extension {
    #button = null;
    #label = null;
    #status = null;
    #rows = [];
    #file = null;
    #cancellable = null;
    #pending = false;
    #timer = 0;
    #snapshot = null;
    #previousSample = null;

    enable() {
        this.#button = new PanelMenu.Button(0.0, 'Solis Status');
        this.#label = new St.Label({y_align: Clutter.ActorAlign.CENTER});
        this.#button.add_child(this.#label);

        this.#status = this.#addRow();
        this.#rows = present(null, null).rows.map(() => this.#addRow());
        this.#button.menu.connect('open-state-changed', (_menu, open) => {
            if (open)
                this.#refresh();
        });

        const runtime = GLib.getenv('XDG_RUNTIME_DIR');
        if (runtime && GLib.path_is_absolute(runtime)) {
            const path = GLib.build_filenamev([runtime, 'solis-status', 'snapshot.json']);
            this.#file = Gio.File.new_for_path(path);
        }
        this.#cancellable = new Gio.Cancellable();
        this.#render();
        Main.panel.addToStatusArea(this.uuid, this.#button);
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
        this.#button?.destroy();
        this.#button = null;
        this.#label = null;
        this.#status = null;
        this.#rows = [];
        this.#file = null;
        this.#snapshot = null;
        this.#previousSample = null;
    }

    #addRow() {
        const item = new PopupMenu.PopupMenuItem('', {activate: false, reactive: false, can_focus: false});
        this.#button.menu.addMenuItem(item);
        return item;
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
        this.#button.accessible_name = view.panel;
        this.#status.label.text = view.status;
        this.#status.visible = Boolean(view.status);
        view.rows.forEach(([name, value], index) => {
            this.#rows[index].label.text = `${name}   ${value}`;
        });
    }
}
