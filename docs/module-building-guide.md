# Odoo Module Building Guide

Use this guide first, if something is unclear check online docs.

This guide covers the repo-specific patterns for building importable Odoo 18 modules in this repository, especially:

- apps with XML-defined custom models
- website blocks and snippets

## Repo conventions

- Keep module names stable and use the same module name in manifests, XML ids, and asset paths.
- Version manifests in Odoo style such as `18.0.1.0.0`.

## Shared module checklist

Every module should have:

```text
my_module/
├── __init__.py
├── __manifest__.py
└── ...
```

In `__manifest__.py`:

- declare the correct dependencies
- load XML files in dependency-safe order
- make sure every asset path exactly matches the module folder name
- use `data` for XML records and view registration

Before handoff:

1. parse XML with `xmllint --noout` or another XML parser
2. parse the manifest with `python3 -m py_compile __manifest__.py`
3. verify that referenced XML ids, asset paths, and file ordering are consistent
4. rebuild the zip if the user wants an importable archive

## App modules

Use XML-defined custom models and fields for importable apps in this repo.

Recommended structure:

```text
modules/apps/my_app/
├── __init__.py
├── __manifest__.py
├── models/
│   └── my_app_models.xml
├── security/
│   └── ir.model.access.csv
├── actions/
│   └── my_app_actions.xml
├── views/
│   ├── my_app_views.xml
│   └── menus.xml
└── data/
    └── my_app_starter_data.xml
```

### App manifest ordering

Load files in this order:

1. model definitions
2. security access csv
3. actions
4. starter data if needed
5. views
6. menus

That ordering matters because later XML often references earlier records.

### App model patterns

Minimal custom model:

```xml
<record id="model_example" model="ir.model">
    <field name="name">Example</field>
    <field name="model">x_example</field>
</record>

<record id="field_example_name" model="ir.model.fields">
    <field name="model_id" ref="my_app.model_example"/>
    <field name="name">x_name</field>
    <field name="field_description">Name</field>
    <field name="ttype">char</field>
    <field name="required">True</field>
</record>
```

Relationship fields:

```xml
<record id="field_line_parent_id" model="ir.model.fields">
    <field name="model_id" ref="my_app.model_line"/>
    <field name="name">x_parent_id</field>
    <field name="field_description">Parent</field>
    <field name="ttype">many2one</field>
    <field name="relation">x_parent</field>
    <field name="required">True</field>
    <field name="on_delete">cascade</field>
</record>

<record id="field_parent_line_ids" model="ir.model.fields">
    <field name="model_id" ref="my_app.model_parent"/>
    <field name="name">x_line_ids</field>
    <field name="field_description">Lines</field>
    <field name="ttype">one2many</field>
    <field name="relation">x_line</field>
    <field name="relation_field">x_parent_id</field>
</record>
```

Selection fields:

```xml
<record id="field_example_status" model="ir.model.fields">
    <field name="model_id" ref="my_app.model_example"/>
    <field name="name">x_status</field>
    <field name="field_description">Status</field>
    <field name="ttype">selection</field>
</record>

<record id="field_example_status_draft" model="ir.model.fields.selection">
    <field name="field_id" ref="my_app.field_example_status"/>
    <field name="name">Draft</field>
    <field name="value">draft</field>
    <field name="sequence">10</field>
</record>
```

### Computed fields

Computed fields work, but declare them only after every field in the dependency chain already exists.

Pattern:

```xml
<record id="field_example_count" model="ir.model.fields">
    <field name="model_id" ref="my_app.model_example"/>
    <field name="name">x_count</field>
    <field name="field_description">Count</field>
    <field name="ttype">integer</field>
    <field name="depends">x_line_ids,x_line_ids.x_status</field>
    <field name="readonly">True</field>
    <field name="compute"><![CDATA[
for record in self:
    count = 0
    for line in record.x_line_ids:
        if line.x_status == 'done':
            count += 1
    record['x_count'] = count
    ]]></field>
</record>
```

Practical ordering:

1. base models
2. scalar fields
3. target `many2one` fields
4. inverse `one2many` fields
5. computed fields

### App importer pitfalls

#### 1. Do not put `rec_name` on `ir.model`

This breaks import for Odoo 18 custom models.

#### 2. Use `on_delete`, not `ondelete`, on `ir.model.fields`

