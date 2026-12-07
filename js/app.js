(function () {
  "use strict";

  var Plan = window.HubPlan;
  var STORAGE_KEY = "hamada_hub_v1";
  var URL_KEY = "hub_supabase_url";
  var ANON_KEY = "hub_supabase_key";
  var LEGACY_NOTES = "hamada_transformation_notes";

  var state = loadState();
  var selectedDate = Plan.todayIso();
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
        next.days = parsed.days || {};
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
      note: "",
      updatedAt: new Date().toISOString()
    };
  }

  function dayRecord(date) {
    return state.days[date] || blankDay(date);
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
  }

  function foodRows(day) {
    var groups = [];
    var index = {};
    (day.foods || []).forEach(function (line, i) {
      if (line.food === "vitaminD" || line.food === "omega3") return;
      if (index[line.meal] == null) {
        index[line.meal] = groups.length;
        groups.push({ meal: line.meal, lines: [] });
      }
      groups[index[line.meal]].lines.push({ line: line, index: i });
    });
    return groups.map(function (group) {
      var rows = group.lines.map(function (item) {
        var food = Plan.FOODS[item.line.food];
        if (!food) return "";
        var extra = item.line.meal === "Extra";
        return (
          '<div class="food-row">' +
            '<label for="food-' + item.index + '">' + esc(food.label) +
              '<span>' + esc(food.unit) + (food.hint ? " · " + esc(food.hint) : "") + "</span>" +
            "</label>" +
            '<input id="food-' + item.index + '" type="number" min="0" step="1" inputmode="decimal" data-index="' + item.index + '" value="' + esc(item.line.amount) + '">' +
            (extra ? '<button type="button" class="text-btn" data-remove="' + item.index + '">Remove</button>' : "") +
          "</div>"
        );
      }).join("");
      return '<div class="meal-item-box"><h4>' + esc(group.meal) + "</h4>" + rows + "</div>";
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

  function renderHeader() {
    var weight = latestWeight();
    var line = document.getElementById("header-line");
    if (!line) return;
    var text = "Start 91 kg · goal 80 kg";
    if (weight != null) {
      text += " · latest " + num(weight, 1) + " kg · " + num(weight - 80, 1) + " kg to go";
    }
    line.textContent = text;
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
      "<p class=\"muted\">Take all three with Meal 1, every day. Creatine goes in the almond milk or in water. Vitamin D and omega-3 need the fat in that meal. One dose each. Do not take a second 5 g of creatine after training. Vitamin C is already in the vegetables, the berries, and the banana.</p></div>";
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
        '<p class="muted">This week: ' + counts.lower + " lower · " + counts.lifting + " lifting · " + counts.high + " high. The shape to aim for is 3 lower, 3 lifting, and 1 high. Do the interval sessions on the lower days.</p>" +
      "</div>" +
      '<div class="card">' +
        "<h3>Day type</h3>" +
        '<div class="choices">' + typeButtons + "</div>" +
        (day.dayType ? macroCards(eaten, target) : '<p class="muted">Choose the day type, then weigh what you ate against that menu. The meal list itself does not change when targets move.</p>') +
      "</div>" +
      (day.dayType
        ? '<div class="card"><h3>' + esc(Plan.DAY_LABELS[day.dayType]) + ' menu <span class="badge">Working plan</span></h3>' +
            foodRows(day) +
            '<div class="row add-row">' +
              '<select id="add-food">' + addFoodOptions() + "</select>" +
              '<button type="button" class="action-btn" id="add-food-btn">Add food</button>' +
            "</div>" +
            '<p class="muted">Set a food to 0 if you skipped it. Vegetables are broccoli, peppers, or tomatoes. Salt the plates with iodized salt. Use fortified unsweetened almond milk. Water target is 3 litres across the day.</p>' +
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
      '<div class="rules-box"><strong>Fitted plan.</strong> For a 41-year-old man, 175 cm, starting at 91 kg. About 1,990 kcal on a lower day, 2,200 on a lifting day, and 2,350 on the high day. Protein stays near 160 g so the lifting can hold muscle. A full week averages about 2,130 kcal. In about two months that pace points near 85 kg. 80 kg stays the later goal. Creatine is 5 g every day. The weekly check can move calories. It does not rewrite this list.</div>' +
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
      proposalCard() +
      '<div class="card"><h3>Recent weeks</h3>' + historyTable() +
        '<label class="field">Notes<textarea id="general-notes" placeholder="Anything that is not one day">' + esc(state.notes || "") + "</textarea></label>" +
        '<div class="btn-group">' +
          '<button type="button" class="action-btn" id="export-log">Download backup</button>' +
          '<label class="action-btn file-btn">Import backup<input id="import-log" type="file" accept="application/json"></label>' +
        "</div></div>" +
      accountCard();
  }

  function readFoodsFromDom(existing) {
    var foods = existing.map(function (line) {
      return { meal: line.meal, food: line.food, amount: line.amount };
    });
    document.querySelectorAll("#today input[data-index]").forEach(function (input) {
      var index = Number(input.getAttribute("data-index"));
      var amount = Number(input.value);
      if (!foods[index]) return;
      foods[index].amount = isFinite(amount) && amount >= 0 ? amount : 0;
    });
    return foods;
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
        return line.food !== "vitaminD" && line.food !== "omega3";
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
      if (untouched || !plateFoods.length || day.dayType === nextType) day.foods = Plan.menuCopy(nextType).concat(kept);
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
        state.days = Object.assign({}, state.days, parsed.days);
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
    return {
      date: row.date,
      weightKg: row.weight_kg == null ? null : Number(row.weight_kg),
      dayType: row.day_type || "",
      lift: row.lift || "",
      intervals: !!row.intervals,
      foods: row.foods || [],
      note: row.note || "",
      updatedAt: row.updated_at
    };
  }

  function dayPayload(day, userId) {
    return {
      user_id: userId,
      date: day.date,
      weight_kg: day.weightKg,
      day_type: day.dayType || null,
      lift: day.lift || null,
      intervals: !!day.intervals,
      foods: day.foods || [],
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

  var FIGURES = {
    incline: '<circle cx="24" cy="28" r="6" fill="#0f172a" stroke="none"/><path d="M28 32 L58 46 M12 52 L74 68 M34 36 L16 16"/><circle cx="14" cy="14" r="4" fill="#0f766e" stroke="none"/>',
    dip: '<circle cx="40" cy="18" r="6" fill="#0f172a" stroke="none"/><path d="M40 24 V46 M40 46 L30 84 M40 46 L50 84 M22 28 H34 M46 28 H58 M34 28 L38 42 M46 28 L42 42"/>',
    lateral: '<circle cx="40" cy="14" r="6" fill="#0f172a" stroke="none"/><path d="M40 20 V48 M40 48 L28 86 M40 48 L52 86 M40 30 H10 M40 30 H70"/><circle cx="10" cy="30" r="4" fill="#0f766e" stroke="none"/><circle cx="70" cy="30" r="4" fill="#0f766e" stroke="none"/>',
    front: '<circle cx="28" cy="16" r="6" fill="#0f172a" stroke="none"/><path d="M32 22 V52 M32 52 L22 86 M32 52 L44 86 M34 30 L62 22"/><circle cx="64" cy="20" r="4" fill="#0f766e" stroke="none"/>',
    overhead: '<circle cx="40" cy="22" r="6" fill="#0f172a" stroke="none"/><path d="M40 28 V52 M40 52 L28 86 M40 52 L52 86 M30 18 L24 10 M50 18 L56 10 M24 10 H56"/><circle cx="40" cy="8" r="4" fill="#0f766e" stroke="none"/>',
    pushdown: '<circle cx="34" cy="14" r="6" fill="#0f172a" stroke="none"/><path d="M38 20 V50 M38 50 L26 86 M38 50 L50 86 M70 8 V40 M48 28 H70 M48 28 L42 46"/><circle cx="42" cy="48" r="3" fill="#0f766e" stroke="none"/>',
    pushup: '<circle cx="16" cy="28" r="6" fill="#0f172a" stroke="none"/><path d="M22 32 L58 40 M58 40 L74 58 M28 34 L28 48 M44 38 L44 52"/>',
    crunch: '<circle cx="46" cy="22" r="6" fill="#0f172a" stroke="none"/><path d="M42 28 C30 40 28 58 36 70 M36 70 L28 86 M36 70 L48 84 M18 16 H34"/>',
    legraise: '<circle cx="18" cy="58" r="6" fill="#0f172a" stroke="none"/><path d="M24 58 H58 M40 52 L40 16 M48 52 L52 18"/>',
    twist: '<circle cx="46" cy="28" r="6" fill="#0f172a" stroke="none"/><path d="M40 34 L28 52 L22 78 M28 52 L48 74 M34 36 L16 30"/><circle cx="14" cy="30" r="4" fill="#0f766e" stroke="none"/>',
    pullover: '<circle cx="22" cy="30" r="6" fill="#0f172a" stroke="none"/><path d="M28 34 L60 42 M14 18 L30 32 M12 52 L72 60"/><circle cx="12" cy="16" r="3" fill="#0f766e" stroke="none"/>',
    barbellrow: '<circle cx="58" cy="28" r="6" fill="#0f172a" stroke="none"/><path d="M20 58 L54 32 M20 58 L16 84 M20 58 L34 84 M36 46 L36 62"/><circle cx="36" cy="64" r="3" fill="#0f766e" stroke="none"/>',
    dbrow: '<circle cx="58" cy="24" r="6" fill="#0f172a" stroke="none"/><path d="M22 40 H62 M52 30 L36 48 M22 40 L22 70 M36 48 L28 66"/><circle cx="28" cy="68" r="4" fill="#0f766e" stroke="none"/>',
    cablerow: '<circle cx="26" cy="28" r="6" fill="#0f172a" stroke="none"/><path d="M32 34 L40 58 L34 84 M40 58 L52 82 M36 36 H62 M70 20 V70"/><circle cx="62" cy="36" r="3" fill="#0f766e" stroke="none"/>',
    pulldown: '<circle cx="40" cy="34" r="6" fill="#0f172a" stroke="none"/><path d="M40 40 V62 M40 62 L30 88 M40 62 L50 88 M18 16 H62 M22 16 L32 32 M58 16 L48 32"/>',
    upright: '<circle cx="40" cy="16" r="6" fill="#0f172a" stroke="none"/><path d="M40 22 V50 M40 50 L28 86 M40 50 L52 86 M24 34 H56 M28 22 L24 34 M52 22 L56 34"/><circle cx="24" cy="36" r="3" fill="#0f766e" stroke="none"/><circle cx="56" cy="36" r="3" fill="#0f766e" stroke="none"/>',
    curl: '<circle cx="26" cy="30" r="6" fill="#0f172a" stroke="none"/><path d="M32 34 L56 48 M36 40 L28 58 M12 56 L70 68"/><circle cx="28" cy="60" r="4" fill="#0f766e" stroke="none"/>',
    hammer: '<circle cx="40" cy="14" r="6" fill="#0f172a" stroke="none"/><path d="M40 20 V50 M40 50 L28 86 M40 50 L52 86 M34 28 L26 46"/><circle cx="26" cy="48" r="4" fill="#0f766e" stroke="none"/>',
    roller: '<circle cx="62" cy="36" r="6" fill="#0f172a" stroke="none"/><path d="M56 40 L24 52 M24 52 L18 72 M48 46 L44 64"/><circle cx="16" cy="54" r="5" fill="none"/>',
    plank: '<circle cx="18" cy="40" r="6" fill="#0f172a" stroke="none"/><path d="M24 42 L68 46 M68 46 L78 62 M30 44 L30 56"/>',
    climber: '<circle cx="16" cy="30" r="6" fill="#0f172a" stroke="none"/><path d="M22 34 L62 42 M62 42 L76 60 M30 36 L30 52 M44 38 L40 58"/>',
    goblet: '<circle cx="40" cy="22" r="6" fill="#0f172a" stroke="none"/><path d="M40 28 L40 46 L26 78 M40 46 L58 70 M32 30 H48"/><circle cx="40" cy="30" r="5" fill="#0f766e" stroke="none"/>',
    rdl: '<circle cx="56" cy="24" r="6" fill="#0f172a" stroke="none"/><path d="M24 62 L50 30 M24 62 L18 86 M24 62 L38 84 M34 48 L30 70"/><circle cx="30" cy="72" r="4" fill="#0f766e" stroke="none"/>',
    lunge: '<circle cx="48" cy="14" r="6" fill="#0f172a" stroke="none"/><path d="M48 20 V46 M48 46 L62 78 M48 46 L30 80 M30 80 L22 86"/>',
    stepup: '<circle cx="42" cy="12" r="6" fill="#0f172a" stroke="none"/><path d="M42 18 V42 M42 42 L34 62 L34 48 M42 42 L56 78 M18 48 H52 V86"/>',
    pullup: '<circle cx="40" cy="28" r="6" fill="#0f172a" stroke="none"/><path d="M16 12 H64 M24 12 L34 26 M56 12 L46 26 M40 34 V58 M40 58 L30 86 M40 58 L50 86"/>',
    swing: '<circle cx="48" cy="22" r="6" fill="#0f172a" stroke="none"/><path d="M28 58 L46 28 M28 58 L20 86 M28 58 L42 84 M36 44 L22 28"/><circle cx="20" cy="26" r="5" fill="#0f766e" stroke="none"/>',
    thruster: '<circle cx="40" cy="16" r="6" fill="#0f172a" stroke="none"/><path d="M40 22 V44 L28 74 M40 44 L54 66 M34 26 L22 8"/><circle cx="20" cy="8" r="4" fill="#0f766e" stroke="none"/>',
    burpee: '<circle cx="18" cy="34" r="6" fill="#0f172a" stroke="none"/><path d="M24 38 L58 44 M58 44 L72 62 M32 40 L32 54 M46 42 L50 64"/>',
    slam: '<circle cx="40" cy="20" r="6" fill="#0f172a" stroke="none"/><path d="M40 26 V52 M40 52 L28 86 M40 52 L52 86 M28 16 L18 8"/><circle cx="16" cy="8" r="5" fill="#0f766e" stroke="none"/>',
    oblique: '<circle cx="40" cy="16" r="6" fill="#0f172a" stroke="none"/><path d="M40 22 V50 M40 50 L28 86 M40 50 L52 86 M24 34 H56"/><circle cx="58" cy="34" r="5" fill="#0f766e" stroke="none"/>'
  };

  function figure(id) {
    return '<svg class="pose" viewBox="0 0 80 96" aria-hidden="true"><g fill="none" stroke="#0f172a" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">' +
      (FIGURES[id] || "") + "</g></svg>";
  }

  function renderTraining() {
    var host = document.getElementById("training");
    var blocks = [
      ["push", "Day 1: Push and core"],
      ["pull", "Day 2: Pull and core"],
      ["legs", "Day 3: Legs"],
      ["functional", "Day 4: Functional full body"]
    ].map(function (item) {
      var moves = Plan.TRAINING[item[0]].map(function (move) {
        return '<div class="lift">' + figure(move.fig) +
          "<div><h4>" + esc(move.name) + "</h4>" +
          '<p class="dose">' + esc(move.dose) + "</p>" +
          "<p>" + esc(move.how) + "</p></div></div>" +
          (move.then ? '<p class="then">No rest. Do the next move.</p>' : "");
      }).join("");
      return '<div class="card"><h3>' + item[1] + "</h3>" +
        '<p class="muted">The picture is the position. The line under the name is the move. A superset means you do the next move before you rest.</p>' +
        moves + "</div>";
    }).join("");
    host.innerHTML = blocks +
      '<div class="card"><h3>Intervals, water, creatine</h3>' +
        "<p><strong>Intervals:</strong> 3 sessions a week, on the lower days, 20 minutes, 30 seconds on and 1 minute off. Log them on Today. Leave them off the lifting days.</p>" +
        "<p><strong>Water:</strong> at least 3 litres a day.</p>" +
        "<p><strong>With Meal 1, every day:</strong> 5 g creatine, 1,000–2,000 IU vitamin D, and about 1 g EPA+DHA from omega-3. Creatine can go in the almond milk or in water. Vitamin D and omega-3 need the fat in that meal. One dose each. Do not take a second 5 g of creatine after training. Vitamin C is already in the vegetables, the berries, and the banana.</p>" +
        "<p><strong>Keeping muscle:</strong> when you finish the written sets, add a small amount of weight next time. Leave about one repetition in reserve on the presses, rows, squats, and dips. Rest about 2 minutes on those. The four-day split stays as written. Extra workouts will not make the two-month result safer.</p>" +
      "</div>";
  }

  renderToday();
  renderPlan();
  renderTraining();
  setStatus("Saved on this phone");
  syncNow(false);
})();
