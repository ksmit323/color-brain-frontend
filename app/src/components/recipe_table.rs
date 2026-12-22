//! The recommended recipe: dye amounts in the model's stable column order.

use std::collections::HashMap;

use dioxus::prelude::*;

use crate::api::RecipeUnit;

const DEFAULT_BASIS_NOTE: &str =
    "Amounts use the dosing basis recorded by the source production system.";

fn amount_column_header(recipe_unit: Option<RecipeUnit>) -> &'static str {
    match recipe_unit {
        Some(RecipeUnit::Grams) => "Amount (g)",
        Some(RecipeUnit::PercentOwf) => "Concentration (% OWF)",
        Some(RecipeUnit::Recorded) | None => "Recorded amount",
    }
}

fn recipe_basis_note(
    recipe_unit: Option<RecipeUnit>,
    recipe_basis_yarn_weight_kg: Option<f64>,
) -> String {
    match (recipe_unit, recipe_basis_yarn_weight_kg) {
        (Some(RecipeUnit::Grams), Some(weight)) => format!("Scaled to {weight:.2} kg batch weight."),
        (Some(RecipeUnit::PercentOwf), _) => {
            "Normalized concentration (% OWF). Enter yarn weight to scale to batch grams."
                .to_string()
        }
        _ => DEFAULT_BASIS_NOTE.to_string(),
    }
}

/// List the dyes the recipe actually doses. Rows are taken in `columns` order (metadata's
/// `recipe_columns`) so ordering is stable across requests, but the many dyes left at zero are
/// dropped — a recipe is the dyes in the mix, not the full inventory.
#[component]
pub fn RecipeTable(
    columns: Vec<String>,
    recipe: HashMap<String, f64>,
    recipe_unit: Option<RecipeUnit>,
    recipe_basis_yarn_weight_kg: Option<f64>,
) -> Element {
    let rows: Vec<(String, f64)> = columns
        .into_iter()
        .filter_map(|dye| {
            let amount = recipe.get(&dye).copied().unwrap_or(0.0);
            (amount != 0.0).then_some((dye, amount))
        })
        .collect();
    let amount_header = amount_column_header(recipe_unit);
    let basis_note = recipe_basis_note(recipe_unit, recipe_basis_yarn_weight_kg);

    rsx! {
        section { class: "panel panel--recipe",
            div { class: "panel__heading",
                div {
                    p { class: "panel__eyebrow", "Action" }
                    h2 { class: "panel__title panel__title--primary", "Recommended recipe" }
                }
                if !rows.is_empty() {
                    span { class: "recipe__count", "{rows.len()} dyes" }
                }
            }
            if rows.is_empty() {
                p { class: "evidence__empty", "No dye amounts were returned for this job." }
            } else {
                p { class: "recipe__intro",
                    "Use the proven dye combination below as the starting formula for this job."
                }
                table { class: "recipe__table",
                    thead {
                        tr {
                            th { scope: "col", "Dye" }
                            th { scope: "col", "{amount_header}" }
                        }
                    }
                    tbody {
                        for (dye, amount) in rows {
                            tr { key: "{dye}",
                                td { class: "recipe__dye", "{dye}" }
                                td { class: "recipe__amount", "{amount:.3}" }
                            }
                        }
                    }
                }
                p { class: "recipe__basis", "{basis_note}" }
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::{amount_column_header, recipe_basis_note};
    use crate::api::RecipeUnit;

    #[test]
    fn column_header_reflects_recipe_unit() {
        assert_eq!(amount_column_header(Some(RecipeUnit::Grams)), "Amount (g)");
        assert_eq!(
            amount_column_header(Some(RecipeUnit::PercentOwf)),
            "Concentration (% OWF)"
        );
        assert_eq!(
            amount_column_header(Some(RecipeUnit::Recorded)),
            "Recorded amount"
        );
        assert_eq!(amount_column_header(None), "Recorded amount");
    }

    #[test]
    fn basis_note_reflects_gram_scaling_owf_and_fallback() {
        assert_eq!(
            recipe_basis_note(Some(RecipeUnit::Grams), Some(250.0)),
            "Scaled to 250.00 kg batch weight."
        );
        assert_eq!(
            recipe_basis_note(Some(RecipeUnit::Grams), Some(12.5)),
            "Scaled to 12.50 kg batch weight."
        );
        assert_eq!(
            recipe_basis_note(Some(RecipeUnit::Grams), None),
            "Amounts use the dosing basis recorded by the source production system."
        );
        assert_eq!(
            recipe_basis_note(Some(RecipeUnit::PercentOwf), None),
            "Normalized concentration (% OWF). Enter yarn weight to scale to batch grams."
        );
        assert_eq!(
            recipe_basis_note(Some(RecipeUnit::PercentOwf), Some(250.0)),
            "Normalized concentration (% OWF). Enter yarn weight to scale to batch grams."
        );
        assert_eq!(
            recipe_basis_note(Some(RecipeUnit::Recorded), Some(250.0)),
            "Amounts use the dosing basis recorded by the source production system."
        );
        assert_eq!(
            recipe_basis_note(None, None),
            "Amounts use the dosing basis recorded by the source production system."
        );
    }
}
