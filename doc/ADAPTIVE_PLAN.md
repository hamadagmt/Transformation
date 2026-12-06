# Adaptive macro tracking

Design requirement for a later app or platform. Do not add this to `index.html`.

## What the user wants

A daily tracker:

1. The user weighs in each day.
2. The app computes a weekly average weight from those weigh-ins.
3. From that average, the app proposes adjusted **macro targets** for the next few days.

Macros only. The proposal changes calorie, protein, carbohydrate, and fat targets. It does not rewrite the meal list, the four-day lifting split, the interval sessions, creatine, or the water target.

## How it should behave

- Each entry is a date and a weight in kilograms. The starting point is 91 kg and the goal is 80 kg.
- The weekly average is the mean of the weigh-ins in the last seven days. Missing days are left out of the mean. One weigh-in is not enough to change targets. The first proposal waits until a week of weights exists, so a single heavy or light day does not move the plan.
- Compare this week's average with the previous week's average. That change is the rate.
- The app **proposes** new macro targets for about the next three days. The user accepts them or keeps the current targets. Nothing changes silently.
- Protein stays the anchor. Calorie changes land on carbohydrate and fat.
- If the weekly average is falling faster than about 0.5–1% of body weight per week, propose more calories. If the average is flat or up after a full week of logs, propose a small calorie cut. The numbers in [CONTENT_REVIEW.md](CONTENT_REVIEW.md) are why: the written portions are already near 1,100 kcal on low days, and the adaptive feature must not treat that as the floor.
- Starting macro targets come from the revised plan, after portions are raised and units are defined. This feature adjusts those targets. It does not invent the first ones from the current sliders.

## Out of scope for the current page

`index.html` stays a static plan with sliders and a notes box. No weigh-in form, no weekly average, and no macro proposal until a real app or platform is built.
