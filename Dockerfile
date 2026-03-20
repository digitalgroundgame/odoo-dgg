FROM odoo:17

# Fix permissions — odoo runs as UID 101 inside the official image
COPY --chown=odoo:odoo ./modules /mnt/extra-addons
