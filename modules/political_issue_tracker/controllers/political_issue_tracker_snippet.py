from odoo import http
from odoo.http import request


class PoliticalIssueTrackerSnippetController(http.Controller):
    @http.route(
        "/political-issue-tracker/issues",
        type="json",
        auth="public",
        website=True,
        methods=["POST"],
        csrf=False,
    )
    def political_issue_tracker_issues(self):
        issues = request.env["x_political.issue"].sudo().search([], order="x_name asc")
        payload = []

        for issue in issues:
            positions = sorted(
                issue.x_position_ids,
                key=lambda position: (
                    position.x_stance or "",
                    position.x_representative_id.x_name or "",
                ),
            )
            representatives = []
            action_steps = []
            party_counts = {
                "democrat": 0,
                "republican": 0,
                "independent": 0,
                "other": 0,
            }
            stance_counts = {
                "support": 0,
                "oppose": 0,
                "unknown": 0,
            }

            for position in positions:
                representative = position.x_representative_id
                party = representative.x_party or "other"
                stance = position.x_stance or "unknown"

                if party not in party_counts:
                    party = "other"
                if stance not in stance_counts:
                    stance = "unknown"

                party_counts[party] += 1
                stance_counts[stance] += 1

                state_name = representative.x_state_id.name if representative.x_state_id else ""
                state_code = representative.x_state_id.code if representative.x_state_id else ""
                district = representative.x_district or ""
                district_label = district
                if district and district.lower() != "at-large":
                    district_label = f"District {district}"

                representatives.append(
                    {
                        "name": representative.x_name or "",
                        "party": party,
                        "state": state_name,
                        "state_code": state_code,
                        "district": district_label,
                        "stance": stance,
                        "quote": position.x_quote or "",
                        "quote_attribution": position.x_quote_attribution or "",
                    }
                )

            for step in sorted(issue.x_action_step_ids, key=lambda action: action.x_title or ""):
                action_steps.append(
                    {
                        "title": step.x_title or "",
                        "body_html": step.x_body_html or "",
                        "link_title": step.x_link_title or "",
                        "link_url": step.x_link_url or "",
                    }
                )

            payload.append(
                {
                    "name": issue.x_name or "",
                    "why_it_matters_video_url": issue.x_why_it_matters_video_url or "",
                    "why_it_matters_html": issue.x_why_it_matters_html or "",
                    "support_count": stance_counts["support"],
                    "oppose_count": stance_counts["oppose"],
                    "unknown_count": stance_counts["unknown"],
                    "total_positions": len(representatives),
                    "party_counts": party_counts,
                    "representatives": representatives,
                    "action_steps": action_steps,
                }
            )

        return {"issues": payload}
