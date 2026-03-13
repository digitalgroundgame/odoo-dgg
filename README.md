This repository is for developing standard Odoo modules. Modules can be apps, themes or blocks / snippets.

## Starting a local environment

Use `docker compose up` to start your local testing odoo instance. The stack runs with `--dev=all` for hot-reloading of Python and JS/SCSS changes.

## Developing modules

Code for modules goes in a separate folder for each module inside modules/

We use **standard Python modules** (not importable/data-only modules) since we self-host. This gives us full Python models, method overrides, and real controllers.

### Frontend JS: prefer Owl

For frontend JavaScript, prefer **Owl components** over the legacy `publicWidget` pattern. Use `publicWidget` only as a thin bridge to mount Owl components onto the page.

Owl docs: https://github.com/odoo/owl/blob/master/doc/readme.md

Key references:
- [Components](https://github.com/odoo/owl/blob/master/doc/reference/component.md)
- [Templates (QWeb)](https://github.com/odoo/owl/blob/master/doc/reference/templates.md)
- [Reactivity / useState](https://github.com/odoo/owl/blob/master/doc/reference/reactivity.md)
- [App / mount](https://github.com/odoo/owl/blob/master/doc/reference/app.md)
- [Hooks](https://github.com/odoo/owl/blob/master/doc/reference/hooks.md)

### Snippets

https://www.odoo.com/documentation/18.0/developer/howtos/website_themes/building_blocks.html

### Odoo docs

- Odoo 18 developer docs: https://www.odoo.com/documentation/18.0/developer.html
- Website themes / building blocks: https://www.odoo.com/documentation/18.0/developer/howtos/website_themes/building_blocks.html

Repo-specific agent guide: docs/module-building-guide.md

## Hot-reload behavior

| Change type | What happens |
|---|---|
| Python `.py` | Auto-restarts with `--dev=all` |
| JS / SCSS | Regenerated on request with `--dev=all` |
| XML views/data | Needs module upgrade (`-u`) + restart |

For XML changes, run the upgrade command (see AGENTS.md for details).

## Add a module to odoo locally

1. Enable developer mode
   1. Ctrl + K or Cmd + K, then type debug
2. Go to Apps -> Update Apps List
3. It will now be available to use
