//! Replay picker: the past dye jobs the model was scored on, each a click away from a
//! technician-vs-Color-Brain comparison.

use dioxus::prelude::*;

use crate::api::{ComparisonStats, ReplayJob};
use crate::components::TrackRecord;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum ReplayFilter {
    All,
    Wins,
    Losses,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
struct ReplayCounts {
    all: usize,
    wins: usize,
    losses: usize,
}

fn count_replay_jobs(jobs: &[ReplayJob]) -> ReplayCounts {
    let mut wins = 0;
    let mut losses = 0;
    for job in jobs {
        match job.win {
            Some(true) => wins += 1,
            Some(false) => losses += 1,
            None => {}
        }
    }
    ReplayCounts {
        all: jobs.len(),
        wins,
        losses,
    }
}

fn filter_replay_jobs(jobs: &[ReplayJob], filter: ReplayFilter) -> Vec<ReplayJob> {
    jobs.iter()
        .filter(|job| match filter {
            ReplayFilter::All => true,
            ReplayFilter::Wins => job.win == Some(true),
            ReplayFilter::Losses => job.win == Some(false),
        })
        .cloned()
        .collect()
}

/// A single selectable job row: its batch id and program, plus a compact win/loss badge. Clicking
/// emits the `row_id` so the parent can fetch and show the full comparison. Kept private, like
/// `Field` in the target form.
#[component]
fn ReplayRow(job: ReplayJob, selected: bool, on_select: EventHandler<String>) -> Element {
    let row_id = job.row_id.clone();
    let row_class = if selected {
        "replay-list__row replay-list__row--selected"
    } else {
        "replay-list__row"
    };
    // The badge reads the outcome at a glance; `None` means Color Brain had no comparable history.
    let (badge_mod, badge_text) = match job.win {
        Some(true) => ("win", "WIN"),
        Some(false) => ("loss", "LOSS"),
        None => ("abstain", "—"),
    };

    rsx! {
        button {
            r#type: "button",
            class: "{row_class}",
            onclick: move |_| on_select.call(row_id.clone()),
            div { class: "replay-list__meta",
                span { class: "replay-list__id", "{job.row_id}" }
                span { class: "replay-list__sub", "{job.substrate} · {job.dye_prog}" }
            }
            span { class: "win-badge win-badge--{badge_mod}", "{badge_text}" }
        }
    }
}

/// The curated list of past jobs Color Brain recommended on. `stats` is the backtest headline
/// shown above the list; `selected` is the currently open job (for highlighting); `on_select`
/// fires with the chosen `row_id`.
#[component]
pub fn HistoryPicker(
    jobs: Vec<ReplayJob>,
    stats: Option<ComparisonStats>,
    selected: Option<String>,
    on_select: EventHandler<String>,
) -> Element {
    let mut active_filter = use_signal(|| ReplayFilter::All);
    let counts = count_replay_jobs(&jobs);
    let current_filter = active_filter();
    let filtered_jobs = filter_replay_jobs(&jobs, current_filter);

    rsx! {
        section { class: "panel",
            h2 { class: "panel__title", "How Color Brain compares" }
            if let Some(stats) = stats {
                TrackRecord { stats }
            }
            p { class: "replay-hint",
                "Pick a past job below to see the head-to-head against the technician."
            }
            if jobs.is_empty() {
                p { class: "evidence__empty", "No recommended past jobs are available to replay." }
            } else {
                div {
                    class: "replay-filters",
                    role: "group",
                    aria_label: "Filter past jobs by outcome",
                    button {
                        r#type: "button",
                        class: if current_filter == ReplayFilter::All {
                            "replay-filter replay-filter--active"
                        } else {
                            "replay-filter"
                        },
                        aria_pressed: current_filter == ReplayFilter::All,
                        onclick: move |_| active_filter.set(ReplayFilter::All),
                        "All ({counts.all})"
                    }
                    button {
                        r#type: "button",
                        class: if current_filter == ReplayFilter::Wins {
                            "replay-filter replay-filter--wins replay-filter--active"
                        } else {
                            "replay-filter replay-filter--wins"
                        },
                        aria_pressed: current_filter == ReplayFilter::Wins,
                        onclick: move |_| active_filter.set(ReplayFilter::Wins),
                        "Wins ({counts.wins})"
                    }
                    button {
                        r#type: "button",
                        class: if current_filter == ReplayFilter::Losses {
                            "replay-filter replay-filter--losses replay-filter--active"
                        } else {
                            "replay-filter replay-filter--losses"
                        },
                        aria_pressed: current_filter == ReplayFilter::Losses,
                        onclick: move |_| active_filter.set(ReplayFilter::Losses),
                        "Losses ({counts.losses})"
                    }
                }
                if filtered_jobs.is_empty() {
                    p { class: "evidence__empty", "No past jobs match this filter." }
                } else {
                    div { class: "replay-list",
                        for job in filtered_jobs {
                            ReplayRow {
                                key: "{job.row_id}",
                                selected: selected.as_deref() == Some(job.row_id.as_str()),
                                job,
                                on_select,
                            }
                        }
                    }
                }
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::{count_replay_jobs, filter_replay_jobs, ReplayCounts, ReplayFilter};
    use crate::api::ReplayJob;

    fn sample_job(row_id: &str, win: Option<bool>) -> ReplayJob {
        ReplayJob {
            row_id: row_id.to_string(),
            substrate: "Cotton".to_string(),
            dye_prog: "10".to_string(),
            technician_delta_e: Some(2.5),
            color_brain_delta_e: Some(1.1),
            improvement: Some(1.4),
            win,
            recommendation_action: "recommend".to_string(),
        }
    }

    #[test]
    fn counts_all_wins_and_losses_including_abstentions() {
        let jobs = vec![
            sample_job("B1", Some(true)),
            sample_job("B2", Some(false)),
            sample_job("B3", Some(true)),
            sample_job("B4", None),
        ];

        assert_eq!(
            count_replay_jobs(&jobs),
            ReplayCounts {
                all: 4,
                wins: 2,
                losses: 1,
            }
        );
    }

    #[test]
    fn filters_jobs_by_all_wins_and_losses() {
        let jobs = vec![
            sample_job("B1", Some(true)),
            sample_job("B2", Some(false)),
            sample_job("B3", Some(true)),
            sample_job("B4", None),
        ];

        let all_ids: Vec<_> = filter_replay_jobs(&jobs, ReplayFilter::All)
            .into_iter()
            .map(|j| j.row_id)
            .collect();
        let win_ids: Vec<_> = filter_replay_jobs(&jobs, ReplayFilter::Wins)
            .into_iter()
            .map(|j| j.row_id)
            .collect();
        let loss_ids: Vec<_> = filter_replay_jobs(&jobs, ReplayFilter::Losses)
            .into_iter()
            .map(|j| j.row_id)
            .collect();

        assert_eq!(all_ids, vec!["B1", "B2", "B3", "B4"]);
        assert_eq!(win_ids, vec!["B1", "B3"]);
        assert_eq!(loss_ids, vec!["B2"]);
    }

    #[test]
    fn filter_returns_empty_when_no_jobs_match() {
        let jobs = vec![sample_job("B1", Some(true)), sample_job("B2", Some(true))];
        assert!(filter_replay_jobs(&jobs, ReplayFilter::Losses).is_empty());
    }
}
