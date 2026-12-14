(function () {
  "use strict";

  var DATA = window.APP_DATA;
  var LOGIC = window.APP_LOGIC;
  var HISTORY_KEY = "selfcook_support_history_v1";

  var selected = {};
  var activeSampleId = null;
  var currentResult = null;
  var chosenRecipeId = null;
  var savedCurrent = false;
  var memoryHistory = [];

  var sampleGrid = document.getElementById("sampleGrid");
  var ingredientGroups = document.getElementById("ingredientGroups");
  var selectedList = document.getElementById("selectedList");
  var selectedEmpty = document.getElementById("selectedEmpty");
  var clearSelectedButton = document.getElementById("clearSelected");
  var calculateButton = document.getElementById("calculateButton");
  var formMessage = document.getElementById("formMessage");
  var resultsSection = document.getElementById("results");
  var resultSummary = document.getElementById("resultSummary");
  var nutrientBars = document.getElementById("nutrientBars");
  var mainSuggestion = document.getElementById("mainSuggestion");
  var alternativesWrap = document.getElementById("alternativesWrap");
  var alternatives = document.getElementById("alternatives");
  var recordMessage = document.getElementById("recordMessage");
  var historyList = document.getElementById("historyList");
  var historyEmpty = document.getElementById("historyEmpty");
  var clearHistoryButton = document.getElementById("clearHistory");

  var ingredientById = {};
  DATA.ingredients.forEach(function (ingredient) {
    ingredientById[ingredient.id] = ingredient;
  });

  function selectedIds() {
    return Object.keys(selected);
  }

  function selectedTimeMax() {
    var checked = document.querySelector('input[name="timeLimit"]:checked');
    return checked ? Number(checked.value) : 5;
  }

  function setMessage(text) {
    formMessage.textContent = text || "";
  }

  function invalidateResults(message) {
    currentResult = null;
    chosenRecipeId = null;
    savedCurrent = false;
    resultsSection.hidden = true;
    recordMessage.textContent = "";
    if (message) setMessage(message);
  }

  function renderSamples() {
    sampleGrid.innerHTML = "";
    DATA.samples.forEach(function (sample) {
      var button = document.createElement("button");
      button.type = "button";
      button.className = "sample-button";
      button.setAttribute("aria-pressed", activeSampleId === sample.id ? "true" : "false");

      var title = document.createElement("strong");
      title.textContent = sample.label;
      var description = document.createElement("small");
      description.textContent = sample.description;

      button.appendChild(title);
      button.appendChild(description);
      button.addEventListener("click", function () {
        selected = Object.assign({}, sample.items);
        activeSampleId = sample.id;
        renderSamples();
        renderIngredients();
        renderSelected();
        calculate(true);
      });

      sampleGrid.appendChild(button);
    });
  }

  function renderIngredients() {
    ingredientGroups.innerHTML = "";
    var categories = [];
    DATA.ingredients.forEach(function (ingredient) {
      if (categories.indexOf(ingredient.category) === -1) {
        categories.push(ingredient.category);
      }
    });

    categories.forEach(function (category) {
      var label = document.createElement("p");
      label.className = "category-label";
      label.textContent = category;
      ingredientGroups.appendChild(label);

      var chips = document.createElement("div");
      chips.className = "chips";

      DATA.ingredients
        .filter(function (ingredient) {
          return ingredient.category === category;
        })
        .forEach(function (ingredient) {
          var button = document.createElement("button");
          button.type = "button";
          button.className = "chip";
          button.textContent = ingredient.label;
          button.setAttribute("aria-pressed", selected[ingredient.id] ? "true" : "false");
          button.addEventListener("click", function () {
            activeSampleId = null;
            if (selected[ingredient.id]) {
              delete selected[ingredient.id];
            } else {
              selected[ingredient.id] = "normal";
            }
            renderSamples();
            renderIngredients();
            renderSelected();
            invalidateResults("");
          });
          chips.appendChild(button);
        });

      ingredientGroups.appendChild(chips);
    });
  }

  function renderSelected() {
    selectedList.innerHTML = "";
    var ids = selectedIds();
    selectedEmpty.hidden = ids.length > 0;

    ids.forEach(function (id) {
      var ingredient = ingredientById[id];
      var item = document.createElement("li");
      item.className = "selected-item";

      var name = document.createElement("strong");
      name.textContent = ingredient.label;

      var controls = document.createElement("div");
      controls.className = "selected-controls";

      var select = document.createElement("select");
      select.setAttribute("aria-label", ingredient.label + "の量");
      DATA.amounts.forEach(function (amount) {
        var option = document.createElement("option");
        option.value = amount.id;
        option.textContent = amount.label;
        if (selected[id] === amount.id) option.selected = true;
        select.appendChild(option);
      });
      select.addEventListener("change", function () {
        activeSampleId = null;
        selected[id] = select.value;
        renderSamples();
        invalidateResults("");
      });

      var remove = document.createElement("button");
      remove.type = "button";
      remove.className = "remove-button";
      remove.textContent = "×";
      remove.setAttribute("aria-label", ingredient.label + "を外す");
      remove.addEventListener("click", function () {
        activeSampleId = null;
        delete selected[id];
        renderSamples();
        renderIngredients();
        renderSelected();
        invalidateResults("");
      });

      controls.appendChild(select);
      controls.appendChild(remove);
      item.appendChild(name);
      item.appendChild(controls);
      selectedList.appendChild(item);
    });
  }

  function minutesLabel(minutes) {
    if (minutes === 0) return "すぐ食べられる";
    if (minutes <= 5) return minutes + "分";
    return minutes + "分以内";
  }

  function reasonText(item) {
    if (!item || !item.contributionLabels.length) {
      return "今の食事に合わせて、幅広く栄養を足しやすい一品です。";
    }
    return item.contributionLabels.join("と") + "が不足気味なので、それを補いやすい組み合わせです。";
  }

  function renderNutrientBars(statuses) {
    nutrientBars.innerHTML = "";
    statuses.forEach(function (status) {
      var row = document.createElement("div");

      var head = document.createElement("div");
      head.className = "nutrient-row-head";
      var name = document.createElement("span");
      name.className = "nutrient-name";
      name.textContent = status.label;
      var state = document.createElement("span");
      state.className = "nutrient-status " + status.level;
      state.textContent = status.levelLabel + "（目安" + status.pct + "%）";
      head.appendChild(name);
      head.appendChild(state);

      var bar = document.createElement("div");
      bar.className = "bar";
      bar.setAttribute("role", "img");
      bar.setAttribute("aria-label", status.label + "は目安の" + status.pct + "%で、" + status.levelLabel + "です");
      var fill = document.createElement("div");
      fill.className = "bar-fill " + status.level;
      fill.style.width = status.pct + "%";
      bar.appendChild(fill);

      row.appendChild(head);
      row.appendChild(bar);
      nutrientBars.appendChild(row);
    });
  }

  function appendMeta(recipe) {
    var list = document.createElement("ul");
    list.className = "meta-list";
    [minutesLabel(recipe.minutes), recipe.type, "材料は" + recipe.ingredients.length + "つ目安"].forEach(function (text) {
      var item = document.createElement("li");
      item.textContent = text;
      list.appendChild(item);
    });
    var ingredientItem = document.createElement("li");
    ingredientItem.textContent = recipe.ingredients.join("・");
    list.appendChild(ingredientItem);
    return list;
  }

  function appendSteps(recipe) {
    var ordered = document.createElement("ol");
    ordered.className = "steps";
    recipe.steps.forEach(function (step) {
      var item = document.createElement("li");
      item.textContent = step;
      ordered.appendChild(item);
    });
    return ordered;
  }

  function renderMainSuggestion() {
    mainSuggestion.innerHTML = "";
    recordMessage.textContent = savedCurrent ? "履歴に記録しました。" : "";

    if (currentResult.isEnough) {
      var enough = document.createElement("div");
      enough.className = "main-suggestion";

      var badge = document.createElement("span");
      badge.className = "suggestion-badge";
      badge.textContent = "今日のおすすめ";

      var heading = document.createElement("h3");
      heading.textContent = "追加なしでOK";

      var text = document.createElement("p");
      text.textContent = "主要な栄養の目安がそろっています。無理に追加せず、この食事をゆっくり楽しんでください。";

      var advice = document.createElement("p");
      advice.textContent = "次に食べるときは、色や食材の種類を少し変えるとさらに豊かになります。";

      var record = document.createElement("button");
      record.type = "button";
      record.className = "button primary";
      record.textContent = savedCurrent ? "記録済み" : "今日は追加なしで記録する";
      record.disabled = savedCurrent;
      record.addEventListener("click", function () {
        saveHistory(null);
      });

      enough.appendChild(badge);
      enough.appendChild(heading);
      enough.appendChild(text);
      enough.appendChild(advice);
      enough.appendChild(record);
      mainSuggestion.appendChild(enough);
      return;
    }

    var chosen = currentResult.recommendations.filter(function (item) {
      return item.recipe.id === chosenRecipeId;
    })[0] || currentResult.recommendations[0];

    if (!chosen) {
      var empty = document.createElement("div");
      empty.className = "main-suggestion";
      empty.innerHTML = "<h3>この時間帯で提案できる一品がありません</h3><p>時間の条件を広げて、もう一度提案を見てください。</p>";
      mainSuggestion.appendChild(empty);
      return;
    }

    chosenRecipeId = chosen.recipe.id;
    var card = document.createElement("div");
    card.className = "main-suggestion";

    var mainBadge = document.createElement("span");
    mainBadge.className = "suggestion-badge";
    mainBadge.textContent = "今日のおすすめ";

    var mainHeading = document.createElement("h3");
    mainHeading.textContent = chosen.recipe.name;

    var reason = document.createElement("p");
    reason.textContent = reasonText(chosen);

    var recordMain = document.createElement("button");
    recordMain.type = "button";
    recordMain.className = "button primary";
    recordMain.textContent = savedCurrent ? "記録済み" : "これを今日の一品にする";
    recordMain.disabled = savedCurrent;
    recordMain.addEventListener("click", function () {
      saveHistory(chosen.recipe);
    });

    card.appendChild(mainBadge);
    card.appendChild(mainHeading);
    card.appendChild(reason);
    card.appendChild(appendMeta(chosen.recipe));
    card.appendChild(appendSteps(chosen.recipe));
    card.appendChild(recordMain);

    if (!savedCurrent) {
      var noAdd = document.createElement("button");
      noAdd.type = "button";
      noAdd.className = "text-button";
      noAdd.textContent = "今日は追加なしで記録する";
      noAdd.addEventListener("click", function () {
        saveHistory(null);
      });
      card.appendChild(document.createTextNode("　"));
      card.appendChild(noAdd);
    }

    mainSuggestion.appendChild(card);
  }

  function renderAlternatives() {
    alternatives.innerHTML = "";
    var others = currentResult.recommendations.filter(function (item) {
      return item.recipe.id !== chosenRecipeId;
    }).slice(0, 3);

    alternativesWrap.hidden = currentResult.isEnough ? others.length === 0 : others.length === 0;

    others.forEach(function (item) {
      var card = document.createElement("article");
      card.className = "recipe-card";

      var heading = document.createElement("h4");
      heading.textContent = item.recipe.name;

      var reason = document.createElement("p");
      reason.textContent = reasonText(item);

      var meta = document.createElement("p");
      meta.textContent = minutesLabel(item.recipe.minutes) + " / " + item.recipe.type;

      var choose = document.createElement("button");
      choose.type = "button";
      choose.className = "button secondary small";
      choose.textContent = "これにする";
      choose.addEventListener("click", function () {
        chosenRecipeId = item.recipe.id;
        savedCurrent = false;
        renderMainSuggestion();
        renderAlternatives();
        mainSuggestion.scrollIntoView({ behavior: "smooth", block: "start" });
      });

      card.appendChild(heading);
      card.appendChild(reason);
      card.appendChild(meta);
      card.appendChild(choose);
      alternatives.appendChild(card);
    });
  }

  function renderResults(scroll) {
    var scores = currentResult.scores;
    var topDeficiencies = currentResult.deficiencies.slice(0, 2);

    resultSummary.innerHTML = "";
    var summary = document.createElement("div");
    summary.className = "summary-box";

    var firstLine = document.createElement("p");
    firstLine.innerHTML =
      "選んだ食材は <strong>" + scores.richness.ingredientCount + "種類</strong>、" +
      "色の目安は <strong>" + scores.richness.colorCount + "色</strong>です。";

    summary.appendChild(firstLine);

    if (topDeficiencies.length) {
      var secondLine = document.createElement("p");
      secondLine.textContent = "特に足すと豊かになりやすいのはこの項目です。";
      summary.appendChild(secondLine);

      var list = document.createElement("ul");
      list.className = "deficiency-list";
      topDeficiencies.forEach(function (status) {
        var item = document.createElement("li");
        item.textContent = status.label + "：" + status.advice;
        list.appendChild(item);
      });
      summary.appendChild(list);
    }

    resultSummary.appendChild(summary);
    renderNutrientBars(scores.statuses);
    resultsSection.hidden = false;
    renderMainSuggestion();
    renderAlternatives();

    if (scroll) {
      resultsSection.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function calculate(scroll) {
    if (selectedIds().length === 0) {
      setMessage("材料を1つ以上選んでください。サンプルから試すこともできます。");
      return;
    }

    setMessage("");
    savedCurrent = false;
    recordMessage.textContent = "";
    currentResult = LOGIC.recommendRecipes(selected, selectedTimeMax(), DATA);
    chosenRecipeId = currentResult.recommendations.length ? currentResult.recommendations[0].recipe.id : null;
    renderResults(scroll);
  }

  function activeSampleLabel() {
    var sample = DATA.samples.filter(function (item) {
      return item.id === activeSampleId;
    })[0];
    return sample ? sample.label : null;
  }

  function loadHistory() {
    try {
      var raw = window.localStorage.getItem(HISTORY_KEY);
      var parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      return memoryHistory.slice();
    }
  }

  function storeHistory(history) {
    memoryHistory = history.slice();
    try {
      window.localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
      return true;
    } catch (error) {
      return false;
    }
  }

  function saveHistory(recipe) {
    if (savedCurrent || !currentResult) return;

    var sample = DATA.samples.filter(function (item) {
      return item.id === activeSampleId;
    })[0];

    var entry = {
      at: new Date().toISOString(),
      sample: sample ? sample.label : null,
      ingredients: selectedIds().map(function (id) {
        return ingredientById[id].label;
      }),
      deficiencies: currentResult.deficiencies.slice(0, 2).map(function (status) {
        return status.label;
      }),
      choice: recipe ? recipe.name : "追加なし",
      minutes: recipe ? recipe.minutes : 0
    };

    var history = loadHistory();
    history.unshift(entry);
    history = history.slice(0, 20);
    var stored = storeHistory(history);
    savedCurrent = true;
    recordMessage.textContent = stored
      ? "履歴に記録しました。"
      : "履歴をこの画面に一時保存しました（ブラウザ保存が使えませんでした）。";
    renderMainSuggestion();
    renderHistory();
  }

  function renderHistory() {
    var history = loadHistory();
    historyList.innerHTML = "";
    historyEmpty.hidden = history.length > 0;

    history.forEach(function (entry) {
      var item = document.createElement("li");
      item.className = "history-item";

      var time = document.createElement("time");
      time.dateTime = entry.at;
      time.textContent = new Date(entry.at).toLocaleString("ja-JP");

      var choice = document.createElement("strong");
      choice.textContent = entry.choice;

      var detail = document.createElement("span");
      var parts = [];
      if (entry.sample) parts.push(entry.sample);
      if (entry.ingredients && entry.ingredients.length) parts.push(entry.ingredients.join("・"));
      if (entry.deficiencies && entry.deficiencies.length) {
        parts.push("不足しがち: " + entry.deficiencies.join("・"));
      }
      detail.textContent = parts.join(" / ");

      item.appendChild(time);
      item.appendChild(choice);
      item.appendChild(detail);
      historyList.appendChild(item);
    });
  }

  clearSelectedButton.addEventListener("click", function () {
    selected = {};
    activeSampleId = null;
    renderSamples();
    renderIngredients();
    renderSelected();
    invalidateResults("材料を選び直せます。");
  });

  calculateButton.addEventListener("click", function () {
    calculate(true);
  });

  document.querySelectorAll('input[name="timeLimit"]').forEach(function (radio) {
    radio.addEventListener("change", function () {
      if (currentResult && selectedIds().length) {
        calculate(false);
      }
    });
  });

  clearHistoryButton.addEventListener("click", function () {
    if (!window.confirm("履歴をすべて消しますか？")) return;
    storeHistory([]);
    renderHistory();
  });

  renderSamples();
  renderIngredients();
  renderSelected();
  renderHistory();
})();
