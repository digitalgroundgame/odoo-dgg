This repository is for developing odoo importable modules. Modules can be apps, themes or blocks / snippets.

## Starting a local environment

Use `docker compose up` to start your local testing odoo instance.

## Developing importable modules

Code for modules goes in a separate folder for each module inside modules/

Basic tutorial for creating any kind of importable module:
https://www.odoo.com/documentation/18.0/developer/tutorials/importable_modules.html

Repo-specific agent guide:
docs/module-building-guide.md

### snippets

https://www.odoo.com/documentation/18.0/developer/howtos/website_themes/building_blocks.html

## Add a module to odoo locally

1. Enable developer mode
   1. Ctrl + K or Cmd + K, then type debug
2. Go to Apps -> Update Apps List
3. It will now be available to use

## Add a module in production

Zip the module so it can up uploaded in odoo.

1. Enable developer mode
   1. Ctrl + K or Cmd + K, then type debug
2. Go to Apps -> Import Module
3. Upload zip and check force init
4. It will now be available to use
