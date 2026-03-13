from odoo import fields, models


class PoliticalRepresentative(models.Model):
    _name = "political.representative"
    _description = "Political Representative"

    name = fields.Char(required=True)
    party = fields.Selection(
        [
            ("democrat", "Democrat"),
            ("republican", "Republican"),
            ("independent", "Independent"),
            ("other", "Other"),
        ],
    )
    state_id = fields.Many2one(
        "res.country.state",
        required=True,
        ondelete="restrict",
        domain="[('country_id.code', '=', 'US')]",
    )
    district = fields.Char(
        required=True, help="Use the congressional district number or At-Large."
    )
    position_ids = fields.One2many(
        "political.issue.position", "representative_id", string="Issue Positions"
    )
