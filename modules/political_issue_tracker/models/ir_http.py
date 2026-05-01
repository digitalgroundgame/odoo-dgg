from odoo import models


class IrHttp(models.AbstractModel):
    _inherit = "ir.http"

    @classmethod
    def _get_translation_frontend_modules_name(cls):
        modules = list(super()._get_translation_frontend_modules_name())
        if "political_issue_tracker" not in modules:
            modules.append("political_issue_tracker")
        return modules
