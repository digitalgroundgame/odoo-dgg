import publicWidget from "@web/legacy/js/public/public_widget";
import { _t } from "@web/core/l10n/translation";
import { rpc } from "@web/core/network/rpc";

// Standardized US tile-grid layout based on kristw/gridmap-layout-usa.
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

function percentage(count, total) {
    if (!total) {
        return "0%";
    }
    return _t("%s%%", String(Math.round((count / total) * 100)));
}

function cssPercentage(count, total) {
    if (!total) {
        return "0%";
    }
    return `${Math.round((count / total) * 100)}%`;
}

function makeElement(tagName, className, text) {
    const element = document.createElement(tagName);
    if (className) {
        element.className = className;
    }
    if (text !== undefined && text !== null) {
        element.textContent = String(text);
    }
    return element;
}

function sortRepresentatives(representatives) {
    return [...representatives].sort((left, right) => {
        const leftState = left.state || "";
        const rightState = right.state || "";
        if (leftState !== rightState) {
            return leftState.localeCompare(rightState);
        }
        return (left.name || "").localeCompare(right.name || "");
    });
}

function getEmbedUrl(rawUrl) {
    if (!rawUrl) {
        return "";
    }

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

publicWidget.registry.PoliticalIssueTrackerDashboard = publicWidget.Widget.extend({
    selector: ".s_political_issue_tracker_dashboard",

    async start() {
        await this._super(...arguments);
        this.issues = [];
        this.activeIssueIndex = 0;
        this.activeTab = "why";
        this.activeStateCode = "";
        this.issueSelectId = `pit-issue-select-${Math.random().toString(36).slice(2, 10)}`;
        await this._loadIssues();
    },

    async _loadIssues() {
        const status = this.el.querySelector("[data-role='status']");
        const app = this.el.querySelector("[data-role='app']");
        const issueCount = this.el.querySelector("[data-role='issue-count']");
        const representativeCount = this.el.querySelector("[data-role='representative-count']");

        try {
            const endpoint = this.el.dataset.issuesEndpoint;
            const response = await rpc(endpoint, {});
            const issues = (response.issues || []).map((issue) => ({
                ...issue,
                representatives: sortRepresentatives(issue.representatives || []),
            }));

            this.issues = issues;

            if (issueCount) {
                issueCount.textContent = String(issues.length);
            }
            if (representativeCount) {
                representativeCount.textContent = String(
                    issues.reduce((max, issue) => Math.max(max, issue.total_positions || 0), 0)
                );
            }

            if (status) {
                status.remove();
            }

            if (!issues.length) {
                if (app) {
                    this._renderEmptyState(app);
                }
                return;
            }

            if (app) {
                this._renderApp();
            }
        } catch (error) {
            console.error("Political issue tracker snippet failed to load", error);
            if (status) {
                status.textContent = _t("The issue tracker visualization is temporarily unavailable.");
                status.classList.add("is-error");
            }
        }
    },

    _renderEmptyState(container) {
        const column = makeElement("div", "col-12");
        const card = makeElement("div", "s_political_issue_tracker_dashboard__empty");
        const title = makeElement("h3", "h5 mb-2", _t("No issues published yet"));
        const body = makeElement(
            "p",
            "mb-0",
            _t("Add political issues and representative positions in the tracker to populate this block.")
        );

        card.append(title, body);
        column.append(card);
        container.append(column);
    },

    _renderApp() {
        const app = this.el.querySelector("[data-role='app']");
        const issue = this.issues[this.activeIssueIndex];
        app.hidden = false;

        const selectLabel = app.querySelector("[data-role='select-label']");
        const select = app.querySelector("[data-role='issue-select']");
        const issueTitle = app.querySelector("[data-role='issue-title']");
        const issueSummary = app.querySelector("[data-role='issue-summary']");
        const issueStats = app.querySelector("[data-role='issue-stats']");
        const issueBar = app.querySelector("[data-role='issue-bar']");
        const issueCoverage = app.querySelector("[data-role='issue-coverage']");
        const tabWhy = app.querySelector("[data-role='tab-why']");
        const tabAction = app.querySelector("[data-role='tab-action']");
        const tabMap = app.querySelector("[data-role='tab-map']");
        const panelWhy = app.querySelector("[data-role='panel-why']");
        const panelAction = app.querySelector("[data-role='panel-action']");
        const panelMap = app.querySelector("[data-role='panel-map']");
        const videoContent = app.querySelector("[data-role='video-content']");
        const whyContent = app.querySelector("[data-role='why-content']");
        const actionsContent = app.querySelector("[data-role='actions-content']");
        const mapContent = app.querySelector("[data-role='map-content']");
        const clearFilter = app.querySelector("[data-role='clear-filter']");
        const representativesTitle = app.querySelector("[data-role='representatives-title']");
        const representativesContent = app.querySelector("[data-role='representatives-content']");

        if (selectLabel) {
            selectLabel.setAttribute("for", this.issueSelectId);
        }
        select.id = this.issueSelectId;
        select.replaceChildren();
        this.issues.forEach((entry, index) => {
            const option = document.createElement("option");
            option.value = String(index);
            option.textContent = entry.name;
            option.selected = index === this.activeIssueIndex;
            select.append(option);
        });
        select.onchange = (event) => {
            this.activeIssueIndex = Number(event.target.value);
            this.activeStateCode = "";
            this.activeTab = "why";
            this._renderApp();
        };

        if (issueTitle) {
            issueTitle.textContent = issue.name;
        }
        issueSummary.textContent = _t(
            "%s representatives mapped across this issue.",
            String(issue.total_positions || 0)
        );

        issueStats.replaceChildren(
            this._renderStat(_t("Support"), issue.support_count),
            this._renderStat(_t("Unknown"), issue.unknown_count),
            this._renderStat(_t("Oppose"), issue.oppose_count)
        );

        issueBar.replaceChildren();
        [
            ["support", issue.support_count],
            ["unknown", issue.unknown_count],
            ["oppose", issue.oppose_count],
        ].forEach(([key, count]) => {
            const segment = makeElement("div", `s_political_issue_tracker_dashboard__bar_segment is-${key}`);
            const share = cssPercentage(count, issue.total_positions);
            segment.style.width = share;
            segment.style.flexBasis = share;
            segment.style.flexGrow = "0";
            segment.style.flexShrink = "0";
            segment.setAttribute(
                "aria-label",
                _t("%s: %s (%s)", STANCE_LABELS[key], String(count), percentage(count, issue.total_positions))
            );
            issueBar.append(segment);
        });

        issueCoverage.replaceChildren();
        Object.entries(issue.party_counts || {}).forEach(([party, count]) => {
            if (!count) {
                return;
            }
            const pill = makeElement("span", "s_political_issue_tracker_dashboard__party_pill");
            pill.append(
                makeElement("span", "s_political_issue_tracker_dashboard__party_name", PARTY_LABELS[party] || PARTY_LABELS.other),
                makeElement("strong", "s_political_issue_tracker_dashboard__party_count", String(count))
            );
            issueCoverage.append(pill);
        });

        if (tabWhy) {
            tabWhy.classList.toggle("is-active", this.activeTab === "why");
            tabWhy.setAttribute("aria-selected", this.activeTab === "why" ? "true" : "false");
            tabWhy.onclick = () => {
                this.activeTab = "why";
                this.activeStateCode = "";
                this._renderApp();
            };
        }
        if (tabAction) {
            tabAction.classList.toggle("is-active", this.activeTab === "action");
            tabAction.setAttribute("aria-selected", this.activeTab === "action" ? "true" : "false");
            tabAction.onclick = () => {
                this.activeTab = "action";
                this.activeStateCode = "";
                this._renderApp();
            };
        }
        if (tabMap) {
            tabMap.classList.toggle("is-active", this.activeTab === "map");
            tabMap.setAttribute("aria-selected", this.activeTab === "map" ? "true" : "false");
            tabMap.onclick = () => {
                this.activeTab = "map";
                this._renderApp();
            };
        }

        if (panelWhy) {
            panelWhy.hidden = this.activeTab !== "why";
        }
        if (panelAction) {
            panelAction.hidden = this.activeTab !== "action";
        }
        if (panelMap) {
            panelMap.hidden = this.activeTab !== "map";
        }

        videoContent.replaceChildren(...this._renderVideoContent(issue.why_it_matters_video_url));
        whyContent.replaceChildren(this._renderStoryContent(issue.why_it_matters_html));
        actionsContent.replaceChildren(this._renderActionsContent(issue.action_steps || []));
        mapContent.replaceChildren(this._renderTileMap(this._getStateMajorities(issue.representatives || [])));

        if (clearFilter) {
            clearFilter.textContent = this.activeStateCode
                ? _t("Clear state filter")
                : _t("Showing all states");
            clearFilter.disabled = !this.activeStateCode;
            clearFilter.onclick = () => {
                this.activeStateCode = "";
                this._renderApp();
            };
        }

        if (representativesTitle) {
            representativesTitle.textContent = this.activeStateCode
                ? _t("Representatives in %s", this.activeStateCode)
                : _t("All representative positions");
        }
        const representativesCard = representativesContent?.closest(".s_political_issue_tracker_dashboard__card");
        if (representativesCard && panelMap) {
            const hasStateFilter = Boolean(this.activeStateCode);
            representativesCard.hidden = !hasStateFilter;
            panelMap.style.gridTemplateColumns = hasStateFilter ? "" : "1fr";
        }
        representativesContent.replaceChildren(this._renderRepresentativesContent(issue));
    },

    _label(key, fallback) {
        const node = this.el.querySelector(`[data-label-key='${key}']`);
        return node?.textContent?.trim() || fallback;
    },

    _renderStat(label, value) {
        const item = makeElement("div", "s_political_issue_tracker_dashboard__stat");
        const count = makeElement("strong", "s_political_issue_tracker_dashboard__stat_value", String(value));
        const caption = makeElement("span", "s_political_issue_tracker_dashboard__stat_label", label);
        item.append(count, caption);
        return item;
    },

    _renderIssueExplorer(issue) {
        const wrapper = makeElement("div", "s_political_issue_tracker_dashboard__explorer");
        wrapper.append(
            this._renderIssueToolbar(),
            this._renderIssueHeader(issue),
            this._renderTabs(issue)
        );
        return wrapper;
    },

    _renderIssueToolbar() {
        const toolbar = makeElement("div", "s_political_issue_tracker_dashboard__toolbar");
        const selectWrap = makeElement("div", "s_political_issue_tracker_dashboard__select_wrap");
        const label = makeElement(
            "label",
            "s_political_issue_tracker_dashboard__section_label",
            this._label("select_issue", _t("Select issue"))
        );
        label.setAttribute("for", this.issueSelectId);
        const select = makeElement("select", "form-select s_political_issue_tracker_dashboard__select");
        select.id = this.issueSelectId;
        this.issues.forEach((issue, index) => {
            const option = document.createElement("option");
            option.value = String(index);
            option.textContent = issue.name;
            option.selected = index === this.activeIssueIndex;
            select.append(option);
        });
        select.addEventListener("change", (event) => {
            this.activeIssueIndex = Number(event.target.value);
            this.activeStateCode = "";
            this.activeTab = "why";
            this._renderApp();
        });
        selectWrap.append(label, select);
        toolbar.append(selectWrap, this._renderLegend());
        return toolbar;
    },

    _renderLegend() {
        const legend = makeElement("div", "s_political_issue_tracker_dashboard__legend");
        [
            ["support", this._label("support_majority", _t("Support majority"))],
            ["oppose", this._label("oppose_majority", _t("Oppose majority"))],
            ["unknown", this._label("mixed_or_unknown", _t("Mixed or unknown"))],
            ["missing", this._label("no_data_yet", _t("No data yet"))],
        ].forEach(([key, label]) => {
            legend.append(makeElement("span", `s_political_issue_tracker_dashboard__legend_item is-${key}`, label));
        });
        return legend;
    },

    _renderIssueHeader(issue) {
        const header = makeElement("div", "s_political_issue_tracker_dashboard__card s_political_issue_tracker_dashboard__issue_header");
        const intro = makeElement("div", "s_political_issue_tracker_dashboard__issue_intro");
        intro.append(makeElement("h3", "mb-2", issue.name));
        const summary = makeElement("p", "mb-0 s_political_issue_tracker_dashboard__summary_text");
        summary.textContent = _t(
            "%s representatives mapped across this issue.",
            String(issue.total_positions || 0)
        );
        intro.append(summary);

        const stats = makeElement("div", "s_political_issue_tracker_dashboard__stats");
        stats.append(
            this._renderStat(_t("Support"), issue.support_count),
            this._renderStat(_t("Unknown"), issue.unknown_count),
            this._renderStat(_t("Oppose"), issue.oppose_count)
        );

        const bar = makeElement("div", "s_political_issue_tracker_dashboard__bar");
        [
            ["support", issue.support_count],
            ["unknown", issue.unknown_count],
            ["oppose", issue.oppose_count],
        ].forEach(([key, count]) => {
            const segment = makeElement("div", `s_political_issue_tracker_dashboard__bar_segment is-${key}`);
            const share = cssPercentage(count, issue.total_positions);
            segment.style.width = share;
            segment.style.flexBasis = share;
            segment.style.flexGrow = "0";
            segment.style.flexShrink = "0";
            segment.setAttribute(
                "aria-label",
                _t("%s: %s (%s)", STANCE_LABELS[key], String(count), percentage(count, issue.total_positions))
            );
            bar.append(segment);
        });

        const coverage = makeElement("div", "s_political_issue_tracker_dashboard__party_list");
        Object.entries(issue.party_counts || {}).forEach(([party, count]) => {
            if (!count) {
                return;
            }
            const pill = makeElement("span", "s_political_issue_tracker_dashboard__party_pill");
            pill.append(
                makeElement("span", "s_political_issue_tracker_dashboard__party_name", PARTY_LABELS[party] || PARTY_LABELS.other),
                makeElement("strong", "s_political_issue_tracker_dashboard__party_count", String(count))
            );
            coverage.append(pill);
        });

        header.append(intro, stats, bar, coverage);
        return header;
    },

    _renderTabs(issue) {
        const wrapper = makeElement("div", "s_political_issue_tracker_dashboard__tabs_wrap");
        const tabList = makeElement("div", "s_political_issue_tracker_dashboard__tabs");
        tabList.setAttribute("role", "tablist");
        [
            ["why", this._label("why_tab", _t("Why it matters"))],
            ["map", this._label("map_tab", _t("Support map"))],
        ].forEach(([key, label]) => {
            const tab = makeElement(
                "button",
                `s_political_issue_tracker_dashboard__tab${this.activeTab === key ? " is-active" : ""}`,
                label
            );
            tab.type = "button";
            tab.setAttribute("role", "tab");
            tab.setAttribute("aria-selected", this.activeTab === key ? "true" : "false");
            tab.addEventListener("click", () => {
                this.activeTab = key;
                if (key !== "map") {
                    this.activeStateCode = "";
                }
                this._renderApp();
            });
            tabList.append(tab);
        });

        const panel = this.activeTab === "map" ? this._renderSupportMap(issue) : this._renderWhyItMatters(issue);
        wrapper.append(tabList, panel);
        return wrapper;
    },

    _renderWhyItMatters(issue) {
        const panel = makeElement("div", "s_political_issue_tracker_dashboard__panel");
        panel.append(
            this._renderVideoEmbed(issue.why_it_matters_video_url),
            this._renderStory(issue.why_it_matters_html),
            this._renderActions(issue.action_steps || [])
        );
        return panel;
    },

    _renderVideoContent(videoUrl) {
        const embedUrl = getEmbedUrl(videoUrl);
        if (embedUrl) {
            const frameWrap = makeElement("div", "s_political_issue_tracker_dashboard__video");
            const frame = document.createElement("iframe");
            frame.src = embedUrl;
            frame.title = this._label("issue_overview_video", _t("Issue overview video"));
            frame.loading = "lazy";
            frame.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
            frame.referrerPolicy = "strict-origin-when-cross-origin";
            frame.allowFullscreen = true;
            frameWrap.append(frame);
            return [frameWrap];
        }

        const empty = makeElement(
            "p",
            "mb-0 s_political_issue_tracker_dashboard__empty_copy",
            videoUrl ? _t("This video link cannot be embedded here.") : _t("No video has been added for this issue.")
        );
        if (!videoUrl) {
            return [empty];
        }
        const link = makeElement(
            "a",
            "btn btn-outline-primary btn-sm mt-3",
            this._label("open_video", _t("Open video"))
        );
        link.href = videoUrl;
        return [empty, link];
    },

    _renderStoryContent(whyItMattersHtml) {
        const description = makeElement("div", "s_political_issue_tracker_dashboard__description");
        description.innerHTML = whyItMattersHtml || `<p>${_t("No issue background has been added yet.")}</p>`;
        return description;
    },

    _renderActionsContent(actionSteps) {
        const list = makeElement("div", "row g-3");
        actionSteps.forEach((step) => {
            const column = makeElement("div", "col-md-6");
            const card = makeElement("div", "s_political_issue_tracker_dashboard__action");
            const heading = makeElement("h4", "h6 mb-2", step.title);
            const body = makeElement("div", "s_political_issue_tracker_dashboard__action_body");
            body.innerHTML = step.body_html || "";
            card.append(heading, body);
            if (step.link_url && step.link_title) {
                const link = makeElement("a", "btn btn-outline-primary btn-sm mt-3", step.link_title);
                link.href = step.link_url;
                card.append(link);
            }
            column.append(card);
            list.append(column);
        });
        if (!list.children.length) {
            const empty = makeElement("div", "col-12");
            empty.append(
                makeElement(
                    "p",
                    "mb-0 s_political_issue_tracker_dashboard__empty_copy",
                    _t("No action steps are available for this issue yet.")
                )
            );
            list.append(empty);
        }
        return list;
    },

    _renderRepresentativesContent(issue) {
        const wrapper = makeElement("div");
        const list = makeElement("div", "s_political_issue_tracker_dashboard__representative_list");
        const representatives = (issue.representatives || []).filter((representative) => {
            return !this.activeStateCode || representative.state_code === this.activeStateCode;
        });
        if (!representatives.length) {
            wrapper.append(
                makeElement(
                    "p",
                    "mb-0 s_political_issue_tracker_dashboard__empty_copy",
                    this.activeStateCode
                        ? _t("No representatives are mapped for this issue in the selected state.")
                        : _t("No representatives are mapped for this issue yet.")
                )
            );
            return wrapper;
        }
        representatives.forEach((representative) => {
            list.append(this._renderRepresentativeCard(representative));
        });
        wrapper.append(list);
        return wrapper;
    },

    _renderVideoEmbed(videoUrl) {
        const wrapper = makeElement("section", "s_political_issue_tracker_dashboard__card");
        wrapper.append(
            makeElement(
                "p",
                "s_political_issue_tracker_dashboard__section_label",
                this._label("video", _t("Video"))
            )
        );
        const embedUrl = getEmbedUrl(videoUrl);

        if (embedUrl) {
            const frameWrap = makeElement("div", "s_political_issue_tracker_dashboard__video");
            const frame = document.createElement("iframe");
            frame.src = embedUrl;
            frame.title = this._label("issue_overview_video", _t("Issue overview video"));
            frame.loading = "lazy";
            frame.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
            frame.referrerPolicy = "strict-origin-when-cross-origin";
            frame.allowFullscreen = true;
            frameWrap.append(frame);
            wrapper.append(frameWrap);
            return wrapper;
        }

        const empty = makeElement(
            "p",
            "mb-0 s_political_issue_tracker_dashboard__empty_copy",
            videoUrl ? _t("This video link cannot be embedded here.") : _t("No video has been added for this issue.")
        );
        wrapper.append(empty);

        if (videoUrl) {
            const link = makeElement(
                "a",
                "btn btn-outline-primary btn-sm mt-3",
                this._label("open_video", _t("Open video"))
            );
            link.href = videoUrl;
            wrapper.append(link);
        }
        return wrapper;
    },

    _renderStory(whyItMattersHtml) {
        const wrapper = makeElement("section", "s_political_issue_tracker_dashboard__card");
        wrapper.append(
            makeElement(
                "p",
                "s_political_issue_tracker_dashboard__section_label",
                this._label("why_section", _t("Why it matters"))
            )
        );
        const description = makeElement("div", "s_political_issue_tracker_dashboard__description");
        description.innerHTML = whyItMattersHtml || `<p>${_t("No issue background has been added yet.")}</p>`;
        wrapper.append(description);
        return wrapper;
    },

    _renderActions(actionSteps) {
        const wrapper = makeElement("section", "s_political_issue_tracker_dashboard__card");
        wrapper.append(
            makeElement(
                "p",
                "s_political_issue_tracker_dashboard__section_label",
                this._label("take_action", _t("Take action"))
            )
        );
        const list = makeElement("div", "row g-3");

        actionSteps.forEach((step) => {
            const column = makeElement("div", "col-md-6");
            const card = makeElement("div", "s_political_issue_tracker_dashboard__action");
            const heading = makeElement("h4", "h6 mb-2", step.title);
            const body = makeElement("div", "s_political_issue_tracker_dashboard__action_body");
            body.innerHTML = step.body_html || "";
            card.append(heading, body);

            if (step.link_url && step.link_title) {
                const link = makeElement("a", "btn btn-outline-primary btn-sm mt-3", step.link_title);
                link.href = step.link_url;
                card.append(link);
            }

            column.append(card);
            list.append(column);
        });

        if (!list.children.length) {
            const empty = makeElement("div", "col-12");
            empty.append(
                makeElement(
                    "p",
                    "mb-0 s_political_issue_tracker_dashboard__empty_copy",
                    _t("No action steps are available for this issue yet.")
                )
            );
            list.append(empty);
        }

        wrapper.append(list);
        return wrapper;
    },

    _renderSupportMap(issue) {
        const panel = makeElement("div", "s_political_issue_tracker_dashboard__map_layout");
        panel.append(this._renderMap(issue), this._renderStateRepresentatives(issue));
        return panel;
    },

    _renderMap(issue) {
        const section = makeElement("section", "s_political_issue_tracker_dashboard__card");
        section.append(
            makeElement(
                "p",
                "s_political_issue_tracker_dashboard__section_label",
                this._label("support_by_state", _t("Support by state"))
            )
        );

        const helper = makeElement(
            "p",
            "s_political_issue_tracker_dashboard__map_help",
            this._label("select_state_filter", _t("Select a state to filter the representatives list."))
        );
        section.append(helper);

        const stateMajorities = this._getStateMajorities(issue.representatives || []);
        const map = this._renderTileMap(stateMajorities);

        const clear = makeElement("button", "btn btn-link p-0 s_political_issue_tracker_dashboard__clear");
        clear.type = "button";
        clear.textContent = this.activeStateCode
            ? this._label("clear_state_filter", _t("Clear state filter"))
            : this._label("showing_all_states", _t("Showing all states"));
        clear.disabled = !this.activeStateCode;
        clear.addEventListener("click", () => {
            this.activeStateCode = "";
            this._renderApp();
        });

        section.append(map, clear);
        return section;
    },

    _renderTileMap(stateMajorities) {
        const wrapper = makeElement("div", "s_political_issue_tracker_dashboard__us_map");
        MAP_STATES.forEach((state) => {
            const majority = stateMajorities[state.code] || "missing";
            const button = makeElement(
                "button",
                `s_political_issue_tracker_dashboard__state is-${majority}${this.activeStateCode === state.code ? " is-active" : ""}`
            );
            button.type = "button";
            button.style.gridRow = String(state.row + 1);
            button.style.gridColumn = String(state.col + 1);
            button.setAttribute(
                "aria-label",
                _t("%s: %s", state.code, STANCE_LABELS[majority] || STANCE_LABELS.unknown)
            );
            button.textContent = state.code;
            button.addEventListener("click", () => {
                this.activeStateCode = this.activeStateCode === state.code ? "" : state.code;
                this._renderApp();
            });
            wrapper.append(button);
        });
        return wrapper;
    },

    _renderStateRepresentatives(issue) {
        const section = makeElement("section", "s_political_issue_tracker_dashboard__card");
        const title = makeElement("p", "s_political_issue_tracker_dashboard__section_label");
        title.textContent = this.activeStateCode
            ? _t("Representatives in %s", this.activeStateCode)
            : this._label("all_representative_positions", _t("All representative positions"));
        section.append(title);

        const list = makeElement("div", "s_political_issue_tracker_dashboard__representative_list");
        const representatives = (issue.representatives || []).filter((representative) => {
            return !this.activeStateCode || representative.state_code === this.activeStateCode;
        });

        if (!representatives.length) {
            section.append(
                makeElement(
                    "p",
                    "mb-0 s_political_issue_tracker_dashboard__empty_copy",
                    this.activeStateCode
                        ? _t("No representatives are mapped for this issue in the selected state.")
                        : _t("No representatives are mapped for this issue yet.")
                )
            );
            return section;
        }

        representatives.forEach((representative) => {
            list.append(this._renderRepresentativeCard(representative));
        });

        section.append(list);
        return section;
    },

    _renderRepresentativeCard(representative) {
        const card = makeElement(
            "article",
            `s_political_issue_tracker_dashboard__representative is-${representative.stance}`
        );
        const heading = makeElement("div", "s_political_issue_tracker_dashboard__representative_heading");
        const nameBlock = makeElement("div");
        nameBlock.append(
            makeElement("h4", "h6 mb-1", representative.name),
            makeElement(
                "p",
                "mb-0 s_political_issue_tracker_dashboard__representative_meta",
                _t(
                    "%s, %s",
                    representative.state || _t("Unknown state"),
                    representative.district || _t("District unavailable")
                )
            )
        );
        const badge = makeElement(
            "span",
            `s_political_issue_tracker_dashboard__stance_badge is-${representative.stance}`,
            STANCE_LABELS[representative.stance] || STANCE_LABELS.unknown
        );
        heading.append(nameBlock, badge);

        const party = makeElement(
            "p",
            "s_political_issue_tracker_dashboard__representative_party",
            PARTY_LABELS[representative.party] || PARTY_LABELS.other
        );
        const quote = makeElement(
            "blockquote",
            "s_political_issue_tracker_dashboard__quote",
            representative.quote || _t("No public quote recorded.")
        );
        const attribution = makeElement(
            "p",
            "mb-0 s_political_issue_tracker_dashboard__quote_attribution",
            representative.quote_attribution || _t("Source pending")
        );

        card.append(heading, party, quote, attribution);
        return card;
    },

    _getStateMajorities(representatives) {
        const countsByState = {};
        representatives.forEach((representative) => {
            const code = representative.state_code;
            if (!code) {
                return;
            }
            if (!countsByState[code]) {
                countsByState[code] = {
                    support: 0,
                    oppose: 0,
                    unknown: 0,
                };
            }
            const stance = representative.stance in countsByState[code] ? representative.stance : "unknown";
            countsByState[code][stance] += 1;
        });

        return Object.fromEntries(
            Object.entries(countsByState).map(([code, counts]) => {
                const entries = Object.entries(counts);
                const max = Math.max(...entries.map(([, count]) => count));
                const winners = entries.filter(([, count]) => count === max && count > 0);
                return [code, winners.length === 1 ? winners[0][0] : "unknown"];
            })
        );
    },
});
