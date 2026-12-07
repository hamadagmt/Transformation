# Original program

This file is the program as first written. The live page now logs the day and uses the portions in [PROPOSED_PORTIONS.md](PROPOSED_PORTIONS.md). The lists below are the earlier version.

Personal plan to go from **91 kg** to **80 kg** with carb cycling, a 4-day gym split, and three short interval sessions.

The working page is [`index.html`](../index.html) in the project root.

## Where this lives

| | |
|---|---|
| Folder | `G:\My Drive\2.CodePrograming\MyProjects\transformation-hub` |
| Cloud | Google Drive for **hamadagmt@gmail.com** (`G:\My Drive`) |
| Page | `index.html` |
| Git | This folder is its own repository. Nothing has been committed yet. |

Open the plan by double-clicking `index.html` in the project root.

The whole `G:\My Drive` folder is also a Git repository. This project is a separate repository inside it. Work and commit from this folder.

## What the page does

Four tabs:

1. **Carb Cycling Nutrition** — portion sliders for the low-carb days and the high day. **Save Quantities** stores the slider values. **Reset Defaults** clears them and reloads the page.
2. **Training Split** — the four lifting days, as written. Nothing is logged or checked off.
3. **Supplements & Rules** — water, creatine, and cardio.
4. **Progress & Notes** — one free-text note. **Save Notes** stores it.

Saves use the browser’s `localStorage` on this computer. They are not written into `index.html` and they are not synced by Google Drive. Another browser, or another PC, starts blank.

## The plan as written

This is a weekly template for one person: food lists with portion ranges, and a gym exercise list. It does not total calories or macros, and it does not assign days of the week.

### Week shape

- **6 days:** the low-carb meal pattern.
- **1 day:** the high-carb / cheat pattern, and that day must be a training day.
- **4 days:** weight training.
- **3 sessions:** 20-minute intervals (30 seconds on, 1 minute off).

The page does not say which lifting day is the high day, or which days get cardio. A full week is four lifts plus three cardio sessions across seven days, so some days stack both unless a session is dropped.

### Low-carb day (default portions)

| Slot | Food | Default | Slider range |
|---|---|---|---|
| Meal 1 | Whole eggs | 2 | 1–4 |
| Meal 1 | Protein powder | 1 scoop | 0.5–2 scoops |
| Meal 1 | Almond milk | 250 ml | 100–500 ml |
| Meal 2 | Greek yogurt | 200 g | 100–300 g |
| Meal 2 | Almond butter | 15 g | 5–30 g |
| Meal 2 | Honey | 10 g | 0–25 g |
| Meal 3 | Lean meat | 125 g | 80–250 g |
| Meal 3 | Rice | 100 g | 50–200 g |
| Meal 3 | Vegetables | included | no amount |
| Post-workout | Protein powder | 1 scoop | 0.5–2 scoops |
| Post-workout | Fruit | 1 piece | 1–3 |
| Post-workout | Creatine monohydrate | 5 g | fixed |

The low-carb note says this follows the trainer’s updated layout (meals 1–3 plus the post-workout shake). The trainer source is not in this folder.

### High-carb and cheat day (default portions)

| Slot | Food | Default | Slider range |
|---|---|---|---|
| Meal 1 | Whole eggs | 2 | 1–4 |
| Meal 1 | Egg whites | 150 g | 50–250 g |
| Meal 1 | Dry oats or toast | 50 g | 30–100 g |
| Meal 1 | Berries | 80 g | 30–150 g |
| Meal 2, pre-workout | 0% Greek yogurt | 200 g | 100–300 g |
| Meal 2 | Unsalted nuts | 25 g | 10–50 g |
| Meal 2 | Organic honey | 15 g | 5–25 g |
| Meal 2 | Fruit | 1 piece | 1–3 |
| Meal 3 | Steak or burger, plus dessert | 1,100 kcal | 800–1,500 kcal |
| Meal 4, optional | Protein powder | 1 scoop | 0.5–2 scoops |
| Meal 4 | Almond milk | 500 ml | 100–500 ml |
| Meal 4 | 70% dark chocolate | 1 square | 0–3 |

The written cheat-meal rule is **1,000–1,200 kcal**. The slider allows **800–1,500 kcal**. The default, 1,100 kcal, sits inside the written rule.

### Training

Gym equipment assumed: dumbbells, a barbell, cables, a kettlebell, a medicine ball, and an ab roller.

**Day 1 — Push and core**

- Incline dumbbell press (4 sets)
- Bodyweight dips (3 sets to failure)
- Lateral dumbbell raises superset with front hammer-grip raises (3 sets)
- Triceps giant set: overhead extensions, pushdowns, close-grip pushups
- Core: kneeling cable crunches, lying leg raises, Russian ball twists

**Day 2 — Pull and core**

- Cable pullovers (3 sets) and bent overhand barbell rows (4 sets)
- Bent-over dumbbell rows (2 sets) and seated cable rows (2 sets)
- Lat pulldowns superset with upright cable or barbell rows (2 sets)
- Incline-bench dumbbell curls superset with alternating hammer curls (3 sets)
- Core: ab roller, planks, mountain climbers

**Day 3 — Legs**

- Dumbbell goblet squats (4 sets)
- Romanian deadlifts (3 sets)
- Reverse lunges (3 sets, 15 reps per side) and step-ups (2 sets)

**Day 4 — Functional full body**

- Pull-ups (30 reps total)
- Alternating kettlebell swings superset with a squat and overhead kettlebell press (3 rounds)
- Burpee and pushup superset (3 sets), and medicine-ball slams superset with oblique twists

Reps are specified only for reverse lunges (15 per side) and pull-ups (30 total). Dips are to failure. Every other exercise is sets only. There is no load, rest time, or rule for adding weight. Day 3 has no core work.

### Daily rules

- Water: at least 3 litres.
- Creatine: 5 g after training, in the post-workout shake. That line is on the low-carb day only. The high day does not mention creatine.
- Cardio: 3 sessions per week, as above.

### Progress

The goal is an 11 kg loss. There is no deadline, no weekly rate, and no weigh-in log. Progress is a single note.

## Gaps in the written plan

These are missing or inconsistent in the content, independent of which interface we build.

- **Portions are not fully defined.** “Scoop”, “piece”, and “square” have no weight. Rice and meat do not say cooked or raw. Low-day yogurt has no fat percentage (the high day specifies 0%). Almond milk does not say unsweetened. Oats and toast share one slider. Dry versus cooked rice changes that meal by a large amount.
- **Nothing is totaled.** Sliders change amounts only. The page never shows calories, protein, carbohydrate, or fat for a day.
- **The high day is mostly one large meal.** Outside the cheat meal, the day is breakfast plus a yogurt bowl. The calorie jump is the 1,100 kcal meal, not a broadly higher-carb menu.
- **The week has no calendar.** Which of the four lifts is the high day, and where the three cardio sessions sit, is unstated.
- **Training has no progression.** Sets are listed. Loads, reps, and when to increase them are not.
- **The rules tab is thinner than its title.** It contains water, creatine, and cardio only.
- **Progress cannot show the 91 kg to 80 kg path.** One text box cannot hold a series of weekly weights.

## Not decided yet

Whether this stays an HTML page, becomes an Android app, or takes another form. That choice waits on the content: a reference sheet can stay as written; a daily tool needs a real week, defined portions, and a weight log.
