import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const data = require("../assets/data.js");
const logic = require("../assets/logic.js");

const ingredientIds = new Set(data.ingredients.map((item) => item.id));
const nutrientIds = new Set(data.nutrients.map((item) => item.id));

// サンプルとレシピの参照先が存在すること
for (const sample of data.samples) {
  for (const id of Object.keys(sample.items)) {
    assert.ok(ingredientIds.has(id), `sample ${sample.id} has unknown ingredient ${id}`);
  }
}

for (const recipe of data.recipes) {
  assert.ok(recipe.name, "recipe must have a name");
  assert.ok(Array.isArray(recipe.ingredients) && recipe.ingredients.length > 0, `${recipe.id} needs ingredients`);
  assert.ok(Array.isArray(recipe.steps) && recipe.steps.length > 0, `${recipe.id} needs steps`);
  assert.ok(Number.isFinite(recipe.minutes) && recipe.minutes >= 0, `${recipe.id} needs minutes`);
  for (const nutrientId of Object.keys(recipe.points)) {
    assert.ok(nutrientIds.has(nutrientId), `${recipe.id} has unknown nutrient ${nutrientId}`);
  }
}

// ラーメンだけのサンプルでは野菜・食物繊維とビタミンCが不足気味になる
const ramen = logic.recommendRecipes({ noodles: "large" }, 5, data);
const ramenLabels = ramen.deficiencies.map((item) => item.label);
assert.ok(ramenLabels.includes("野菜・食物繊維"), `ramen deficiencies: ${ramenLabels.join(", ")}`);
assert.ok(ramenLabels.includes("ビタミンC"), `ramen deficiencies: ${ramenLabels.join(", ")}`);
assert.ok(ramen.recommendations.length > 0, "ramen should have suggestions");
assert.ok(
  ramen.recommendations.every((item) => item.recipe.minutes <= 5),
  "recommendations must respect the 5-minute limit"
);

// 0分条件では、そのまま食べられる／買える候補だけになる
const instant = logic.recommendRecipes({ rice: "normal" }, 0, data);
assert.ok(instant.recommendations.length > 0, "0-minute condition should still suggest something");
assert.ok(
  instant.recommendations.every((item) => item.recipe.minutes === 0),
  "0-minute recommendations must all be immediate"
);

// すべての材料を普通で選ぶと、主要項目はそろう想定
const everything = Object.fromEntries(data.ingredients.map((item) => [item.id, "normal"]));
const rich = logic.computeScores(everything, data);
assert.ok(
  rich.statuses.every((status) => status.level === "good"),
  `rich meal should be enough: ${rich.statuses.map((s) => `${s.label}=${s.pct}%`).join(", ")}`
);
assert.equal(logic.recommendRecipes(everything, 5, data).isEnough, true);

// 量感「多め」は「普通」より栄養ポイントが増える
const normalEgg = logic.computeScores({ egg: "normal" }, data).totals.protein;
const largeEgg = logic.computeScores({ egg: "large" }, data).totals.protein;
assert.ok(largeEgg > normalEgg, "large amount should score higher than normal");

console.log("logic tests passed");
