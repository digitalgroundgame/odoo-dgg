This repository is the source for the production Odoo deployment and the local development environment. Custom modules live in `modules/` and can be apps, themes, or blocks / snippets.

## Starting a local environment

Use `docker compose -f compose.dev.yaml up` to start your local testing odoo instance.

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

## Deploy modules in production

Production does not use the Odoo interface upload flow. Modules in `modules/` are copied into the Odoo image by the Dockerfile and deployed with `compose.yaml`.

1. Add or update the module under `modules/`.
2. Build and deploy the production Docker image with `compose.yaml`.
3. In Odoo, update the Apps list if the module is new.
4. Install or upgrade the module from Apps.
