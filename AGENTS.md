This repository is for developing standard Odoo 18 Python modules. We self-host on Hetzner using the official `odoo:18` Docker image.

## Frontend JS: prefer Owl

Build frontend components as **Owl components**, not legacy `publicWidget` widgets. Use `publicWidget` only as a thin mount bridge to detect DOM elements and mount Owl components into them.

Owl documentation: https://github.com/odoo/owl/blob/master/doc/readme.md

Key references:
- [Components](https://github.com/odoo/owl/blob/master/doc/reference/component.md) - `Component`, `setup`, lifecycle hooks
- [Templates (QWeb)](https://github.com/odoo/owl/blob/master/doc/reference/templates.md) - `xml` inline templates, `t-if`, `t-foreach`, `t-on-*`, `t-esc`, `t-out`
- [Reactivity](https://github.com/odoo/owl/blob/master/doc/reference/reactivity.md) - `useState`, reactive objects
- [App / mount](https://github.com/odoo/owl/blob/master/doc/reference/app.md) - `mount()` helper
- [Hooks](https://github.com/odoo/owl/blob/master/doc/reference/hooks.md) - `useRef`, `useEffect`, `useExternalListener`

Pattern for mounting Owl on public website pages:

```js
import { Component, xml, useState, onWillStart, markup } from "@odoo/owl";
import publicWidget from "@web/legacy/js/public/public_widget";
import { rpc } from "@web/core/network/rpc";

class MyComponent extends Component {
    static template = xml`<div>...</div>`;
    setup() {
        this.state = useState({ ... });
        onWillStart(async () => { /* load data */ });
    }
}

publicWidget.registry.MyWidget = publicWidget.Widget.extend({
    selector: ".my-selector",
    async start() {
        await this._super(...arguments);
        const { mount: owlMount } = owl;
        this.owlApp = await owlMount(MyComponent, this.el, {
            props: { ... },
        });
    },
    destroy() {
        if (this.owlApp) this.owlApp.destroy();
        this._super(...arguments);
    },
});
```

Use `markup()` to mark HTML strings as safe for `t-out` rendering.

## Develop modules

Develop for odoo version 18.

Put modules in separate folders in modules/

docs/ has help for building modules.

## Update the running local instance

After changing a module, apply it to the live local Odoo instance instead of only editing files on disk.

Preferred workflow for the Docker Compose setup in this repo:

- Confirm the compose stack is running before upgrading:
  `docker compose ps`
- Confirm the actual database name instead of guessing:
  `docker compose exec db psql -U odoo -lqt`
- Use the module folder name in `modules/` as `<module_name>`.
- In this repo, `local-instance-config/odoo.conf` does not define `db_host`, `db_port`, `db_user`, or `db_password`.
  That means `odoo -c /etc/odoo/odoo.conf ...` by itself will try a local PostgreSQL socket inside the `web` container and can fail with `connection to server on socket "/var/run/postgresql/.s.PGSQL.5432" failed`.
- For this Docker Compose setup, pass the database connection details explicitly when upgrading:
  `docker compose exec web odoo -c /etc/odoo/odoo.conf --db_host db --db_port 5432 --db_user odoo --db_password odoo -d <database_name> -u <module_name> --stop-after-init`
- Restart the web service after the upgrade so the running server picks up Python/code changes:
  `docker compose restart web`
- Wait for the upgrade command to finish successfully before restarting the web service.
- If the upgrade fails, read the exact container output and fix the underlying problem before restarting.

For the current local compose file in this repo:

- PostgreSQL service name is `db`
- PostgreSQL port is `5432`
- PostgreSQL user is `odoo`
- PostgreSQL password is `odoo`
- The database list may include both `postgres` and `odoo`; use the real Odoo database, not whichever name looks familiar

Recommended command sequence for this repo:

1. `docker compose ps`
2. `docker compose exec db psql -U odoo -lqt`
3. `docker compose exec web odoo -c /etc/odoo/odoo.conf --db_host db --db_port 5432 --db_user odoo --db_password odoo -d <database_name> -u <module_name> --stop-after-init`
4. `docker compose restart web`

If the change only adds a brand new module that is not installed yet, refresh the apps list first, then install it from the UI.

Do not stop after editing files if the user asked for a working change. In this repo, updating the live Odoo instance is part of completing the task.

## Hot-reload behavior

The compose stack runs with `--dev=all`:

| Change type | Hot-reloads? | Action needed |
|---|---|---|
| Python `.py` code | Yes | Auto-restarts |
| JS / SCSS assets | Yes | Regenerated on request |
| XML views/data | No | Module upgrade + restart |
| New model fields / manifest | No | Module upgrade + restart |

For snippet/page development, keep XML templates minimal (just a mount point) and build the UI in Owl JS — this way layout changes hot-reload without needing `-u`.

**Important:** `--dev=xml` does NOT hot-reload templates that have been saved through the website builder. Once a page containing a snippet is saved, Odoo copies the template HTML into the database and ignores the file on disk until the next module upgrade.

## Testing snippets during development

To work around the website builder caching problem, every snippet should have a **controller route** under `/testing/...` that renders the snippet template directly via `t-call`. Controller-rendered pages are never saved through the website builder, so `--dev=xml` reads the template from disk on every request.

- Define a controller route like `/testing/<module-name>` that calls `request.render()` with a page template
- The page template should use `t-call="website.layout"` and `t-call` the snippet template inside it
- This gives you a live-reloading preview identical to the snippet, without the builder's database caching

Use this route for all iterative development. The snippet itself still works normally when dragged into pages via the website builder.

#### JS translation support

If a component renders user-facing text from JS, use the standard translation helper:

- Add `import { _t } from "@web/core/l10n/translation";`
- Wrap user-facing JS strings in `_t(...)`
- For formatted runtime strings, use `_t("%s / %s", value1, value2)` instead of raw template literals when the full output should be translatable

Do not leave user-facing runtime strings as plain JS literals if they are injected into the DOM by JavaScript.

For labels, headings, tab names, button text, and other static UI copy in website snippets, prefer server-rendered text in the XML/QWeb template instead of creating those strings only in JavaScript.

This is required for reliable live translation in the Website Builder editor:

- Put static visible copy directly in the snippet template whenever possible
- Use JS only to update dynamic values or switch visibility/state
- If JS must reference a static label, read it from server-rendered DOM instead of making the JS-created node the only source of that text

Use `_t(...)` in JS for dynamic/runtime strings, but do not rely on JS-only rendered labels for text that editors are expected to translate directly in the live website editor.

#### Website Builder DOM refreshes

Odoo Website Builder can partially rerender snippet DOM while editing text. During those refreshes, server-rendered nodes that normally exist in the snippet shell may be temporarily missing when snippet JS runs again.

For website snippet JS:

- Treat `querySelector(...)` results for server-rendered nodes as optional unless the code just created them
- Add null guards before reading or writing properties like `textContent`, `classList`, `remove()`, or `setAttribute(...)`
- Do not assume loading/status placeholders, headings, counters, or helper nodes will always be present during live editor updates

This avoids editor-only crashes such as `can't access property "textContent", status is null` when a content edit causes a partial rerender.
