from odoo import http
from odoo.http import request


class PoliticalIssueTrackerController(http.Controller):
    @http.route(
        "/political-issues",
        type="http",
        auth="public",
        website=True,
    )
    def political_issue_tracker_page(self):
        return request.render(
            "political_issue_tracker.political_issue_tracker_page"
        )

    @http.route(
        "/political-issue-tracker/issues",
        type="json",
        auth="public",
        website=True,
        methods=["POST"],
        csrf=False,
    )
    def political_issue_tracker_issues(self):
        issues = request.env["political.issue"].sudo().search([], order="name asc")
        payload = []

        for issue in issues:
            positions = sorted(
                issue.position_ids,
                key=lambda position: (
                    position.stance or "",
                    position.representative_id.name or "",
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
                representative = position.representative_id
                party = representative.party or "other"
                stance = position.stance or "unknown"

                if party not in party_counts:
                    party = "other"
                if stance not in stance_counts:
                    stance = "unknown"

                party_counts[party] += 1
                stance_counts[stance] += 1

                state_name = representative.state_id.name if representative.state_id else ""
                state_code = representative.state_id.code if representative.state_id else ""
                district = representative.district or ""
                district_label = district
                if district and district.lower() != "at-large":
                    district_label = f"District {district}"

                representatives.append(
                    {
                        "name": representative.name or "",
                        "party": party,
                        "state": state_name,
                        "state_code": state_code,
                        "district": district_label,
                        "stance": stance,
                        "quote": position.quote or "",
                        "quote_attribution": position.quote_attribution or "",
                    }
                )

            for step in sorted(issue.action_step_ids, key=lambda action: action.title or ""):
                action_steps.append(
                    {
                        "title": step.title or "",
                        "body_html": step.body_html or "",
                        "link_title": step.link_title or "",
                        "link_url": step.link_url or "",
                    }
                )

            payload.append(
                {
                    "name": issue.name or "",
                    "why_it_matters_video_url": issue.why_it_matters_video_url or "",
                    "why_it_matters_html": issue.why_it_matters_html or "",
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
