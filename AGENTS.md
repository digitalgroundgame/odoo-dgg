This repository is for developing odoo importable modules. Modules can be apps, themes or blocks / snippets.

## Develop modules

Develop for odoo version 18

put modules in separate folders in modules/

docs/ has help for building modules.

## Website Builder embeds

The `embeds/` folder contains standalone HTML fragments for pasting into Odoo Website Builder Embed Code blocks. These files are not Odoo modules and do not need the Docker module upgrade workflow after edits.

To preview locally, serve the `embeds/` folder and open the previewer:

```sh
cd embeds
python3 -m http.server 8097
```

Then open `http://localhost:8097/previewer.html`.

Embed implementation notes:

- Keep CSS scoped under an embed-specific root class so Odoo Website Builder styles do not override the embed layout.
- Keep embeds self-contained unless there is a clear reason to depend on repo or Odoo module assets.
- Use the local previewer to check responsive layout before pasting an embed into Odoo.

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

#### JS translation support

If a snippet uses JavaScript and renders user-facing text from JS, that text must be made available for Odoo translation extraction.

For Odoo 18 snippet JS, use the standard JS translation helper:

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
