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

**Important:** `--dev=xml` does NOT hot-reload templates that have been saved through the website builder. Once a page containing a snippet is saved, Odoo copies the template HTML into the database and ignores the file on disk until the next module upgrade.

## Testing snippets during development

To avoid the website builder caching problem, create a **controller route** under `/testing/...` that renders your snippet template directly. Controller-rendered pages are never saved through the website builder, so `--dev=xml` reads the template from disk on every request.

For the political issue tracker, this looks like:

**Controller** (`controllers/political_issue_tracker_snippet.py`):
```python
@http.route("/testing/political-issues", type="http", auth="public", website=True)
def political_issue_tracker_page(self):
    return request.render("political_issue_tracker.political_issue_tracker_page")
```

**Template** (`views/snippets.xml`):
```xml
<template id="political_issue_tracker_page" name="Political Issue Tracker Page">
    <t t-call="website.layout">
        <div id="wrap">
            <t t-call="political_issue_tracker.s_political_issue_tracker_dashboard"/>
        </div>
    </t>
</template>
```

This reuses the same snippet template via `t-call`, so what you see at `/testing/political-issues` is identical to what the website builder snippet produces — but XML and JS changes show up on refresh without a module upgrade.

## Add a module to odoo locally

1. Enable developer mode
   1. Ctrl + K or Cmd + K, then type debug
2. Go to Apps -> Update Apps List
3. It will now be available to use
