from odoo import fields, models


class PoliticalIssuePosition(models.Model):
    _name = "political.issue.position"
    _description = "Political Issue Position"

    issue_id = fields.Many2one(
        "political.issue", required=True, ondelete="cascade"
    )
    representative_id = fields.Many2one(
        "political.representative", required=True, ondelete="cascade"
    )
    stance = fields.Selection(
        [
            ("support", "Support"),
            ("oppose", "Oppose"),
            ("unknown", "Unknown"),
        ],
        required=True,
    )
    quote = fields.Text(translate=True)
    quote_attribution = fields.Char(translate=True)
