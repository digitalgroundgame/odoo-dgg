{
    "name": "Political Issue Tracker",
    "summary": "Track political issues, representatives, positions, and action steps",
    "version": "18.0.1.1.0",
    "category": "Productivity",
    "author": "DGG Developers",
    "license": "LGPL-3",
    "depends": ["base", "website", "web_editor"],
    "data": [
        "models/political_issue_models.xml",
        "security/ir.model.access.csv",
        "actions/political_issue_actions.xml",
        "data/political_issue_starter_data.xml",
        "views/political_issue_views.xml",
        "views/political_representative_views.xml",
        "views/menus.xml",
        "views/snippets.xml",
    ],
    "assets": {
        "web.assets_frontend": [
            "political_issue_tracker/static/src/js/political_issue_tracker_snippet.js",
            "political_issue_tracker/static/src/scss/political_issue_tracker_snippet.scss",
        ],
    },
    "installable": True,
    "application": True,
}
