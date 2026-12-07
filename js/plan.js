(function (root) {
  "use strict";

  // Amounts are per 1 unit (one egg, one gram, or one millilitre).
  // Values are ordinary references. A packaged product can move a day by about 10%.
  var FOODS = {
    eggs: { label: "Whole eggs", unit: "eggs", hint: "1 large = 50 g without the shell", kcal: 72, p: 6.3, c: 0.4, f: 4.8 },
    whey: { label: "Whey protein", unit: "g", hint: "1 scoop = 30 g", kcal: 4, p: 0.8, c: 0.1, f: 0.05 },
    almondMilk: { label: "Unsweetened almond milk", unit: "ml", hint: "fortified, unsweetened", kcal: 0.15, p: 0.004, c: 0.006, f: 0.012 },
    yogurt: { label: "0% Greek yogurt", unit: "g", hint: "0% fat", kcal: 0.59, p: 0.103, c: 0.036, f: 0.004 },
    almondButter: { label: "Almond butter", unit: "g", hint: "", kcal: 6.14, p: 0.21, c: 0.19, f: 0.56 },
    honey: { label: "Honey", unit: "g", hint: "", kcal: 3.04, p: 0.003, c: 0.824, f: 0 },
    rice: { label: "Cooked white rice", unit: "g", hint: "weighed after cooking", kcal: 1.3, p: 0.027, c: 0.282, f: 0.003 },
    lentils: { label: "Cooked lentils", unit: "g", hint: "after cooking", kcal: 1.16, p: 0.09, c: 0.201, f: 0.004 },
    veg: { label: "Vegetables", unit: "g", hint: "broccoli, peppers, or tomatoes", kcal: 0.3, p: 0.02, c: 0.05, f: 0.003 },
    chicken: { label: "Cooked chicken breast", unit: "g", hint: "skinless, after cooking", kcal: 1.65, p: 0.31, c: 0, f: 0.036 },
    fish: { label: "Cooked white fish", unit: "g", hint: "cod, pollock, or tilapia, after cooking", kcal: 1.05, p: 0.23, c: 0, f: 0.009 },
    oil: { label: "Olive oil", unit: "ml", hint: "", kcal: 8.87, p: 0, c: 0, f: 0.98 },
    banana: { label: "Banana", unit: "g", hint: "1 medium = 118 g peeled", kcal: 0.89, p: 0.011, c: 0.229, f: 0.003 },
    eggWhite: { label: "Liquid egg whites", unit: "g", hint: "weighed before cooking", kcal: 0.52, p: 0.11, c: 0.007, f: 0.002 },
    oats: { label: "Dry rolled oats", unit: "g", hint: "weighed before cooking", kcal: 3.79, p: 0.132, c: 0.677, f: 0.065 },
    berries: { label: "Berries", unit: "g", hint: "", kcal: 0.43, p: 0.007, c: 0.1, f: 0.003 },
    almonds: { label: "Almonds", unit: "g", hint: "", kcal: 5.79, p: 0.21, c: 0.22, f: 0.5 },
    beef: { label: "Cooked 90% lean beef", unit: "g", hint: "after cooking", kcal: 2.15, p: 0.26, c: 0, f: 0.12 },
    bun: { label: "Bun", unit: "g", hint: "", kcal: 2.7, p: 0.09, c: 0.49, f: 0.04 },
    potato: { label: "Cooked potato", unit: "g", hint: "after cooking", kcal: 0.87, p: 0.019, c: 0.2, f: 0.001 },
    chocolate: { label: "70% dark chocolate", unit: "g", hint: "1 square = 10 g", kcal: 5.98, p: 0.08, c: 0.46, f: 0.43 },
    creatine: { label: "Creatine monohydrate", unit: "g", hint: "with Meal 1, once a day", kcal: 0, p: 0, c: 0, f: 0 }
  };

  var START = {
    lower: { kcal: 1990, p: 155, c: 212, f: 57 },
    lifting: { kcal: 2200, p: 159, c: 261, f: 58 },
    high: { kcal: 2350, p: 159, c: 263, f: 75 }
  };

  var KCAL_FLOOR = { lower: 1600, lifting: 1750, high: 1850 };
  var FAT_FLOOR = 45;
  var MIN_WEIGH_INS = 5;
  var MAX_DELTA = 200;
  var KCAL_PER_TENTH_KG = 110;
  var DAY_KEYS = ["lower", "lifting", "high"];

  var DAY_LABELS = {
    lower: "Lower day",
    lifting: "Lifting day",
    high: "High day"
  };

  var MENUS = {
    lower: [
      { meal: "Meal 1", food: "eggs", amount: 2 },
      { meal: "Meal 1", food: "whey", amount: 45 },
      { meal: "Meal 1", food: "almondMilk", amount: 300 },
      { meal: "Meal 2", food: "yogurt", amount: 200 },
      { meal: "Meal 2", food: "almondButter", amount: 30 },
      { meal: "Meal 2", food: "honey", amount: 15 },
      { meal: "Meal 2", food: "rice", amount: 190 },
      { meal: "Meal 2", food: "berries", amount: 80 },
      { meal: "Meal 2", food: "veg", amount: 150 },
      { meal: "Meal 3", food: "chicken", amount: 140 },
      { meal: "Meal 3", food: "lentils", amount: 150 },
      { meal: "Meal 3", food: "rice", amount: 255 },
      { meal: "Meal 3", food: "veg", amount: 250 },
      { meal: "Meal 3", food: "oil", amount: 15 },
      { meal: "With Meal 1", food: "creatine", amount: 5 }
    ],
    lifting: [
      { meal: "Meal 1", food: "eggs", amount: 2 },
      { meal: "Meal 1", food: "whey", amount: 45 },
      { meal: "Meal 1", food: "almondMilk", amount: 300 },
      { meal: "Meal 2", food: "yogurt", amount: 200 },
      { meal: "Meal 2", food: "almondButter", amount: 30 },
      { meal: "Meal 2", food: "honey", amount: 15 },
      { meal: "Meal 2", food: "rice", amount: 230 },
      { meal: "Meal 2", food: "berries", amount: 80 },
      { meal: "Meal 2", food: "veg", amount: 150 },
      { meal: "Meal 3", food: "fish", amount: 200 },
      { meal: "Meal 3", food: "lentils", amount: 150 },
      { meal: "Meal 3", food: "rice", amount: 275 },
      { meal: "Meal 3", food: "veg", amount: 250 },
      { meal: "Meal 3", food: "oil", amount: 20 },
      { meal: "After training", food: "banana", amount: 118 },
      { meal: "With Meal 1", food: "creatine", amount: 5 }
    ],
    high: [
      { meal: "Meal 1", food: "eggs", amount: 2 },
      { meal: "Meal 1", food: "eggWhite", amount: 100 },
      { meal: "Meal 1", food: "oats", amount: 120 },
      { meal: "Meal 1", food: "berries", amount: 100 },
      { meal: "Meal 1", food: "veg", amount: 100 },
      { meal: "Meal 2", food: "yogurt", amount: 150 },
      { meal: "Meal 2", food: "almonds", amount: 20 },
      { meal: "Meal 2", food: "honey", amount: 10 },
      { meal: "Meal 2", food: "banana", amount: 118 },
      { meal: "Meal 2", food: "rice", amount: 100 },
      { meal: "Meal 2", food: "veg", amount: 100 },
      { meal: "Meal 3", food: "beef", amount: 160 },
      { meal: "Meal 3", food: "bun", amount: 50 },
      { meal: "Meal 3", food: "potato", amount: 200 },
      { meal: "Meal 3", food: "chocolate", amount: 20 },
      { meal: "Meal 3", food: "veg", amount: 150 },
      { meal: "Meal 3", food: "oil", amount: 10 },
      { meal: "Meal 4", food: "whey", amount: 45 },
      { meal: "Meal 4", food: "almondMilk", amount: 250 },
      { meal: "With Meal 1", food: "creatine", amount: 5 }
    ]
  };

  var LIFTS = [
    { id: "", label: "No lifting" },
    { id: "push", label: "Push and core" },
    { id: "pull", label: "Pull and core" },
    { id: "legs", label: "Legs" },
    { id: "functional", label: "Functional full body" }
  ];

  var TRAINING = {
    push: [
      { fig: "incline", name: "Incline dumbbell press", dose: "4 sets · leave 1 rep in the tank", how: "Set the bench on a small incline. Lie back with the dumbbells at your shoulders. Press them up until your arms are straight, then lower them." },
      { fig: "dip", name: "Dips", dose: "3 sets · leave 1 rep in the tank", how: "Hold the bars with straight arms. Bend your elbows until your shoulders drop just below them. Press back up." },
      { fig: "lateral", name: "Side raise", dose: "3 sets · then the next move", how: "Stand with a light dumbbell in each hand. Lift your arms out to the sides until they are level with your shoulders. Lower slowly.", then: true },
      { fig: "front", name: "Front raise", dose: "Same 3 sets", how: "Palms face each other. Lift the dumbbells in front of you to shoulder height, then lower them." },
      { fig: "overhead", name: "Overhead extension", dose: "One round, no rest between these three", how: "Hold one dumbbell overhead with both hands. Bend your elbows and lower it behind your head. Straighten your arms.", then: true },
      { fig: "pushdown", name: "Cable pushdown", dose: "Same round", how: "Stand at the cable. Keep your elbows against your sides. Straighten your arms down, then let them bend.", then: true },
      { fig: "pushup", name: "Close pushup", dose: "Same round, then rest", how: "Hands just inside your shoulders. Lower your chest to the floor with elbows close to your ribs, then press up." },
      { fig: "crunch", name: "Kneeling cable crunch", dose: "Core", how: "Kneel facing away from the cable and hold the rope beside your head. Curl your ribs down toward your hips." },
      { fig: "legraise", name: "Lying leg raise", dose: "Core", how: "Lie on your back with your legs straight. Raise them until they point at the ceiling. Lower them until they hover just above the floor." },
      { fig: "twist", name: "Russian twist", dose: "Core", how: "Sit, lean back a little, and keep your heels down. Turn your chest from one side to the other." }
    ],
    pull: [
      { fig: "pullover", name: "Cable pullover", dose: "3 sets", how: "Lie on a bench facing the high cable. Start with your arms overhead. Pull the bar in an arc until it is over your chest. Keep a small bend in your elbows." },
      { fig: "barbellrow", name: "Bent-over barbell row", dose: "4 sets · palms down · leave 1 rep in the tank", how: "Bend at your hips until your back is flat and almost level. Pull the bar into your lower ribs, then lower it." },
      { fig: "dbrow", name: "One-arm dumbbell row", dose: "2 sets", how: "Put one hand and one knee on a bench. Let the dumbbell hang. Pull it up to your hip, then lower it." },
      { fig: "cablerow", name: "Seated cable row", dose: "2 sets · leave 1 rep in the tank", how: "Sit tall with your arms straight toward the cable. Pull the handle into your stomach, then let your arms straighten." },
      { fig: "pulldown", name: "Lat pulldown", dose: "2 sets · then the next move", how: "Sit and pull the bar down to your upper chest. Squeeze your shoulder blades, then let the bar rise.", then: true },
      { fig: "upright", name: "Upright row", dose: "2 sets", how: "Stand and hold the bar with your hands close together. Pull it up to your chest by lifting your elbows out to the sides." },
      { fig: "curl", name: "Incline curl", dose: "3 sets · then the next move", how: "Lie back on a small incline with your arms hanging. Curl the dumbbells up without swinging, then lower them.", then: true },
      { fig: "hammer", name: "Hammer curl", dose: "3 sets", how: "Keep your palms facing each other. Curl one arm, then the other." },
      { fig: "roller", name: "Ab roller", dose: "Core", how: "Kneel and hold the wheel under your shoulders. Roll forward until your body is long, then pull back. Stop before your lower back sags." },
      { fig: "plank", name: "Plank", dose: "Core", how: "Rest on your forearms and toes. Make a straight line from your head to your heels and hold it." },
      { fig: "climber", name: "Mountain climber", dose: "Core", how: "Start in a pushup position. Drive one knee toward your chest, then switch. Keep your hips low." }
    ],
    legs: [
      { fig: "goblet", name: "Goblet squat", dose: "4 sets · leave 1 rep in the tank", how: "Hold one dumbbell against your chest. Sit down between your heels until your hips are at least as low as your knees, then stand up." },
      { fig: "rdl", name: "Romanian deadlift", dose: "3 sets · leave 1 rep in the tank", how: "Hold the dumbbells in front of your thighs. Push your hips back and slide the weights down your legs until the back of your thighs stretch. Stand by pushing your hips forward. Keep your back flat." },
      { fig: "lunge", name: "Reverse lunge", dose: "3 sets · 15 reps each leg", how: "Step one foot backward and lower until the back knee nearly touches the floor. Drive through the front foot to stand." },
      { fig: "stepup", name: "Step-up", dose: "2 sets", how: "Put one foot on a bench. Drive through that foot until you are standing on the bench. Step down with control, then switch legs." }
    ],
    functional: [
      { fig: "pullup", name: "Pull-up", dose: "30 reps in total", how: "Hang from the bar with straight arms. Pull until your chin is over the bar. Rest when you need to, and keep going until you reach 30." },
      { fig: "swing", name: "Kettlebell swing", dose: "3 rounds · then the next move", how: "Push your hips back, then snap them forward so the kettlebell floats to chest height. Keep your arms loose. Switch hands each rep.", then: true },
      { fig: "thruster", name: "Squat to overhead press", dose: "Same 3 rounds", how: "Hold the kettlebell at your shoulder. Squat down, then stand and press it overhead in the same breath." },
      { fig: "burpee", name: "Burpee with a pushup", dose: "3 sets · then the next move", how: "Drop to the floor, do one pushup, jump your feet in, and stand up.", then: true },
      { fig: "slam", name: "Medicine-ball slam", dose: "3 sets · then the next move", how: "Lift the ball overhead and throw it into the floor. Pick it up and repeat.", then: true },
      { fig: "oblique", name: "Oblique twist", dose: "Same 3 sets", how: "Hold the ball at your chest. Turn your shoulders from one side to the other. Keep your hips facing forward." }
    ]
  };

  var ORIGINAL = {
    lower: [
      "Meal 1: 2 eggs, 1 scoop protein, 250 ml almond milk",
      "Meal 2: 200 g Greek yogurt, 15 g almond butter, 10 g honey",
      "Meal 3: 125 g lean meat, 100 g rice, vegetables with no amount",
      "Post-workout: 1 scoop protein, 1 piece of fruit, 5 g creatine"
    ],
    high: [
      "Meal 1: 2 eggs, 150 g egg whites, 50 g oats or toast, 80 g berries",
      "Meal 2: 200 g 0% Greek yogurt, 25 g nuts, 15 g honey, 1 piece of fruit",
      "Meal 3: steak or burger plus dessert, default 1,100 kcal",
      "Meal 4: 1 scoop protein, 500 ml almond milk, 1 square of chocolate"
    ]
  };

  function cloneDays(days) {
    var out = {};
    DAY_KEYS.forEach(function (key) {
      out[key] = { kcal: days[key].kcal, p: days[key].p, c: days[key].c, f: days[key].f };
    });
    return out;
  }

  function menuCopy(dayType) {
    return MENUS[dayType].map(function (line) {
      return { meal: line.meal, food: line.food, amount: line.amount };
    });
  }

  function sumFoods(lines) {
    var acc = { kcal: 0, p: 0, c: 0, f: 0 };
    (lines || []).forEach(function (line) {
      var food = FOODS[line.food];
      var n = Number(line.amount);
      if (!food || !isFinite(n) || n < 0) return;
      acc.kcal += food.kcal * n;
      acc.p += food.p * n;
      acc.c += food.c * n;
      acc.f += food.f * n;
    });
    return acc;
  }

  function roundMacros(m) {
    return {
      kcal: Math.round(m.kcal),
      p: Math.round(m.p),
      c: Math.round(m.c),
      f: Math.round(m.f)
    };
  }

  function isoDate(d) {
    var z = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
    return z.toISOString().slice(0, 10);
  }

  function todayIso() {
    return isoDate(new Date());
  }

  function parseDate(iso) {
    return new Date(iso + "T12:00:00");
  }

  function addDays(iso, n) {
    var d = parseDate(iso);
    d.setDate(d.getDate() + n);
    return isoDate(d);
  }

  function mondayOf(iso) {
    var d = parseDate(iso);
    var day = d.getDay();
    var diff = day === 0 ? -6 : 1 - day;
    d.setDate(d.getDate() + diff);
    return isoDate(d);
  }

  function weekDates(weekStart) {
    var dates = [];
    for (var i = 0; i < 7; i++) dates.push(addDays(weekStart, i));
    return dates;
  }

  function formatRange(weekStart) {
    var end = addDays(weekStart, 6);
    return weekStart.slice(5) + " to " + end.slice(5);
  }

  function weekAverage(days, weekStart) {
    var weights = [];
    weekDates(weekStart).forEach(function (date) {
      var day = days[date];
      if (day && typeof day.weightKg === "number" && day.weightKg > 0) weights.push(day.weightKg);
    });
    if (!weights.length) return { avg: null, count: 0, enough: false };
    var avg = weights.reduce(function (a, b) { return a + b; }, 0) / weights.length;
    return { avg: avg, count: weights.length, enough: weights.length >= MIN_WEIGH_INS };
  }

  function reviewableStarts(today) {
    var thisMonday = mondayOf(today);
    var starts = [];
    if (today >= addDays(thisMonday, 6)) starts.push(thisMonday);
    for (var i = 1; i <= 20; i++) starts.push(addDays(thisMonday, -7 * i));
    return starts;
  }

  function shiftDay(cur, delta) {
    if (!delta) return { kcal: cur.kcal, p: cur.p, c: cur.c, f: cur.f };
    var fatDeltaKcal = delta * 0.3;
    var carbDeltaKcal = delta * 0.7;
    var f = Math.round(cur.f + fatDeltaKcal / 9);
    if (f < FAT_FLOOR) {
      var usedFatKcal = (FAT_FLOOR - cur.f) * 9;
      f = FAT_FLOOR;
      carbDeltaKcal = delta - usedFatKcal;
    }
    var c = Math.round(cur.c + carbDeltaKcal / 4);
    if (c < 0) c = 0;
    return { kcal: cur.kcal + delta, p: cur.p, c: c, f: f };
  }

  function allowedDelta(current, raw) {
    var d = Math.max(-MAX_DELTA, Math.min(MAX_DELTA, raw));
    if (d < 0) {
      DAY_KEYS.forEach(function (key) {
        var room = current[key].kcal - KCAL_FLOOR[key];
        d = Math.max(d, -Math.max(0, room));
      });
    }
    return Math.round(d);
  }

  function proposalFromAverages(prevAvg, thisAvg, currentDays) {
    var loss = prevAvg - thisAvg;
    var low = thisAvg * 0.005;
    var high = thisAvg * 0.01;
    var raw = 0;
    var reason = "Loss is inside 0.5–1% of body weight, so the targets stay.";
    if (loss > high + 1e-9) {
      raw = Math.min(MAX_DELTA, Math.round(((loss - high) / 0.1) * KCAL_PER_TENTH_KG));
      reason = "The weekly average fell faster than 1% of body weight, so calories go up. Protein stays. Most of the extra calories go to carbohydrate, and some to fat.";
    } else if (loss < low - 1e-9) {
      raw = -Math.min(MAX_DELTA, Math.round(((low - loss) / 0.1) * KCAL_PER_TENTH_KG));
      reason = loss <= 0
        ? "The weekly average was flat or up, so calories come down. Protein stays. The cut comes mostly from carbohydrate, and some from fat."
        : "The weekly average fell slower than 0.5% of body weight, so calories come down. Protein stays. The cut comes mostly from carbohydrate, and some from fat.";
    }
    var delta = allowedDelta(currentDays, raw);
    if (raw !== 0 && delta === 0) {
      reason = "The rate is outside the band, and the calorie floor stops a further cut. The lower day stays at or above " + KCAL_FLOOR.lower + " kcal.";
    } else if (raw < 0 && delta !== raw) {
      reason += " The cut stops at the floor, so the lower day stays at or above " + KCAL_FLOOR.lower + " kcal.";
    }
    var days = {};
    DAY_KEYS.forEach(function (key) {
      days[key] = shiftDay(currentDays[key], delta);
    });
    return {
      prevAvg: prevAvg,
      thisAvg: thisAvg,
      loss: loss,
      bandLow: low,
      bandHigh: high,
      deltaKcal: delta,
      days: days,
      reason: reason
    };
  }

  function targetsForDate(targetsByWeek, iso) {
    var monday = mondayOf(iso);
    var keys = Object.keys(targetsByWeek || {}).filter(function (key) {
      return key <= monday;
    }).sort();
    if (!keys.length) {
      return { weekStart: null, status: "baseline", days: cloneDays(START), previousDays: null };
    }
    return targetsByWeek[keys[keys.length - 1]];
  }

  function pendingProposal(days, decisions, targetsByWeek, today) {
    var starts = reviewableStarts(today);
    for (var i = 0; i < starts.length; i++) {
      var weekStart = starts[i];
      var current = weekAverage(days, weekStart);
      var prevStart = addDays(weekStart, -7);
      var prev = weekAverage(days, prevStart);
      if (!current.enough || !prev.enough) continue;
      if (decisions && decisions[weekStart]) return null;
      var active = targetsForDate(targetsByWeek, weekStart);
      var proposal = proposalFromAverages(prev.avg, current.avg, active.days);
      proposal.reviewedWeek = weekStart;
      proposal.previousWeek = prevStart;
      proposal.appliesTo = addDays(weekStart, 7);
      proposal.counts = { reviewed: current.count, previous: prev.count };
      proposal.previousDays = cloneDays(active.days);
      return proposal;
    }
    return null;
  }

  function sameFoods(a, b) {
    if (!a || !b || a.length !== b.length) return false;
    for (var i = 0; i < a.length; i++) {
      if (a[i].food !== b[i].food || a[i].meal !== b[i].meal || Number(a[i].amount) !== Number(b[i].amount)) return false;
    }
    return true;
  }

  root.HubPlan = {
    FOODS: FOODS,
    START: START,
    MENUS: MENUS,
    LIFTS: LIFTS,
    TRAINING: TRAINING,
    ORIGINAL: ORIGINAL,
    DAY_KEYS: DAY_KEYS,
    DAY_LABELS: DAY_LABELS,
    MIN_WEIGH_INS: MIN_WEIGH_INS,
    KCAL_FLOOR: KCAL_FLOOR,
    START_KG: 91,
    GOAL_KG: 80,
    cloneDays: cloneDays,
    menuCopy: menuCopy,
    sumFoods: sumFoods,
    roundMacros: roundMacros,
    todayIso: todayIso,
    addDays: addDays,
    mondayOf: mondayOf,
    weekDates: weekDates,
    formatRange: formatRange,
    weekAverage: weekAverage,
    proposalFromAverages: proposalFromAverages,
    targetsForDate: targetsForDate,
    pendingProposal: pendingProposal,
    sameFoods: sameFoods
  };
})(typeof window !== "undefined" ? window : globalThis);
