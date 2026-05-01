FROM odoo:18

USER root

COPY --chown=odoo:odoo modules/ /mnt/extra-addons/

USER odoo
