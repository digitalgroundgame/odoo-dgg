FROM odoo:17

# Fix permissions — odoo runs as UID 101 inside the official image
COPY --chown=odoo:odoo ./addons /mnt/extra-addons
