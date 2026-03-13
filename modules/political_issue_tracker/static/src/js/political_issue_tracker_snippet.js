import { Component, xml, useState, onWillStart, markup } from "@odoo/owl";
import publicWidget from "@web/legacy/js/public/public_widget";
import { _t } from "@web/core/l10n/translation";
import { rpc } from "@web/core/network/rpc";

const MAP_STATES = [
    { code: "AK", row: 0, col: 0 },
    { code: "ME", row: 0, col: 11 },
    { code: "VT", row: 1, col: 9 },
    { code: "NH", row: 1, col: 10 },
    { code: "MA", row: 1, col: 11 },
    { code: "WA", row: 2, col: 1 },
    { code: "MT", row: 2, col: 2 },
    { code: "ND", row: 2, col: 3 },
    { code: "SD", row: 2, col: 4 },
    { code: "MN", row: 2, col: 5 },
    { code: "WI", row: 2, col: 6 },
    { code: "MI", row: 2, col: 7 },
    { code: "NY", row: 2, col: 9 },
    { code: "CT", row: 2, col: 10 },
    { code: "RI", row: 2, col: 11 },
    { code: "OR", row: 3, col: 1 },
    { code: "ID", row: 3, col: 2 },
    { code: "WY", row: 3, col: 3 },
    { code: "NE", row: 3, col: 4 },
    { code: "IA", row: 3, col: 5 },
    { code: "IL", row: 3, col: 6 },
    { code: "IN", row: 3, col: 7 },
    { code: "OH", row: 3, col: 8 },
    { code: "PA", row: 3, col: 9 },
    { code: "NJ", row: 3, col: 10 },
    { code: "CA", row: 4, col: 0 },
    { code: "NV", row: 4, col: 1 },
    { code: "UT", row: 4, col: 2 },
    { code: "CO", row: 4, col: 3 },
    { code: "KS", row: 4, col: 4 },
    { code: "MO", row: 4, col: 5 },
    { code: "KY", row: 4, col: 6 },
    { code: "WV", row: 4, col: 7 },
    { code: "DC", row: 4, col: 8 },
    { code: "MD", row: 4, col: 9 },
    { code: "DE", row: 4, col: 10 },
    { code: "AZ", row: 5, col: 2 },
    { code: "NM", row: 5, col: 3 },
    { code: "OK", row: 5, col: 4 },
    { code: "AR", row: 5, col: 5 },
    { code: "TN", row: 5, col: 6 },
    { code: "VA", row: 5, col: 7 },
    { code: "NC", row: 5, col: 8 },
    { code: "TX", row: 6, col: 3 },
    { code: "LA", row: 6, col: 4 },
    { code: "MS", row: 6, col: 5 },
    { code: "AL", row: 6, col: 6 },
    { code: "GA", row: 6, col: 7 },
    { code: "SC", row: 6, col: 8 },
    { code: "HI", row: 7, col: 0 },
    { code: "FL", row: 7, col: 7 },
];

const PARTY_LABELS = {
    democrat: _t("Democrat"),
    republican: _t("Republican"),
    independent: _t("Independent"),
    other: _t("Other"),
};

const STANCE_LABELS = {
    support: _t("Support"),
    oppose: _t("Oppose"),
    unknown: _t("Unknown"),
    missing: _t("No data"),
};

function cssPercentage(count, total) {
    if (!total) return "0%";
    return `${Math.round((count / total) * 100)}%`;
}

