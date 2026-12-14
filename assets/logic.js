(function (global) {
  "use strict";

  function amountFactor(amountId, data) {
    var found = data.amounts.filter(function (amount) {
      return amount.id === amountId;
    })[0];
    return found ? found.factor : 1;
  }

  function ingredientById(data) {
    var map = {};
    data.ingredients.forEach(function (ingredient) {
      map[ingredient.id] = ingredient;
    });
    return map;
  }

  // 選択形式は { egg: "normal" } でも [{ id: "egg", amount: "normal" }] でも受け付ける。
  // Phase 2 で写真AIの結果を接続するときも同じ形式に寄せる。
  function normalizeSelected(selected, data) {
    var valid = ingredientById(data);
    var result = [];
    var seen = {};

    function push(id, amount) {
      if (!valid[id] || seen[id]) return;
      seen[id] = true;
      result.push({
        id: id,
        amount: amount || "normal",
        ingredient: valid[id],
        factor: amountFactor(amount || "normal", data)
      });
    }

    if (Array.isArray(selected)) {
      selected.forEach(function (item) {
        if (!item) return;
        if (typeof item === "string") push(item, "normal");
        else push(item.id, item.amount);
      });
    } else if (selected && typeof selected === "object") {
      Object.keys(selected).forEach(function (id) {
        push(id, selected[id]);
      });
    }

    return result;
  }

  function computeScores(selected, data) {
    var items = normalizeSelected(selected, data);
    var totals = {};

    data.nutrients.forEach(function (nutrient) {
      totals[nutrient.id] = 0;
    });

    items.forEach(function (item) {
      data.nutrients.forEach(function (nutrient) {
        totals[nutrient.id] += (item.ingredient.points[nutrient.id] || 0) * item.factor;
      });
    });

    var statuses = data.nutrients.map(function (nutrient) {
      var total = totals[nutrient.id] || 0;
      var rawPct = nutrient.target > 0 ? (total / nutrient.target) * 100 : 100;
      var pct = Math.min(100, Math.round(rawPct));
      var severity = 0;
      var level = "good";
      var levelLabel = "よく摂れている";

      if (rawPct < 45) {
        severity = 2;
        level = "low";
        levelLabel = "不足気味";
      } else if (rawPct < 75) {
        severity = 1;
        level = "mid";
        levelLabel = "あと少し";
      }

      return {
        id: nutrient.id,
        label: nutrient.label,
        advice: nutrient.advice,
        target: nutrient.target,
        total: Math.round(total * 10) / 10,
        pct: pct,
        rawPct: rawPct,
        severity: severity,
        level: level,
        levelLabel: levelLabel
      };
    });

    var colors = {};
    items.forEach(function (item) {
      colors[item.ingredient.color] = true;
    });

    return {
      items: items,
      totals: totals,
      statuses: statuses,
      richness: {
        ingredientCount: items.length,
        colorCount: Object.keys(colors).length,
        colors: Object.keys(colors)
      }
    };
  }

  function getDeficiencies(statuses) {
    return statuses
      .filter(function (status) {
        return status.severity > 0;
      })
      .sort(function (a, b) {
        if (b.severity !== a.severity) return b.severity - a.severity;
        return a.rawPct - b.rawPct;
      });
  }

  function scoreRecipe(recipe, statuses, timeMax) {
    if (recipe.minutes > timeMax) return null;

    var byId = {};
    statuses.forEach(function (status) {
      byId[status.id] = status;
    });

    var score = 0;
    var contributions = [];

    statuses.forEach(function (status) {
      var points = recipe.points[status.id] || 0;
      if (status.severity === 2) {
        score += points * 3;
      } else if (status.severity === 1) {
        score += points * 1.5;
      } else {
        // 不足でない項目も、食事を豊かにする方向に小さく加点する。
        score += points * 0.1;
      }

      if (status.severity > 0 && points >= 1) {
        contributions.push({
          id: status.id,
          label: status.label,
          points: points,
          weight: status.severity === 2 ? 3 : 1.5
        });
      }
    });

    // 簡単さと材料の少なさを優先する。
    score -= recipe.minutes * 0.12;
    score -= recipe.ingredients.length * 0.35;

    contributions.sort(function (a, b) {
      return b.points * b.weight - a.points * a.weight;
    });

    return {
      recipe: recipe,
      score: Math.round(score * 100) / 100,
      contributionLabels: contributions.slice(0, 2).map(function (item) {
        return item.label;
      })
    };
  }

  function recommendRecipes(selected, timeMax, data) {
    var scores = computeScores(selected, data);
    var deficiencies = getDeficiencies(scores.statuses);

    var recommendations = data.recipes
      .map(function (recipe) {
        return scoreRecipe(recipe, scores.statuses, timeMax);
      })
      .filter(function (item) {
        return item && item.score > 0;
      })
      .sort(function (a, b) {
        if (b.score !== a.score) return b.score - a.score;
        if (a.recipe.minutes !== b.recipe.minutes) return a.recipe.minutes - b.recipe.minutes;
        if (a.recipe.ingredients.length !== b.recipe.ingredients.length) {
          return a.recipe.ingredients.length - b.recipe.ingredients.length;
        }
        return a.recipe.name.localeCompare(b.recipe.name, "ja");
      });

    return {
      scores: scores,
      deficiencies: deficiencies,
      recommendations: recommendations,
      isEnough: deficiencies.length === 0
    };
  }

  var api = {
    amountFactor: amountFactor,
    normalizeSelected: normalizeSelected,
    computeScores: computeScores,
    getDeficiencies: getDeficiencies,
    scoreRecipe: scoreRecipe,
    recommendRecipes: recommendRecipes
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    global.APP_LOGIC = api;
  }
})(typeof window !== "undefined" ? window : globalThis);
