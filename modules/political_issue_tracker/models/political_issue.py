from odoo import api, fields, models


class PoliticalIssue(models.Model):
    _name = "political.issue"
    _description = "Political Issue"

    name = fields.Char(required=True, translate=True)
    why_it_matters_video_url = fields.Char(
        string="Why It Matters Video Link",
        help="Optional video URL for this issue.",
    )
    why_it_matters_html = fields.Html(string="Why It Matters", translate=True)
    action_step_ids = fields.One2many(
        "political.issue.action", "issue_id", string="Action Steps"
    )
    position_ids = fields.One2many(
        "political.issue.position", "issue_id", string="Representative Positions"
    )
    support_count = fields.Integer(compute="_compute_stance_counts", store=True)
    oppose_count = fields.Integer(compute="_compute_stance_counts", store=True)
    unknown_count = fields.Integer(compute="_compute_stance_counts", store=True)

    @api.depends("position_ids.stance")
    def _compute_stance_counts(self):
        for issue in self:
            positions = issue.position_ids
            issue.support_count = len(
                positions.filtered(lambda p: p.stance == "support")
            )
            issue.oppose_count = len(
                positions.filtered(lambda p: p.stance == "oppose")
            )
            issue.unknown_count = len(
                positions.filtered(lambda p: p.stance == "unknown")
            )


class PoliticalIssueAction(models.Model):
    _name = "political.issue.action"
    _description = "Political Issue Action Step"

    issue_id = fields.Many2one(
        "political.issue", required=True, ondelete="cascade"
    )
    title = fields.Char(required=True, translate=True)
    body_html = fields.Html(string="Body", translate=True)
    link_title = fields.Char(translate=True)
    link_url = fields.Char(string="Link URL")