For XML-defined custom `many2one` fields, the correct record field name is:

```xml
<field name="on_delete">cascade</field>
```

#### 3. Required `many2one` fields need a non-nulling delete policy

If a `many2one` field is required, set:

- `restrict`, or
- `cascade`

Otherwise Odoo may reject it for implicitly behaving like `set null`.

#### 4. Define relation targets before inverse fields

Create the target model and its `many2one` field before creating the related `one2many`.

#### 5. Define dependency fields before computed fields

If a field depends on `x_position_ids.x_stance`, both `x_position_ids` and `x_stance` must already exist in earlier records.

### App views and data

Standard app pattern:

1. list view
2. form view
3. `ir.actions.act_window`
4. `ir.actions.act_window.view` bindings
5. root menu and child menus

For one2many sections that include HTML or longer text fields, prefer:

```xml
<field name="x_line_ids" mode="list,form">
```

instead of inline-only editing such as `editable="bottom"`, so users can open a proper nested form editor.

When starter data is requested:

- keep it in a separate `data/` XML file
- use stable XML ids
- prefer sample or demo content unless the user explicitly wants real current records

When referencing U.S. states through `res.country.state`, use built-in Odoo base XML ids such as `base.state_us_5`.

## Website blocks and snippets

Recommended structure:

```text
modules/blocks-snippets/website_example_snippet/
├── __init__.py
├── __manifest__.py
├── views/
│   └── snippets.xml
└── static/
    └── src/
        ├── img/
        │   └── wbuilder/
        │       └── s_example_spotlight.svg
        └── scss/
            └── website_example_snippet.scss
```

### Snippet manifest rules

In `__manifest__.py`:

- depend on `website`
- load the snippet XML under `data`
- load SCSS in `web.assets_frontend`
- make the author `DGG Developers`

Example:

```python
{
    "name": "Website Example Snippet",
    "depends": ["website"],
    "data": ["views/snippets.xml"],
    "assets": {
        "web.assets_frontend": [
            "website_example_snippet/static/src/scss/website_example_snippet.scss",
        ],
    },
}
```

### Snippet asset pitfalls

For Odoo 18 website snippets, avoid a few asset-level traps that can break the whole frontend bundle:

- In frontend SCSS, do not rely on Sass evaluating mixed-unit CSS math such as `min(100%, 16rem)`. Odoo's asset compilation can fail with unit compatibility errors. Prefer plain properties such as `width: 100%` plus `max-width: 16rem`.
- Keep snippet SCSS conservative. Newer CSS functions such as `color-mix()` may not be safe in every Odoo asset pipeline path; if a frontend stylesheet fails to compile, the entire `web.assets_frontend` bundle can appear broken.
- For website snippet RPC in Odoo 18 JS, use `rpc` from `@web/core/network/rpc`, not `jsonrpc`.
- If a JS helper writes translated values into the DOM, coerce them with `String(...)` instead of assuming `typeof value === "string"`.
- Scope state classes narrowly. Generic selectors like `.is-support` can accidentally style whole cards or layout blocks inside the snippet; prefer selectors tied to the intended element such as `.x_my_snippet__badge.is-support`.

### Snippet XML pattern

Use one XML file with two responsibilities:

1. define the snippet template itself
2. inherit `website.snippets` to register it in the builder

#### 1. Snippet template

Use a `<template>` with a section root:

```xml
<template id="s_example_spotlight" name="Example Spotlight">
    <section class="x_example_spotlight o_cc o_cc1"
             data-name="Example Spotlight"
             data-snippet="x_example_spotlight">
        ...
    </section>
</template>
```

Important details:

- add `data-name` so the editor shows a readable label
- add `data-snippet` so the snippet has a stable internal identifier
- add `o_cc o_cc1` so the section participates in Odoo color combinations
- use Bootstrap layout classes that Odoo already ships with

#### 2. Snippet registration

Register the snippet entry by inheriting `website.snippets`.

Category rule:

- always set `group="..."` on the snippet entry
- if the target category already exists in the user's Odoo instance, do not add `snippet-group="..."`
- if the target category does not exist and you want to create it, add a `snippet-group="..."` block for that same group key

Warning:

- if `group="..."` points at a custom category key that does not exist, and you do not also define it with `snippet-group="..."`, Odoo can error and the website builder can break

