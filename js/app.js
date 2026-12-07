(function () {
  "use strict";

  var Plan = window.HubPlan;
  var STORAGE_KEY = "hamada_hub_v1";
  var URL_KEY = "hub_supabase_url";
  var ANON_KEY = "hub_supabase_key";
  var LEGACY_NOTES = "hamada_transformation_notes";
  var META_FOOD = "__hub__";

  var state = loadState();
  var selectedDate = Plan.todayIso();
  var trainingDay = 0;
  try {
    var savedDay = Number(sessionStorage.getItem("hub_training_day"));
    if (isFinite(savedDay) && savedDay >= 0 && savedDay <= 4) trainingDay = savedDay;
  } catch (err) {}
  var saveTimer = null;
  var syncTimer = null;
  var client = null;
  var session = null;
  var syncNote = "Saved on this phone";

  function emptyState() {
    return {
      days: {},
      targetsByWeek: {},
      decisions: {},
      notes: "",
      updatedAt: new Date().toISOString()
    };
  }

  function loadState() {
    var next = emptyState();
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        var days = parsed.days || {};
        Object.keys(days).forEach(function (date) {
          days[date] = normalizeDay(days[date], date);
        });
        next.days = days;
        next.targetsByWeek = parsed.targetsByWeek || {};
        next.decisions = parsed.decisions || {};
        next.notes = parsed.notes || "";
        next.updatedAt = parsed.updatedAt || next.updatedAt;
      }
    } catch (err) {
      next = emptyState();
    }
    if (!next.notes) {
      var legacy = localStorage.getItem(LEGACY_NOTES);
      if (legacy) next.notes = legacy;
    }
    return next;
  }

  function saveLocal() {
    state.updatedAt = new Date().toISOString();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    setStatus(syncNote);
  }

  function scheduleSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      saveLocal();
      scheduleSync();
    }, 400);
  }

  function scheduleSync() {
    clearTimeout(syncTimer);
    syncTimer = setTimeout(function () {
      syncNow(false);
    }, 1200);
  }

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function num(value, digits) {
    if (value == null || !isFinite(value)) return "—";
    return Number(value).toLocaleString(undefined, {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits
    });
  }

  function setStatus(text) {
    var el = document.getElementById("save-status");
    if (el) el.textContent = text;
  }

  function parseWeight(raw) {
    if (raw === "" || raw == null) return null;
    var n = Number(raw);
    if (!isFinite(n) || n < 40 || n > 250) return null;
    return Math.round(n * 10) / 10;
  }

  function blankDay(date) {
    return {
      date: date,
      weightKg: null,
      dayType: "",
      lift: "",
      intervals: false,
      foods: [],
      mealsDone: {},
      note: "",
      updatedAt: new Date().toISOString()
    };
  }

  function normalizeDay(day, date) {
    var base = blankDay(date || (day && day.date) || "");
    if (!day || typeof day !== "object") return base;
    var parsed = splitStoredFoods(day.foods || []);
    return {
      date: day.date || base.date,
      weightKg: day.weightKg == null ? null : day.weightKg,
      dayType: day.dayType || "",
      lift: day.lift || "",
      intervals: !!day.intervals,
      foods: parsed.foods,
      mealsDone: day.mealsDone && typeof day.mealsDone === "object"
        ? Object.assign({}, day.mealsDone)
        : parsed.mealsDone,
      note: day.note || "",
      updatedAt: day.updatedAt || base.updatedAt
    };
  }

  function dayRecord(date) {
    var day = state.days[date];
    if (!day) return blankDay(date);
    if (!day.mealsDone || typeof day.mealsDone !== "object") {
      day = normalizeDay(day, date);
      state.days[date] = day;
    }
    return day;
  }

  function splitStoredFoods(foods) {
    var mealsDone = {};
    var lines = [];
    (foods || []).forEach(function (line) {
      if (line && line.food === META_FOOD) {
        if (line.mealsDone && typeof line.mealsDone === "object") {
          mealsDone = Object.assign({}, line.mealsDone);
        }
        return;
      }
      lines.push(line);
    });
    return { foods: lines, mealsDone: mealsDone };
  }

  function foodsForStorage(day) {
    var foods = (day.foods || []).filter(function (line) {
      return !line || line.food !== META_FOOD;
    }).map(function (line) {
      return { meal: line.meal, food: line.food, amount: line.amount };
    });
    var done = day.mealsDone || {};
    var keys = Object.keys(done).filter(function (meal) { return done[meal]; });
    if (keys.length) {
      var payload = {};
      keys.forEach(function (meal) { payload[meal] = true; });
      foods.push({ meal: "", food: META_FOOD, amount: 0, mealsDone: payload });
    }
    return foods;
  }

  function mealIsCheckable(meal) {
    return meal && meal !== "Extra" && meal !== "With Meal 1";
  }

  function plannedMealAmounts(dayType, meal) {
    var map = {};
    if (!dayType || !Plan.MENUS[dayType]) return map;
    Plan.MENUS[dayType].forEach(function (line) {
      if (line.meal !== meal) return;
      map[line.food] = line.amount;
    });
    return map;
  }

  function applyMealPlanned(foods, dayType, meal) {
    var planned = plannedMealAmounts(dayType, meal);
    return (foods || []).map(function (line) {
      var next = { meal: line.meal, food: line.food, amount: line.amount };
      if (next.meal === meal && planned[next.food] != null) next.amount = planned[next.food];
      return next;
    });
  }

  function writeDay(day) {
    day.updatedAt = new Date().toISOString();
    state.days[day.date] = day;
    scheduleSave();
  }

  function activeTargets(date) {
    return Plan.targetsForDate(state.targetsByWeek, date || selectedDate);
  }

  function latestWeight() {
    var best = null;
    Object.keys(state.days).sort().forEach(function (date) {
      var day = state.days[date];
      if (day && typeof day.weightKg === "number") best = day.weightKg;
    });
    return best;
  }

  function switchTab(tabId) {
    document.querySelectorAll(".tab-content").forEach(function (node) {
      node.classList.toggle("active", node.id === tabId);
    });
    document.querySelectorAll(".tab-btn").forEach(function (node) {
      node.classList.toggle("active", node.getAttribute("data-tab") === tabId);
    });
    if (tabId === "week") renderWeek();
    if (tabId === "plan") renderPlan();
    if (tabId === "today") renderToday();
    if (tabId === "training") renderTraining();
  }

  function foodRows(day) {
    var groups = [];
    var index = {};
    var mealsDone = day.mealsDone || {};
    (day.foods || []).forEach(function (line, i) {
      if (line.food === "vitaminD" || line.food === "omega3" || line.food === META_FOOD) return;
      if (index[line.meal] == null) {
        index[line.meal] = groups.length;
        groups.push({ meal: line.meal, lines: [] });
      }
      groups[index[line.meal]].lines.push({ line: line, index: i });
    });
    return groups.map(function (group) {
      var done = !!mealsDone[group.meal];
      var checkable = mealIsCheckable(group.meal);
      var head = checkable
        ? '<div class="meal-head"><h4>' + esc(group.meal) + "</h4>" +
            '<label class="meal-done"><input type="checkbox" data-meal-done="' + esc(group.meal) + '"' +
            (done ? " checked" : "") + "> Ate as planned</label></div>"
        : "<h4>" + esc(group.meal) + "</h4>";
      var rows = group.lines.map(function (item) {
        var food = Plan.FOODS[item.line.food];
        if (!food) return "";
        var extra = item.line.meal === "Extra";
        return (
          '<div class="food-row">' +
            '<label for="food-' + item.index + '">' + esc(food.label) +
              '<span>' + esc(food.unit) + (food.hint ? " · " + esc(food.hint) : "") + "</span>" +
            "</label>" +
            '<input id="food-' + item.index + '" type="number" min="0" step="1" inputmode="decimal" data-index="' + item.index + '" value="' + esc(item.line.amount) + '"' +
              (done ? " disabled" : "") + ">" +
            (extra ? '<button type="button" class="text-btn" data-remove="' + item.index + '">Remove</button>' : "") +
          "</div>"
        );
      }).join("");
      return '<div class="meal-item-box' + (done ? " done" : "") + '">' + head + rows + "</div>";
    }).join("");
  }

  function addFoodOptions() {
    return Object.keys(Plan.FOODS).map(function (id) {
      var food = Plan.FOODS[id];
      return '<option value="' + esc(id) + '">' + esc(food.label) + "</option>";
    }).join("");
  }

  function macroCards(eaten, target) {
    var rows = [
      ["kcal", "Calories", 0],
      ["p", "Protein", 0],
      ["c", "Carbs", 0],
      ["f", "Fat", 0]
    ];
    return '<div class="macro-grid">' + rows.map(function (row) {
      var key = row[0];
      var have = eaten[key];
      var goal = target ? target[key] : null;
      var width = goal ? Math.min(100, Math.round((have / goal) * 100)) : 0;
      return (
        '<div class="macro-card">' +
          "<span>" + row[1] + "</span>" +
          "<strong>" + num(have, row[2]) + (key === "kcal" ? "" : " g") + "</strong>" +
          "<small>" + (goal == null ? "Pick a day type" : "Target " + num(goal, 0) + (key === "kcal" ? "" : " g")) + "</small>" +
          '<div class="bar"><span style="width:' + width + '%"></span></div>' +
        "</div>"
      );
    }).join("") + "</div>";
  }

  function weekShape(weekStart) {
    var counts = { lower: 0, lifting: 0, high: 0 };
    Plan.weekDates(weekStart).forEach(function (date) {
      var day = state.days[date];
      if (day && counts[day.dayType] != null) counts[day.dayType] += 1;
    });
    return counts;
  }

  function thisWeekWeighProgress() {
    var weekStart = Plan.mondayOf(Plan.todayIso());
    return Plan.weekAverage(state.days, weekStart);
  }

  function renderHeader() {
    var weight = latestWeight();
    var line = document.getElementById("header-line");
    if (!line) return;
    var text = "Start 91 kg · goal 80 kg";
    if (weight != null) {
      text += " · latest " + num(weight, 1) + " kg · " + num(weight - 80, 1) + " kg to go";
    }
    var progress = thisWeekWeighProgress();
    text += " · " + progress.count + " of " + Plan.MIN_WEIGH_INS + " weigh-ins";
    line.textContent = text;
  }

  function weekReadinessCard() {
    var today = Plan.todayIso();
    var thisStart = Plan.mondayOf(today);
    var prevStart = Plan.addDays(thisStart, -7);
    var thisWeek = Plan.weekAverage(state.days, thisStart);
    var prevWeek = Plan.weekAverage(state.days, prevStart);
    var need = Plan.MIN_WEIGH_INS;
    var avgText = thisWeek.avg == null ? "no average yet" : "avg " + num(thisWeek.avg, 2) + " kg";
    var thisLine = thisWeek.count + " of " + need + " weigh-ins · " + avgText;
    var prevLine;
    if (prevWeek.count === 0) {
      prevLine = "Previous week: no weigh-ins yet.";
    } else if (prevWeek.enough) {
      prevLine = "Previous week: " + prevWeek.count + " of " + need + " · avg " + num(prevWeek.avg, 2) + " kg.";
    } else {
      prevLine = "Previous week: " + prevWeek.count + " of " + need + " (need " + (need - prevWeek.count) + " more).";
    }
    var readyHint;
    if (thisWeek.enough && prevWeek.enough) {
      readyHint = "Both weeks have enough weigh-ins for a Sunday proposal.";
    } else if (!thisWeek.enough && !prevWeek.enough) {
      readyHint = "A proposal needs " + need + " weigh-ins in each of two weeks.";
    } else if (!thisWeek.enough) {
      readyHint = "Need " + (need - thisWeek.count) + " more weigh-in" + (need - thisWeek.count === 1 ? "" : "s") + " this week.";
    } else {
      readyHint = "This week is ready. Previous week still needs " + (need - prevWeek.count) + " more.";
    }
    return '<div class="card"><h3>This week\'s weigh-ins</h3>' +
      '<p class="week-progress"><strong>' + esc(thisLine) + "</strong></p>" +
      '<p class="muted">' + esc(prevLine) + " " + esc(readyHint) + "</p></div>";
  }

  var SUPPLEMENTS = [
    { id: "log-creatine", food: "creatine", amount: 5, label: "Creatine monohydrate, 5 g, with Meal 1" },
    { id: "log-vitaminD", food: "vitaminD", amount: 1, label: "Vitamin D, 1,000–2,000 IU, with Meal 1" },
    { id: "log-omega3", food: "omega3", amount: 1, label: "Omega-3, about 1 g EPA+DHA, with Meal 1" }
  ];

  function supplementOn(foods, item) {
    return (foods || []).some(function (line) {
      return line.food === item.food && Number(line.amount) >= item.amount;
    });
  }

  function setSupplement(foods, item, on) {
    var next = (foods || []).map(function (line) {
      return { meal: line.meal, food: line.food, amount: line.amount };
    });
    var found = false;
    next.forEach(function (line) {
      if (line.food !== item.food) return;
      line.amount = on ? item.amount : 0;
      line.meal = "With Meal 1";
      found = true;
    });
    if (!found && on) next.push({ meal: "With Meal 1", food: item.food, amount: item.amount });
    return next;
  }

  function applySupplements(foods) {
    var next = foods || [];
    SUPPLEMENTS.forEach(function (item) {
      var box = document.getElementById(item.id);
      if (box) next = setSupplement(next, item, box.checked);
    });
    return next;
  }

  function supplementCard(day) {
    var boxes = SUPPLEMENTS.map(function (item) {
      var on = supplementOn(day.foods, item);
      return '<label class="check"><input id="' + item.id + '" type="checkbox"' + (on ? " checked" : "") + "> " + esc(item.label) + "</label>";
    }).join("");
    return '<div class="card"><h3>Supplements</h3>' + boxes +
      "<p class=\"muted\">Take all three with Meal 1. Stir the creatine into the almond milk or into water. Vitamin D and omega-3 need the fat in that meal. One dose each. Vitamin C is already in the vegetables, berries, and banana.</p></div>";
  }

  function renderToday() {
    var day = dayRecord(selectedDate);
    (day.foods || []).forEach(function (line) {
      if (line.food === "creatine") line.meal = "With Meal 1";
    });
    var host = document.getElementById("today");
    var weekStart = Plan.mondayOf(selectedDate);
    var dates = Plan.weekDates(weekStart);
    var counts = weekShape(weekStart);
    var targetSet = activeTargets(selectedDate);
    var target = day.dayType ? targetSet.days[day.dayType] : null;
    var eaten = Plan.roundMacros(Plan.sumFoods(day.foods));
    var chips = dates.map(function (date) {
      var logged = state.days[date];
      var mark = logged && logged.weightKg ? num(logged.weightKg, 1) : "·";
      return '<button type="button" class="day-chip' + (date === selectedDate ? " active" : "") + '" data-date="' + date + '">' +
        date.slice(8) + "<small>" + mark + "</small></button>";
    }).join("");
    var typeButtons = Plan.DAY_KEYS.map(function (key) {
      return '<button type="button" class="choice' + (day.dayType === key ? " active" : "") + '" data-day-type="' + key + '">' +
        Plan.DAY_LABELS[key] + "</button>";
    }).join("");
    var lifts = Plan.LIFTS.map(function (lift) {
      return '<option value="' + lift.id + '"' + (day.lift === lift.id ? " selected" : "") + ">" + esc(lift.label) + "</option>";
    }).join("");

    host.innerHTML =
      '<div class="card">' +
        '<div class="row spread">' +
          '<label class="field">Date<input id="log-date" type="date" value="' + esc(selectedDate) + '"></label>' +
          '<label class="field">Morning weight (kg)<input id="log-weight" type="number" inputmode="decimal" min="40" max="250" step="0.1" placeholder="91.0" value="' + (day.weightKg == null ? "" : esc(day.weightKg)) + '"></label>' +
        "</div>" +
        '<div class="day-strip">' + chips + "</div>" +
        '<p class="muted">This week: ' + counts.lower + " lower, " + counts.lifting + " lifting, " + counts.high + " high. Aim for 3, 3, and 1. Do the short intervals on the lower days.</p>" +
      "</div>" +
      '<div class="card">' +
        "<h3>Day type</h3>" +
        '<div class="choices">' + typeButtons + "</div>" +
        (day.dayType ? macroCards(eaten, target) : '<p class="muted">Pick Lower, Lifting, or High. That opens the menu for the day.</p>') +
      "</div>" +
      (day.dayType
        ? '<div class="card"><h3>' + esc(Plan.DAY_LABELS[day.dayType]) + ' menu <span class="badge">Working plan</span></h3>' +
            foodRows(day) +
            '<div class="row add-row">' +
              '<select id="add-food">' + addFoodOptions() + "</select>" +
              '<button type="button" class="action-btn" id="add-food-btn">Add food</button>' +
            "</div>" +
            '<p class="muted">Tick Ate as planned when a meal matches the menu. Uncheck to edit grams. Enter 0 for anything you skipped. Vegetables are broccoli, peppers, or tomatoes. Drink 3 litres of water.</p>' +
          "</div>"
        : "") +
      supplementCard(day) +
      '<div class="card">' +
        "<h3>Training</h3>" +
        '<label class="field">Lifting<select id="log-lift">' + lifts + "</select></label>" +
        '<label class="check"><input id="log-intervals" type="checkbox"' + (day.intervals ? " checked" : "") + "> 20-minute intervals (30 seconds on, 1 minute off)</label>" +
        '<label class="field">Note<textarea id="log-note" placeholder="Energy, hunger, or what changed">' + esc(day.note || "") + "</textarea></label>" +
      "</div>";
    renderHeader();
  }

  function plateLine(key) {
    var stated = Plan.START[key];
    var plate = Plan.roundMacros(Plan.sumFoods(Plan.MENUS[key]));
    return "<p><strong>" + esc(Plan.DAY_LABELS[key]) + ".</strong> Starting target " +
      stated.kcal + " kcal, " + stated.p + " g protein, " + stated.c + " g carbohydrate, " + stated.f +
      " g fat. The weighed foods add up to about " + plate.kcal + " kcal, " + plate.p + " g protein, " +
      plate.c + " g carbohydrate, " + plate.f + " g fat. Packaged brands can move a day by about 10%.</p>";
  }

  function menuBlock(key) {
    var html = '<div class="card"><h3>' + esc(Plan.DAY_LABELS[key]) + ' <span class="badge">Working plan</span></h3>';
    var meal = "";
    Plan.MENUS[key].forEach(function (line) {
      if (line.meal !== meal) {
        if (meal) html += "</ul>";
        meal = line.meal;
        html += "<h4>" + esc(meal) + "</h4><ul>";
      }
      var food = Plan.FOODS[line.food];
      html += "<li>" + line.amount + " " + esc(food.unit) + " " + esc(food.label) + "</li>";
    });
    html += "</ul>" + plateLine(key) + "</div>";
    return html;
  }

  function targetTable() {
    var active = activeTargets(Plan.todayIso());
    var caption = active.weekStart && active.status !== "baseline"
      ? "Targets in force from " + active.weekStart + " (" + active.status + ")."
      : "Starting targets from the working plan. No weekly change has been accepted yet.";
    var rows = Plan.DAY_KEYS.map(function (key) {
      var day = active.days[key];
      return "<tr><td>" + esc(Plan.DAY_LABELS[key]) + "</td><td>" + day.kcal + "</td><td>" + day.p + " g</td><td>" + day.c + " g</td><td>" + day.f + " g</td></tr>";
    }).join("");
    var restore = "";
    if (active.previousDays) {
      restore = '<button type="button" class="action-btn keep-btn" id="restore-targets">Put back the previous targets</button>';
    }
    return '<div class="card"><h3>This week\'s targets</h3><p class="muted">' + esc(caption) + "</p>" +
      "<table><thead><tr><th>Day</th><th>kcal</th><th>Protein</th><th>Carbs</th><th>Fat</th></tr></thead><tbody>" +
      rows + "</tbody></table>" +
      '<div class="btn-group">' + restore +
        '<button type="button" class="action-btn keep-btn" id="reset-defaults">Reset to the fitted plan</button>' +
      "</div></div>";
  }

  function renderPlan() {
    var host = document.getElementById("plan");
    host.innerHTML =
      targetTable() +
      '<div class="rules-box"><strong>Your plan.</strong> Lower day 1,990 kcal. Lifting day 2,200. High day 2,350. Protein stays near 160 g. A full week is about 2,130 kcal, which points near 85 kg in two months. 80 kg comes later. Sunday can offer a calorie change. The meals stay the same until you accept it.</div>' +
      menuBlock("lower") +
      menuBlock("lifting") +
      menuBlock("high") +
      '<details class="card"><summary>Earlier version</summary>' +
        "<p>The first written lists. Scoop, piece, and square had no weight, and the low days were about 1,100 kcal. They are not the working plan.</p>" +
        "<h4>Low-carb day</h4><ul>" + Plan.ORIGINAL.lower.map(function (line) { return "<li>" + esc(line) + "</li>"; }).join("") + "</ul>" +
        "<h4>High day</h4><ul>" + Plan.ORIGINAL.high.map(function (line) { return "<li>" + esc(line) + "</li>"; }).join("") + "</ul>" +
      "</details>";
  }

  function lossSentence(loss) {
    if (loss > 0.05) return "You lost " + num(loss, 2) + " kg.";
    if (loss < -0.05) return "You gained " + num(Math.abs(loss), 2) + " kg.";
    return "Your average was flat.";
  }

  function proposalCard() {
    var proposal = Plan.pendingProposal(state.days, state.decisions, state.targetsByWeek, Plan.todayIso());
    if (!proposal) {
      var decided = Object.keys(state.decisions).length > 0;
      var message = decided
        ? "This check is done. The next proposal appears after another week with at least " + Plan.MIN_WEIGH_INS + " morning weights."
        : "The first change waits until two weeks each have at least " + Plan.MIN_WEIGH_INS + " morning weights. One weigh-in does not move the targets. Missing days are left out of the average.";
      return '<div class="card"><h3>Next week\'s macros</h3><p>' + message + "</p></div>";
    }
    var rows = Plan.DAY_KEYS.map(function (key) {
      var before = proposal.previousDays[key];
      var after = proposal.days[key];
      var mark = proposal.deltaKcal === 0 ? "same" : (after.kcal > before.kcal ? "+" : "") + (after.kcal - before.kcal) + " kcal";
      return "<tr><td>" + esc(Plan.DAY_LABELS[key]) + "</td><td>" + before.kcal + " → " + after.kcal + "</td><td>" +
        before.p + " g</td><td>" + before.c + " → " + after.c + " g</td><td>" + before.f + " → " + after.f + " g</td><td>" + mark + "</td></tr>";
    }).join("");
    var verb = proposal.deltaKcal === 0 ? "Keep these targets" : "Accept these targets";
    return '<div class="card proposal"><h3>Proposal for the week of ' + esc(proposal.appliesTo) + "</h3>" +
      "<p>" + esc(Plan.formatRange(proposal.previousWeek)) + " averaged <strong>" + num(proposal.prevAvg, 2) +
      " kg</strong> (" + proposal.counts.previous + " weigh-ins). " + esc(Plan.formatRange(proposal.reviewedWeek)) +
      " averaged <strong>" + num(proposal.thisAvg, 2) + " kg</strong> (" + proposal.counts.reviewed + " weigh-ins). " +
      lossSentence(proposal.loss) + " The band at " + num(proposal.thisAvg, 1) + " kg is " +
      num(proposal.bandLow, 2) + "–" + num(proposal.bandHigh, 2) + " kg.</p>" +
      "<p>" + esc(proposal.reason) + "</p>" +
      "<table><thead><tr><th>Day</th><th>kcal</th><th>Protein</th><th>Carbs</th><th>Fat</th><th></th></tr></thead><tbody>" +
      rows + "</tbody></table>" +
        '<div class="btn-group">' +
        '<button type="button" class="action-btn" id="accept-proposal" data-status="' + (proposal.deltaKcal === 0 ? "kept" : "accepted") + '">' + verb + "</button>" +
        (proposal.deltaKcal === 0 ? "" : '<button type="button" class="action-btn keep-btn" id="keep-proposal">Keep current targets</button>') +
      "</div></div>";
  }

  function historyTable() {
    var mondays = [];
    var cursor = Plan.mondayOf(Plan.todayIso());
    for (var i = 0; i < 8; i++) {
      mondays.push(cursor);
      cursor = Plan.addDays(cursor, -7);
    }
    var rows = mondays.map(function (weekStart) {
      var avg = Plan.weekAverage(state.days, weekStart);
      var decision = state.decisions[weekStart];
      return "<tr><td>" + esc(Plan.formatRange(weekStart)) + "</td><td>" +
        (avg.avg == null ? "—" : num(avg.avg, 2) + " kg") + "</td><td>" + avg.count + "</td><td>" +
        (decision ? esc(decision.status) : "") + "</td></tr>";
    }).join("");
    return "<table><thead><tr><th>Week</th><th>Average</th><th>Weigh-ins</th><th>Decision</th></tr></thead><tbody>" +
      rows + "</tbody></table>";
  }

  function accountCard() {
    var url = localStorage.getItem(URL_KEY) || "";
    var key = localStorage.getItem(ANON_KEY) || "";
    var who = session && session.user ? session.user.email : "";
    return '<div class="card"><h3>Same log on your phone and computer</h3>' +
      "<p>This browser keeps a copy either way. A Supabase project is what lets the phone and the computer read the same weigh-ins. The project URL and anon key stay in this browser. They are not written into the page file.</p>" +
      '<ol class="setup">' +
        "<li>Create a free project at supabase.com.</li>" +
        "<li>Open the SQL editor and run <code>supabase/schema.sql</code> from this repo.</li>" +
        "<li>In Authentication, email sign-in can stay on. Turn off “Confirm email” if you want to sign in immediately.</li>" +
        "<li>Paste the project URL and the anon key below, then create the account on both devices.</li>" +
      "</ol>" +
      '<label class="field">Project URL<input id="sb-url" type="url" value="' + esc(url) + '" placeholder="https://xxxx.supabase.co" autocomplete="off"></label>' +
      '<label class="field">Anon key<input id="sb-key" type="password" value="' + esc(key) + '" autocomplete="off"></label>' +
      '<div class="btn-group"><button type="button" class="action-btn" id="save-config">Save connection</button></div>' +
      (url && key
        ? '<div class="row">' +
            '<label class="field">Email<input id="sb-email" type="email" autocomplete="username" value="' + esc(who) + '"></label>' +
            '<label class="field">Password<input id="sb-password" type="password" autocomplete="current-password"></label>' +
          "</div>" +
          '<div class="btn-group">' +
            '<button type="button" class="action-btn" id="sb-signup">Create account</button>' +
            '<button type="button" class="action-btn" id="sb-signin">Sign in</button>' +
            '<button type="button" class="action-btn keep-btn" id="sb-signout">Sign out</button>' +
            '<button type="button" class="action-btn" id="sb-sync">Sync now</button>' +
          "</div>" +
          '<p id="account-status" class="muted">' + (who ? "Signed in as " + esc(who) + "." : "Not signed in. The log is on this browser.") + "</p>"
        : '<p class="muted">Add the URL and anon key to sign in.</p>') +
      "</div>";
  }

  function renderWeek() {
    var host = document.getElementById("week");
    host.innerHTML =
      weekReadinessCard() +
      proposalCard() +
      '<div class="card"><h3>Recent weeks</h3>' + historyTable() +
        '<label class="field">Notes<textarea id="general-notes" placeholder="Anything that is not one day">' + esc(state.notes || "") + "</textarea></label>" +
        '<div class="btn-group">' +
          '<button type="button" class="action-btn" id="export-log">Download backup</button>' +
          '<label class="action-btn file-btn">Import backup<input id="import-log" type="file" accept="application/json"></label>' +
        "</div></div>" +
      accountCard();
    renderHeader();
  }

  function readFoodsFromDom(existing) {
    var foods = existing.map(function (line) {
      return { meal: line.meal, food: line.food, amount: line.amount };
    });
    document.querySelectorAll("#today input[data-index]").forEach(function (input) {
      if (input.disabled) return;
      var index = Number(input.getAttribute("data-index"));
      var amount = Number(input.value);
      if (!foods[index]) return;
      foods[index].amount = isFinite(amount) && amount >= 0 ? amount : 0;
    });
    return foods;
  }

  function readMealsDoneFromDom(existing) {
    var next = Object.assign({}, existing || {});
    document.querySelectorAll("#today input[data-meal-done]").forEach(function (box) {
      var meal = box.getAttribute("data-meal-done");
      if (!meal) return;
      if (box.checked) next[meal] = true;
      else delete next[meal];
    });
    return next;
  }

  function captureToday() {
    var current = dayRecord(selectedDate);
    var dateInput = document.getElementById("log-date");
    if (!dateInput) return current;
    var weightInput = document.getElementById("log-weight");
    var note = document.getElementById("log-note");
    var lift = document.getElementById("log-lift");
    var intervals = document.getElementById("log-intervals");
    var foods = applySupplements(readFoodsFromDom(current.foods || []));
    return {
      date: selectedDate,
      weightKg: weightInput ? parseWeight(weightInput.value) : current.weightKg,
      dayType: current.dayType,
      lift: lift ? lift.value : current.lift,
      intervals: intervals ? intervals.checked : current.intervals,
      foods: foods,
      mealsDone: readMealsDoneFromDom(current.mealsDone),
      note: note ? note.value : current.note,
      updatedAt: current.updatedAt
    };
  }

  function refreshMacros() {
    var day = dayRecord(selectedDate);
    if (!day.dayType) return;
    var eaten = Plan.roundMacros(Plan.sumFoods(readFoodsFromDom(day.foods || [])));
    var target = activeTargets(selectedDate).days[day.dayType];
    var host = document.querySelector("#today .macro-grid");
    if (!host) return;
    host.outerHTML = macroCards(eaten, target);
  }

  function onTodayInput(event) {
    var target = event.target;
    if (target.id === "log-date") {
      if (event.type !== "change") return;
      var draft = captureToday();
      if (draft.dayType || draft.weightKg != null || draft.note || (draft.foods || []).length) writeDay(draft);
      selectedDate = target.value || Plan.todayIso();
      renderToday();
      return;
    }
    if (target.id === "general-notes") return;
    if (target.hasAttribute("data-meal-done")) {
      if (event.type !== "change") return;
      var meal = target.getAttribute("data-meal-done");
      var dayDone = captureToday();
      if (target.checked) {
        dayDone.mealsDone[meal] = true;
        dayDone.foods = applyMealPlanned(dayDone.foods, dayDone.dayType, meal);
      } else {
        delete dayDone.mealsDone[meal];
      }
      writeDay(dayDone);
      renderToday();
      return;
    }
    var day = captureToday();
    if (target.id === "log-creatine" || target.id === "log-vitaminD" || target.id === "log-omega3") {
      writeDay(day);
      renderToday();
      return;
    }
    if (target.id === "log-weight" && target.value !== "" && day.weightKg == null) return;
    writeDay(day);
    if (target.hasAttribute("data-index")) refreshMacros();
    renderHeader();
  }

  function onTodayClick(event) {
    var chip = event.target.closest("[data-date]");
    if (chip) {
      writeDay(captureToday());
      selectedDate = chip.getAttribute("data-date");
      renderToday();
      return;
    }
    var typeBtn = event.target.closest("[data-day-type]");
    if (typeBtn) {
      var nextType = typeBtn.getAttribute("data-day-type");
      var day = captureToday();
      if (nextType === day.dayType) return;
      var currentMenu = Plan.MENUS[day.dayType];
      var plateFoods = (day.foods || []).filter(function (line) {
        return line.food !== "vitaminD" && line.food !== "omega3" && line.food !== META_FOOD;
      });
      var untouched = !plateFoods.length || (currentMenu && Plan.sameFoods(plateFoods, currentMenu));
      if (!untouched && day.dayType && day.dayType !== nextType) {
        var ok = window.confirm("Replace the amounts on this day with the " + Plan.DAY_LABELS[nextType].toLowerCase() + " menu?");
        if (!ok) return;
      }
      var kept = (day.foods || []).filter(function (line) {
        return line.food === "vitaminD" || line.food === "omega3";
      });
      day.dayType = nextType;
      if (untouched || !plateFoods.length || day.dayType === nextType) {
        day.foods = Plan.menuCopy(nextType).concat(kept);
        day.mealsDone = {};
      }
      writeDay(day);
      renderToday();
      return;
    }
    if (event.target.id === "add-food-btn") {
      var dayAdd = captureToday();
      var foodId = document.getElementById("add-food").value;
      dayAdd.foods.push({ meal: "Extra", food: foodId, amount: 0 });
      writeDay(dayAdd);
      renderToday();
      return;
    }
    var remove = event.target.closest("[data-remove]");
    if (remove) {
      var dayRemove = captureToday();
      dayRemove.foods.splice(Number(remove.getAttribute("data-remove")), 1);
      writeDay(dayRemove);
      renderToday();
    }
  }

  function applyProposal(status) {
    var proposal = Plan.pendingProposal(state.days, state.decisions, state.targetsByWeek, Plan.todayIso());
    if (!proposal) return;
    var days = status === "accepted" ? proposal.days : proposal.previousDays;
    state.decisions[proposal.reviewedWeek] = {
      status: status,
      deltaKcal: status === "accepted" ? proposal.deltaKcal : 0,
      at: new Date().toISOString()
    };
    state.targetsByWeek[proposal.appliesTo] = {
      weekStart: proposal.appliesTo,
      status: status,
      days: Plan.cloneDays(days),
      previousDays: Plan.cloneDays(proposal.previousDays),
      basedOn: {
        reviewedWeek: proposal.reviewedWeek,
        prevAvg: proposal.prevAvg,
        thisAvg: proposal.thisAvg,
        loss: proposal.loss,
        deltaKcal: status === "accepted" ? proposal.deltaKcal : 0
      },
      updatedAt: new Date().toISOString()
    };
    saveLocal();
    scheduleSync();
    renderWeek();
    renderToday();
    setStatus(status === "accepted" ? "Targets accepted" : "Current targets kept");
  }

  function restoreTargets() {
    var today = Plan.todayIso();
    var active = activeTargets(today);
    if (!active.previousDays) return;
    var week = Plan.mondayOf(today);
    state.targetsByWeek[week] = {
      weekStart: week,
      status: "restored",
      days: Plan.cloneDays(active.previousDays),
      previousDays: Plan.cloneDays(active.days),
      updatedAt: new Date().toISOString()
    };
    saveLocal();
    scheduleSync();
    renderPlan();
    renderToday();
    setStatus("Previous targets restored");
  }

  function resetToDefaults() {
    var ok = window.confirm("Reset this week's targets to the fitted plan: 1,990, 2,200, and 2,350 kcal? The open day's plate goes back to that menu. Weigh-ins stay.");
    if (!ok) return;
    var today = Plan.todayIso();
    var week = Plan.mondayOf(today);
    var active = activeTargets(today);
    state.targetsByWeek[week] = {
      weekStart: week,
      status: "baseline",
      days: Plan.cloneDays(Plan.START),
      previousDays: active.status === "baseline" ? null : Plan.cloneDays(active.days),
      updatedAt: new Date().toISOString()
    };
    var day = dayRecord(selectedDate);
    if (day.dayType && Plan.MENUS[day.dayType]) {
      var kept = (day.foods || []).filter(function (line) {
        return line.food === "vitaminD" || line.food === "omega3";
      });
      day.foods = Plan.menuCopy(day.dayType).concat(kept);
      day.mealsDone = {};
      writeDay(day);
    }
    saveLocal();
    scheduleSync();
    renderPlan();
    renderToday();
    setStatus("Fitted plan restored");
  }

  function exportLog() {
    var blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    var link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "transformation-log.json";
    link.click();
    URL.revokeObjectURL(link.href);
  }

  function importLog(file) {
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var parsed = JSON.parse(reader.result);
        if (!parsed || typeof parsed !== "object" || !parsed.days) throw new Error("missing days");
        var mergedDays = Object.assign({}, state.days, parsed.days);
        Object.keys(mergedDays).forEach(function (date) {
          mergedDays[date] = normalizeDay(mergedDays[date], date);
        });
        state.days = mergedDays;
        state.targetsByWeek = Object.assign({}, state.targetsByWeek, parsed.targetsByWeek || {});
        state.decisions = Object.assign({}, state.decisions, parsed.decisions || {});
        if (parsed.notes) state.notes = parsed.notes;
        saveLocal();
        scheduleSync();
        renderWeek();
        renderToday();
        setStatus("Backup imported");
      } catch (err) {
        setStatus("That file is not a log backup");
      }
    };
    reader.readAsText(file);
  }

  function accountStatus(text) {
    var el = document.getElementById("account-status");
    if (el) el.textContent = text;
    setStatus(text);
  }

  function loadSdk() {
    if (window.supabase) return Promise.resolve();
    return new Promise(function (resolve, reject) {
      var script = document.createElement("script");
      script.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";
      script.onload = function () { resolve(); };
      script.onerror = function () { reject(new Error("Could not load the sync library")); };
      document.head.appendChild(script);
    });
  }

  function getClient() {
    var url = (localStorage.getItem(URL_KEY) || "").trim();
    var key = (localStorage.getItem(ANON_KEY) || "").trim();
    if (!url || !key || !window.supabase) return null;
    if (!client) client = window.supabase.createClient(url, key);
    return client;
  }

  function remoteDay(row) {
    return normalizeDay({
      date: row.date,
      weightKg: row.weight_kg == null ? null : Number(row.weight_kg),
      dayType: row.day_type || "",
      lift: row.lift || "",
      intervals: !!row.intervals,
      foods: row.foods || [],
      note: row.note || "",
      updatedAt: row.updated_at
    }, row.date);
  }

  function dayPayload(day, userId) {
    return {
      user_id: userId,
      date: day.date,
      weight_kg: day.weightKg,
      day_type: day.dayType || null,
      lift: day.lift || null,
      intervals: !!day.intervals,
      foods: foodsForStorage(day),
      note: day.note || "",
      updated_at: day.updatedAt || new Date().toISOString()
    };
  }

  function newer(a, b) {
    return String(a || "") >= String(b || "");
  }

  async function syncNow(announce) {
    var url = localStorage.getItem(URL_KEY);
    var key = localStorage.getItem(ANON_KEY);
    if (!url || !key) {
      syncNote = "Saved on this phone";
      if (announce) accountStatus(syncNote);
      return;
    }
    try {
      await loadSdk();
      var sb = getClient();
      if (!sb) return;
      var sessionResult = await sb.auth.getSession();
      session = sessionResult.data.session;
      if (!session) {
        syncNote = "Saved on this phone";
        if (announce) accountStatus("Not signed in. The log is on this browser.");
        return;
      }
      var userId = session.user.id;
      var dayResult = await sb.from("hub_days").select("*").eq("user_id", userId);
      if (dayResult.error) throw dayResult.error;
      var stateResult = await sb.from("hub_state").select("*").eq("user_id", userId).maybeSingle();
      if (stateResult.error) throw stateResult.error;

      var remoteDays = dayResult.data || [];
      remoteDays.forEach(function (row) {
        var remote = remoteDay(row);
        var local = state.days[remote.date];
        if (!local || newer(remote.updatedAt, local.updatedAt)) state.days[remote.date] = remote;
      });

      if (stateResult.data) {
        var remoteState = stateResult.data;
        var localUpdated = state.updatedAt;
        var remoteTargets = remoteState.targets_by_week || {};
        var remoteDecisions = remoteState.decisions || {};
        Object.keys(remoteTargets).forEach(function (week) {
          var local = state.targetsByWeek[week];
          if (!local || newer(remoteTargets[week].updatedAt, local.updatedAt)) {
            state.targetsByWeek[week] = remoteTargets[week];
          }
        });
        Object.keys(remoteDecisions).forEach(function (week) {
          var localDecision = state.decisions[week];
          if (!localDecision || newer(remoteDecisions[week].at, localDecision.at)) {
            state.decisions[week] = remoteDecisions[week];
          }
        });
        if (!state.notes && remoteState.notes) state.notes = remoteState.notes;
        if (newer(remoteState.updated_at, localUpdated) && remoteState.notes) state.notes = remoteState.notes;
      }

      var payloads = Object.keys(state.days).map(function (date) {
        return dayPayload(state.days[date], userId);
      });
      if (payloads.length) {
        var upDays = await sb.from("hub_days").upsert(payloads, { onConflict: "user_id,date" });
        if (upDays.error) throw upDays.error;
      }
      var upState = await sb.from("hub_state").upsert({
        user_id: userId,
        targets_by_week: state.targetsByWeek,
        decisions: state.decisions,
        notes: state.notes || "",
        updated_at: new Date().toISOString()
      }, { onConflict: "user_id" });
      if (upState.error) throw upState.error;

      saveLocal();
      syncNote = "Synced";
      var focused = document.activeElement;
      var week = document.getElementById("week");
      var today = document.getElementById("today");
      if (week.classList.contains("active") && !week.contains(focused)) renderWeek();
      if (!today.contains(focused)) renderToday();
      setStatus("Synced");
    } catch (err) {
      syncNote = "Saved on this phone";
      accountStatus(err.message || "Sync failed");
    }
  }

  async function signIn(kind) {
    var email = (document.getElementById("sb-email").value || "").trim();
    var password = document.getElementById("sb-password").value || "";
    if (!email || !password) {
      accountStatus("Enter an email and a password.");
      return;
    }
    try {
      await loadSdk();
      client = null;
      var sb = getClient();
      var result = kind === "up"
        ? await sb.auth.signUp({ email: email, password: password })
        : await sb.auth.signInWithPassword({ email: email, password: password });
      if (result.error) throw result.error;
      session = result.data.session;
      if (!session) {
        accountStatus("Check your email to confirm the account, then sign in.");
        return;
      }
      accountStatus("Signed in. Syncing.");
      await syncNow(true);
    } catch (err) {
      accountStatus(err.message || "Sign-in failed");
    }
  }

  document.querySelector(".nav-tabs").addEventListener("click", function (event) {
    var button = event.target.closest("[data-tab]");
    if (!button) return;
    switchTab(button.getAttribute("data-tab"));
  });

  document.getElementById("today").addEventListener("input", onTodayInput);
  document.getElementById("today").addEventListener("change", onTodayInput);
  document.getElementById("today").addEventListener("click", onTodayClick);

  document.getElementById("plan").addEventListener("click", function (event) {
    if (event.target.id === "restore-targets") restoreTargets();
    if (event.target.id === "reset-defaults") resetToDefaults();
  });

  document.getElementById("week").addEventListener("click", function (event) {
    if (event.target.id === "accept-proposal") applyProposal(event.target.getAttribute("data-status") || "accepted");
    if (event.target.id === "keep-proposal") applyProposal("kept");
    if (event.target.id === "export-log") exportLog();
    if (event.target.id === "save-config") {
      localStorage.setItem(URL_KEY, document.getElementById("sb-url").value.trim());
      localStorage.setItem(ANON_KEY, document.getElementById("sb-key").value.trim());
      client = null;
      renderWeek();
      setStatus("Connection saved on this browser");
    }
    if (event.target.id === "sb-signup") signIn("up");
    if (event.target.id === "sb-signin") signIn("in");
    if (event.target.id === "sb-signout") {
      var sb = getClient();
      if (sb) sb.auth.signOut();
      session = null;
      syncNote = "Saved on this phone";
      renderWeek();
    }
    if (event.target.id === "sb-sync") syncNow(true);
  });

  document.getElementById("week").addEventListener("input", function (event) {
    if (event.target.id !== "general-notes") return;
    state.notes = event.target.value;
    scheduleSave();
  });

  document.getElementById("week").addEventListener("change", function (event) {
    if (event.target.id !== "import-log" || !event.target.files[0]) return;
    importLog(event.target.files[0]);
    event.target.value = "";
  });

  function figure(move) {
    return '<img class="pose" src="img/training/' + encodeURIComponent(move.fig) + '.jpg" alt="' +
      esc(move.name) + ' start and finish" loading="lazy" width="400" height="300">';
  }

  var TRAINING_DAYS = [
    { key: "push", short: "Day 1", label: "Push", title: "Day 1: Push and core" },
    { key: "pull", short: "Day 2", label: "Pull", title: "Day 2: Pull and core" },
    { key: "legs", short: "Day 3", label: "Legs", title: "Day 3: Legs" },
    { key: "functional", short: "Day 4", label: "Full", title: "Day 4: Functional full body" },
    { key: "tips", short: "Tips", label: "Extra", title: "Between the lifting days" }
  ];

  function setTrainingDay(index) {
    if (index < 0 || index >= TRAINING_DAYS.length) return;
    trainingDay = index;
    try { sessionStorage.setItem("hub_training_day", String(trainingDay)); } catch (err) {}
    renderTraining();
    window.scrollTo(0, 0);
  }

  function renderTraining() {
    var host = document.getElementById("training");
    var day = TRAINING_DAYS[trainingDay] || TRAINING_DAYS[0];
    var tabs = TRAINING_DAYS.map(function (item, i) {
      return '<button type="button" class="day-btn' + (i === trainingDay ? " active" : "") +
        '" data-training-day="' + i + '">' + esc(item.short) +
        "<small>" + esc(item.label) + "</small></button>";
    }).join("");

    var body;
    if (day.key === "tips") {
      body =
        '<div class="card"><h3>' + esc(day.title) + "</h3>" +
          "<p><strong>Intervals:</strong> 3 times a week, on the lower days. 20 minutes. Work 30 seconds, rest 1 minute. Tick them on Today.</p>" +
          "<p><strong>Water:</strong> at least 3 litres a day.</p>" +
          "<p><strong>With Meal 1:</strong> 5 g creatine, 1,000–2,000 IU vitamin D, and about 1 g EPA+DHA. One dose. Do not take a second creatine after training.</p>" +
          "<p><strong>Getting stronger:</strong> when the sets feel easy, add a little weight next time. On presses, rows, squats, and dips, stop when you could still do one more rep. Rest about 2 minutes on those.</p>" +
        "</div>";
    } else {
      var moves = Plan.TRAINING[day.key].map(function (move) {
        return '<div class="lift">' + figure(move) +
          "<div><h4>" + esc(move.name) + "</h4>" +
          '<p class="dose">' + esc(move.dose) + "</p>" +
          '<p class="how">' + esc(move.how) + "</p></div></div>" +
          (move.then ? '<p class="then">No rest. Do the next move.</p>' : "");
      }).join("");
      body =
        '<div class="card"><h3>' + esc(day.title) + "</h3>" +
          '<p class="muted">Each picture shows the start on the left and the finish on the right. Read the sentence, then do the sets.</p>' +
          moves + "</div>";
    }

    var prevDisabled = trainingDay === 0 ? " disabled" : "";
    var nextDisabled = trainingDay === TRAINING_DAYS.length - 1 ? " disabled" : "";
    var nav =
      '<div class="day-nav">' +
        '<button type="button" class="action-btn keep-btn" data-training-nav="-1"' + prevDisabled + ">Previous</button>" +
        '<button type="button" class="action-btn" data-training-nav="1"' + nextDisabled + ">Next day</button>" +
      "</div>";

    host.innerHTML = '<div class="day-tabs">' + tabs + "</div>" + body + nav;
  }

  document.getElementById("training").addEventListener("click", function (event) {
    var dayBtn = event.target.closest("[data-training-day]");
    if (dayBtn) {
      setTrainingDay(Number(dayBtn.getAttribute("data-training-day")));
      return;
    }
    var navBtn = event.target.closest("[data-training-nav]");
    if (navBtn && !navBtn.disabled) {
      setTrainingDay(trainingDay + Number(navBtn.getAttribute("data-training-nav")));
    }
  });

  renderToday();
  renderPlan();
  renderTraining();
  setStatus("Saved on this phone");
  syncNow(false);
})();
