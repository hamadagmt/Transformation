# Adaptive macro tracking

The daily page uses this rule. Weekly weight changes calorie, carbohydrate, and fat targets only. Protein stays. The meal list, the four-day lifting split, the interval sessions, creatine, and the water target stay as written.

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
- If the weekly average is falling faster than about 0.5–1% of body weight per week, propose more calories. If the average is flat, up, or falling slower than 0.5%, propose a calorie cut. The numbers in [CONTENT_REVIEW.md](CONTENT_REVIEW.md) are why: the old written portions were near 1,100 kcal on low days, and this feature must not treat that as the floor.
- Starting macro targets come from [PROPOSED_PORTIONS.md](PROPOSED_PORTIONS.md): about 1,990 / 2,200 / 2,350 kcal, protein 155 / 159 / 159 g, for a 41-year-old man at 175 cm and 91 kg. This feature adjusts those targets. It does not invent the first ones from the old sliders. Protein grams stay at that anchor.

## Step size

A week counts when it has at least 5 weigh-ins. The rate is the previous week's average minus this week's average.

- The band is 0.5–1% of the latest weekly average.
- Each 0.1 kg outside that band moves the day by 110 kcal.
- One week changes calories by at most 200 kcal, up or down.
- Protein grams stay at the starting anchor for that day type.
- About 70% of the calorie change goes to carbohydrate and about 30% to fat. Fat does not go below 45 g. The lower day does not go below 1,600 kcal, the lifting day below 1,750 kcal, or the high day below 1,850 kcal.
- The page proposes the change. The user accepts it or keeps the current targets. The previous targets stay available to put back.
- The first proposal waits until two weeks each have at least 5 weigh-ins. On a Sunday, the week that is ending can be the week under review.