Pattern when using an existing category:

```xml
<template id="snippets" inherit_id="website.snippets" name="Website Example Snippet">
    <xpath expr="//snippets[@id='snippet_structure']/*[1]" position="before">
        <t t-snippet="website_example_snippet.s_example_spotlight"
           string="Example Spotlight"
           t-thumbnail="/website_example_snippet/static/src/img/wbuilder/s_example_spotlight.svg"
           group="content">
            <keywords>example spotlight feature marketing hero cards</keywords>
        </t>
    </xpath>
</template>
```

Pattern when creating a new category:

```xml
<template id="snippets" inherit_id="website.snippets" name="Website Example Snippet">
    <xpath expr="//snippets[@id='snippet_groups']/*[1]" position="before">
        <t snippet-group="yurt"
           t-snippet="website.s_snippet_group"
           string="Yurt"
           t-thumbnail="/website_example_snippet/static/src/img/wbuilder/snippet_group.svg"/>
    </xpath>

    <xpath expr="//snippets[@id='snippet_structure']/*[1]" position="before">
        <t t-snippet="website_example_snippet.s_example_spotlight"
           string="Example Spotlight"
           t-thumbnail="/website_example_snippet/static/src/img/wbuilder/s_example_spotlight.svg"
           group="yurt">
            <keywords>example spotlight feature marketing hero cards</keywords>
        </t>
    </xpath>
</template>
```

Use a sensible group name. Only add a new `snippet-group="..."` entry when you intentionally want a new builder category.

### Built-in snippet category keys

In Odoo 18 base `website`, these snippet group keys are defined in the default builder:

- `custom`
- `intro`
- `columns`
- `content`
- `images`
- `people`
- `text`
- `contact_and_forms`
- `social`

Additional categories appear only in specific cases:

- `debug` only when Odoo is in debug mode
- `products` when `website_sale` is installed
- `blogs` when `website_blog` is installed
- `events` when `website_event` is installed

If you want a standard category, use one of those keys exactly. Only create a new `snippet-group` when none of them fits.

### Theme-aware styling rules

Do not hardcode section background or text colors unless the user explicitly wants a fixed design.

Use Odoo theme variables:

- `--o-cc-bg`
- `--o-cc-text`
- `--o-cc-headings`
- `--o-color-1`
- `--o-color-2`
- `--o-color-3`

Good pattern:

```scss
.x_example_spotlight {
  color: var(--o-cc-text);
  background:
    radial-gradient(
      circle at top left,
      color-mix(in srgb, var(--o-color-2) 26%, transparent),
      transparent 28%
    ),
    linear-gradient(
      135deg,
      color-mix(in srgb, var(--o-cc-bg) 88%, var(--o-color-1) 12%) 0%,
      color-mix(in srgb, var(--o-cc-bg) 68%, var(--o-color-2) 32%) 52%,
      color-mix(in srgb, var(--o-cc-bg) 54%, var(--o-color-3) 46%) 100%
    );
}
```

Also:

- headings should use `var(--o-cc-headings)`
- secondary borders and surfaces should be derived with `color-mix(...)`
- buttons should stay compatible with theme classes like `btn-primary` and `btn-outline-primary`

### Markup guidance

Keep the content structure editor-friendly:

- use plain headings, paragraphs, and links
- avoid complex nested interactive elements
- use simple cards and grid columns
- make text easy for the site editor to replace

Prefer:

- `container`
- `row`
- `col-*`
- standard Bootstrap spacing utilities

Avoid:

- JavaScript unless the snippet actually needs behavior
- tightly coupled inline styles
- hardcoded asset URLs outside the addon path

### Thumbnail assets

Store builder thumbnails under:

```text
static/src/img/wbuilder/
```

SVG is a good default because it is small, crisp, and easy to edit.

Use two thumbnails only when also creating a custom snippet group:

- one for the snippet group
- one for the snippet itself

## References

- Official importable modules tutorial: https://www.odoo.com/documentation/18.0/developer/tutorials/importable_modules.html
- Official website building blocks guide: https://www.odoo.com/documentation/18.0/developer/howtos/website_themes/building_blocks.html
- Odoo 18 `ir.model` and `ir.model.fields` source: https://raw.githubusercontent.com/odoo/odoo/18.0/odoo/addons/base/models/ir_model.py