function getEmbedUrl(rawUrl) {
    if (!rawUrl) return "";
    let url;
    try {
        url = new URL(rawUrl);
    } catch {
        return "";
    }
    if (url.hostname.includes("youtube.com")) {
        const videoId = url.searchParams.get("v");
        return videoId ? `https://www.youtube.com/embed/${videoId}` : "";
    }
    if (url.hostname === "youtu.be") {
        const videoId = url.pathname.replace("/", "");
        return videoId ? `https://www.youtube.com/embed/${videoId}` : "";
    }
    if (url.hostname.includes("vimeo.com")) {
        const videoId = url.pathname.replace(/\//g, "");
        return videoId ? `https://player.vimeo.com/video/${videoId}` : "";
    }
    return "";
}

function sortRepresentatives(representatives) {
    return [...representatives].sort((a, b) => {
        const cmp = (a.state || "").localeCompare(b.state || "");
        return cmp !== 0 ? cmp : (a.name || "").localeCompare(b.name || "");
    });
}

function getStateMajorities(representatives) {
    const counts = {};
    for (const rep of representatives) {
        if (!rep.state_code) continue;
        if (!counts[rep.state_code]) {
            counts[rep.state_code] = { support: 0, oppose: 0, unknown: 0 };
        }
        const stance = rep.stance in counts[rep.state_code] ? rep.stance : "unknown";
        counts[rep.state_code][stance]++;
    }
    const result = {};
    for (const [code, c] of Object.entries(counts)) {
        const entries = Object.entries(c);
        const max = Math.max(...entries.map(([, v]) => v));
        const winners = entries.filter(([, v]) => v === max && v > 0);
        result[code] = winners.length === 1 ? winners[0][0] : "unknown";
    }
    return result;
}

class PoliticalIssueTrackerDashboard extends Component {
    static template = xml`
        <div class="s_political_issue_tracker_dashboard__inner">
            <div class="s_political_issue_tracker_dashboard__hero">
                <div class="s_political_issue_tracker_dashboard__hero_copy">
                    <h2 class="display-5 mb-3">Track issue alignment across your representatives</h2>
                    <p class="lead mb-0">
                        Compare issue positions, understand why each issue matters, and explore support by state.
                    </p>
                </div>
                <div class="s_political_issue_tracker_dashboard__hero_meta">
                    <div>
                        <span class="s_political_issue_tracker_dashboard__summary_label">Issues tracked</span>
                        <strong class="s_political_issue_tracker_dashboard__summary_value"
                                t-esc="state.issues.length"/>
                    </div>
                </div>
            </div>

            <t t-if="state.status === 'loading'">
                <div class="s_political_issue_tracker_dashboard__status">
                    Loading issue tracker data...
                </div>
            </t>

            <t t-elif="state.status === 'error'">
                <div class="s_political_issue_tracker_dashboard__status is-error">
                    The issue tracker visualization is temporarily unavailable.
                </div>
            </t>

            <t t-elif="state.issues.length === 0">
                <div class="s_political_issue_tracker_dashboard__empty">
                    <h3 class="h5 mb-2">No issues published yet</h3>
                    <p class="mb-0">Add political issues and representative positions in the tracker to populate this block.</p>
                </div>
            </t>

            <t t-else="">
                <div class="s_political_issue_tracker_dashboard__card s_political_issue_tracker_dashboard__issue_header">
                    <div class="s_political_issue_tracker_dashboard__select_wrap">
                        <select class="form-select s_political_issue_tracker_dashboard__select"
                                t-on-change="onIssueChange">
                            <t t-foreach="state.issues" t-as="issue" t-key="issue_index">
                                <option t-att-value="issue_index"
                                        t-att-selected="issue_index === state.activeIssueIndex">
                                    <t t-esc="issue.name"/>
                                </option>
                            </t>
                        </select>
                    </div>
                    <div class="s_political_issue_tracker_dashboard__issue_intro">
                        <p class="mb-0 s_political_issue_tracker_dashboard__summary_text">
                            <t t-esc="activeIssue.total_positions"/> representatives mapped across this issue.
                        </p>
                    </div>
                    <div class="s_political_issue_tracker_dashboard__stats">
                        <div class="s_political_issue_tracker_dashboard__stat">
                            <strong class="s_political_issue_tracker_dashboard__stat_value" t-esc="activeIssue.support_count"/>
                            <span class="s_political_issue_tracker_dashboard__stat_label">Support</span>
                        </div>
                        <div class="s_political_issue_tracker_dashboard__stat">
                            <strong class="s_political_issue_tracker_dashboard__stat_value" t-esc="activeIssue.unknown_count"/>
                            <span class="s_political_issue_tracker_dashboard__stat_label">Unknown</span>
                        </div>
                        <div class="s_political_issue_tracker_dashboard__stat">
                            <strong class="s_political_issue_tracker_dashboard__stat_value" t-esc="activeIssue.oppose_count"/>
                            <span class="s_political_issue_tracker_dashboard__stat_label">Oppose</span>
                        </div>
                    </div>
                    <div class="s_political_issue_tracker_dashboard__bar">
                        <t t-foreach="stanceSegments" t-as="seg" t-key="seg.key">
                            <div t-attf-class="s_political_issue_tracker_dashboard__bar_segment is-{{seg.key}}"
                                 t-att-style="seg.style"
                                 t-att-aria-label="seg.label"/>
                        </t>
                    </div>
                    <div class="s_political_issue_tracker_dashboard__legend">
                        <span class="s_political_issue_tracker_dashboard__legend_item is-support">Support</span>
                        <span class="s_political_issue_tracker_dashboard__legend_item is-unknown">Unknown</span>
                        <span class="s_political_issue_tracker_dashboard__legend_item is-oppose">Oppose</span>
                    </div>
                    <div class="s_political_issue_tracker_dashboard__party_list">
                        <t t-foreach="partyPills" t-as="pill" t-key="pill.party">
                            <span class="s_political_issue_tracker_dashboard__party_pill">
                                <span class="s_political_issue_tracker_dashboard__party_name" t-esc="pill.label"/>
                                <strong class="s_political_issue_tracker_dashboard__party_count" t-esc="pill.count"/>
                            </span>
                        </t>
                    </div>
                </div>

                <div class="s_political_issue_tracker_dashboard__tabs_wrap">
                    <div class="s_political_issue_tracker_dashboard__tabs" role="tablist">
                        <button type="button"
                                t-attf-class="s_political_issue_tracker_dashboard__tab {{state.activeTab === 'why' ? 'is-active' : ''}}"
                                role="tab"
                                t-att-aria-selected="state.activeTab === 'why' ? 'true' : 'false'"
                                t-on-click="() => this.setTab('why')">Why it matters</button>
                        <button type="button"
                                t-attf-class="s_political_issue_tracker_dashboard__tab {{state.activeTab === 'action' ? 'is-active' : ''}}"
                                role="tab"
                                t-att-aria-selected="state.activeTab === 'action' ? 'true' : 'false'"
                                t-on-click="() => this.setTab('action')">Take action</button>
                        <button type="button"
                                t-attf-class="s_political_issue_tracker_dashboard__tab {{state.activeTab === 'map' ? 'is-active' : ''}}"
                                role="tab"
                                t-att-aria-selected="state.activeTab === 'map' ? 'true' : 'false'"
                                t-on-click="() => this.setTab('map')">Support map</button>
                    </div>

                    <t t-if="state.activeTab === 'why'">
                        <div class="s_political_issue_tracker_dashboard__panel">
                            <section class="s_political_issue_tracker_dashboard__card">
                                <t t-if="embedUrl">
                                    <div class="s_political_issue_tracker_dashboard__video">
                                        <iframe t-att-src="embedUrl"
                                                title="Issue overview video"
                                                loading="lazy"
                                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                                                referrerpolicy="strict-origin-when-cross-origin"
                                                allowfullscreen="true"/>
                                    </div>
                                </t>
                                <t t-elif="activeIssue.why_it_matters_video_url">
                                    <p class="mb-0 s_political_issue_tracker_dashboard__empty_copy">This video link cannot be embedded here.</p>
                                    <a class="btn btn-outline-primary btn-sm mt-3"
                                       t-att-href="activeIssue.why_it_matters_video_url">Open video</a>
                                </t>
                                <t t-else="">
                                    <p class="mb-0 s_political_issue_tracker_dashboard__empty_copy">No video has been added for this issue.</p>
                                </t>
                            </section>
                            <section class="s_political_issue_tracker_dashboard__card">
                                <p class="s_political_issue_tracker_dashboard__section_label">Why it matters</p>
                                <div class="s_political_issue_tracker_dashboard__description">
                                    <t t-if="activeIssue.why_it_matters_html">
                                        <t t-out="activeIssue.why_it_matters_html"/>
                                    </t>
                                    <t t-else="">
                                        <p>No issue background has been added yet.</p>
                                    </t>
                                </div>
                            </section>
                        </div>
                    </t>

                    <t t-if="state.activeTab === 'action'">
                        <div class="s_political_issue_tracker_dashboard__panel">
                            <section class="s_political_issue_tracker_dashboard__card">
                                <p class="s_political_issue_tracker_dashboard__section_label">Take action</p>
                                <div class="row g-3">
                                    <t t-if="activeIssue.action_steps.length === 0">
                                        <div class="col-12">
                                            <p class="mb-0 s_political_issue_tracker_dashboard__empty_copy">No action steps are available for this issue yet.</p>
                                        </div>
                                    </t>
                                    <t t-foreach="activeIssue.action_steps" t-as="step" t-key="step_index">
                                        <div class="col-md-6">
                                            <div class="s_political_issue_tracker_dashboard__action">
                                                <h4 class="h6 mb-2" t-esc="step.title"/>
                                                <div class="s_political_issue_tracker_dashboard__action_body"
                                                     t-out="step.body_html"/>
                                                <t t-if="step.link_url and step.link_title">
                                                    <a class="btn btn-outline-primary btn-sm mt-3"
                                                       t-att-href="step.link_url"
                                                       t-esc="step.link_title"/>
                                                </t>
                                            </div>
                                        </div>
                                    </t>
                                </div>
                            </section>
                        </div>
                    </t>

                    <t t-if="state.activeTab === 'map'">
                        <div t-attf-class="s_political_issue_tracker_dashboard__map_layout"
                             t-att-style="!state.activeStateCode ? 'grid-template-columns: 1fr' : ''">
                            <section class="s_political_issue_tracker_dashboard__card">
                                <p class="s_political_issue_tracker_dashboard__map_help">Select a state to show its representatives.</p>
                                <div class="s_political_issue_tracker_dashboard__us_map">
                                    <t t-foreach="mapStates" t-as="ms" t-key="ms.code">
                                        <button type="button"
                                                t-attf-class="s_political_issue_tracker_dashboard__state is-{{ms.majority}} {{state.activeStateCode === ms.code ? 'is-active' : ''}}"
                                                t-att-style="'grid-row:' + (ms.row + 1) + ';grid-column:' + (ms.col + 1)"
                                                t-att-aria-label="ms.code + ': ' + ms.majorityLabel"
                                                t-on-click="() => this.toggleState(ms.code)"
                                                t-esc="ms.code"/>
                                    </t>
                                </div>
                                <button type="button"
                                        class="btn btn-link p-0 s_political_issue_tracker_dashboard__clear"
                                        t-att-disabled="!state.activeStateCode"
                                        t-on-click="() => this.state.activeStateCode = ''">
                                    <t t-if="state.activeStateCode">Clear state filter</t>
                                    <t t-else="">Showing all states</t>
                                </button>
                            </section>
                            <section class="s_political_issue_tracker_dashboard__card"
                                     t-if="state.activeStateCode">
                                <p class="s_political_issue_tracker_dashboard__section_label">
                                    Representatives in <t t-esc="state.activeStateCode"/>
                                </p>
                                <div class="s_political_issue_tracker_dashboard__representative_list">
                                    <t t-foreach="filteredRepresentatives" t-as="rep" t-key="rep_index">
                                        <article t-attf-class="s_political_issue_tracker_dashboard__representative is-{{rep.stance}}">
                                            <div class="s_political_issue_tracker_dashboard__representative_heading">
                                                <div>
                                                    <h4 class="h6 mb-1" t-esc="rep.name"/>
                                                    <p class="mb-0 s_political_issue_tracker_dashboard__representative_meta">
                                                        <t t-esc="rep.state or 'Unknown state'"/>, <t t-esc="rep.district or 'District unavailable'"/>
                                                    </p>
                                                </div>
                                                <span t-attf-class="s_political_issue_tracker_dashboard__stance_badge is-{{rep.stance}}"
                                                      t-esc="stanceLabel(rep.stance)"/>
                                            </div>
                                            <p class="s_political_issue_tracker_dashboard__representative_party"
                                               t-esc="partyLabel(rep.party)"/>
                                            <blockquote class="s_political_issue_tracker_dashboard__quote"
                                                        t-esc="rep.quote or 'No public quote recorded.'"/>
                                            <p class="mb-0 s_political_issue_tracker_dashboard__quote_attribution"
                                               t-esc="rep.quote_attribution or 'Source pending'"/>
                                        </article>
                                    </t>
                                    <t t-if="filteredRepresentatives.length === 0">
                                        <p class="mb-0 s_political_issue_tracker_dashboard__empty_copy">
                                            No representatives are mapped for this issue in the selected state.
                                        </p>
                                    </t>
                                </div>
                            </section>
                        </div>
                    </t>
                </div>
            </t>
        </div>
    `;

    setup() {
        this.state = useState({
            status: "loading",
            issues: [],
            activeIssueIndex: 0,
            activeTab: "why",
            activeStateCode: "",
        });

        onWillStart(async () => {
            try {
                const endpoint = this.props.endpoint;
                const response = await rpc(endpoint, {});
                const issues = (response.issues || []).map((issue) => ({
                    ...issue,
                    why_it_matters_html: issue.why_it_matters_html
                        ? markup(issue.why_it_matters_html)
                        : "",
                    action_steps: (issue.action_steps || []).map((step) => ({
                        ...step,
                        body_html: step.body_html ? markup(step.body_html) : "",
                    })),
                    representatives: sortRepresentatives(issue.representatives || []),
                }));
                this.state.issues = issues;
                this.state.status = "ready";
            } catch (e) {
                console.error("Political issue tracker failed to load", e);
                this.state.status = "error";
            }
        });
    }

    get activeIssue() {
        return this.state.issues[this.state.activeIssueIndex] || {};
    }

    get embedUrl() {
        return getEmbedUrl(this.activeIssue.why_it_matters_video_url);
    }

    get stanceSegments() {
        const issue = this.activeIssue;
        const total = issue.total_positions || 0;
        return ["support", "unknown", "oppose"].map((key) => {
            const count = issue[`${key}_count`] || 0;
            const pct = cssPercentage(count, total);
            return {
                key,
                style: `width:${pct};flex-basis:${pct};flex-grow:0;flex-shrink:0`,
                label: `${STANCE_LABELS[key]}: ${count}`,
            };
        });
    }

    get partyPills() {
        const counts = this.activeIssue.party_counts || {};
        return Object.entries(counts)
            .filter(([, count]) => count > 0)
            .map(([party, count]) => ({
                party,
                label: PARTY_LABELS[party] || PARTY_LABELS.other,
                count,
            }));
    }

    get mapStates() {
        const majorities = getStateMajorities(this.activeIssue.representatives || []);
        return MAP_STATES.map((s) => {
            const majority = majorities[s.code] || "missing";
            return {
                ...s,
                majority,
                majorityLabel: STANCE_LABELS[majority] || STANCE_LABELS.unknown,
            };
        });
    }

    get filteredRepresentatives() {
        const reps = this.activeIssue.representatives || [];
        if (!this.state.activeStateCode) return reps;
        return reps.filter((r) => r.state_code === this.state.activeStateCode);
    }

    stanceLabel(stance) {
        return STANCE_LABELS[stance] || STANCE_LABELS.unknown;
    }

    partyLabel(party) {
        return PARTY_LABELS[party] || PARTY_LABELS.other;
    }

    onIssueChange(ev) {
        this.state.activeIssueIndex = Number(ev.target.value);
        this.state.activeStateCode = "";
        this.state.activeTab = "why";
    }

    setTab(tab) {
        this.state.activeTab = tab;
        if (tab !== "map") {
            this.state.activeStateCode = "";
        }
    }

    toggleState(code) {
        this.state.activeStateCode = this.state.activeStateCode === code ? "" : code;
    }
}

publicWidget.registry.PoliticalIssueTrackerDashboard = publicWidget.Widget.extend({
    selector: ".s_political_issue_tracker_dashboard",

    async start() {
        await this._super(...arguments);
        const container = this.el.querySelector(".container");
        const { mount: owlMount } = owl;
        this.owlApp = await owlMount(PoliticalIssueTrackerDashboard, container, {
            props: { endpoint: this.el.dataset.issuesEndpoint },
        });
    },

    destroy() {
        if (this.owlApp) {
            this.owlApp.destroy();
        }
        this._super(...arguments);
    },
});
