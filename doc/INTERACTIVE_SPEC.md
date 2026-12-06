# Interactive page spec

Build this only after this file is the agreed guide. An earlier pass at the page was halted. Do not change `index.html` while this spec is still the next step.

The page has three jobs. It stays one page, in the same visual style as the current hub.

## 1. Read the program

The user can read the portions without editing them by accident.

- [original-program.md](original-program.md) — the program as first written: week shape, the old portion lists, the four lifting days, intervals, water, and creatine.
- [PROPOSED_PORTIONS.md](PROPOSED_PORTIONS.md) — the corrected menus. These are the starting targets: about 1,870 kcal on an interval day, about 2,080 kcal on a lifting day, about 2,180 kcal on the high day, protein near 130 g, and 5 g creatine every day. Every food uses the defined weight (cooked or raw, scoop grams, piece grams).

Show both. Label the proposed menus as the working plan and the original lists as the earlier version.

## 2. Daily tracker

Each day the user logs what actually happened.

- Date.
- Weight in kilograms. Start 91 kg. Goal 80 kg.
- What they ate: the foods and amounts for that day, against the menu for that day type (interval, lifting, or high).
- What they did: the lifting day (push, pull, legs, or functional), the interval session, or neither.

The log is a record. Saving a day does not rewrite the meal list, the four-day split, the intervals, creatine, or the 3 litre water target.

## 3. Next week's macros

This is the logic in [ADAPTIVE_PLAN.md](ADAPTIVE_PLAN.md), applied to the **next week**.

- The weekly average weight is the mean of the weigh-ins in that week. Days with no weight are left out. One weigh-in does not move the targets. The first change waits until a week of weights exists.
- Compare that average with the previous week's average. That difference is the rate.
- From the rate, set calorie, protein, carbohydrate, and fat targets for the next week. Macros only.
- Protein stays the anchor. Calorie changes land on carbohydrate and fat.
- If the average is falling faster than about 0.5–1% of body weight per week, raise calories. If the average is flat or up after a full week of logs, make a small calorie cut.
- Do not use the old 1,100 kcal low day as the floor. Starting targets come from [PROPOSED_PORTIONS.md](PROPOSED_PORTIONS.md).
- Keep the previous week's targets so the user can put them back. The food log and the training log do not change when the targets move.

No other adaptive behavior. The page does not invent a new training week or a new meal pattern.
