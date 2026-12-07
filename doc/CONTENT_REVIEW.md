# Content review

Review of the written plan in [original-program.md](original-program.md) and `index.html`, before any further build. The page does not state a daily calorie target. The figures below are estimates from the default slider portions and ordinary reference values. They are not a personal diet prescription. Age, sex, and height are not in the project, so maintenance calories stay a range.

## Calorie analysis

Assumptions behind the totals: a large egg is about 50 g, one scoop is 30 g of whey, almond milk is unsweetened, Greek yogurt is 0% on both days, lean meat is cooked chicken breast, rice is cooked white rice, fruit is one medium banana, oats are dry, nuts are almonds, and one chocolate square is 10 g. Vegetables are unweighed and left out. Packaged foods can move a total by roughly 10%.

| Day | Default portions | Estimate |
|---|---|---|
| Low-carb day (6 days) | Eggs, whey, almond milk, yogurt, almond butter, honey, meat, rice, fruit, creatine | About **1,100 kcal**. About **130 g protein**, 82 g carbohydrate, 30 g fat |
| High day (1 day) | The low-pattern breakfast and yogurt bowl, plus a 1,100 kcal cheat meal and the optional shake | About **2,230 kcal** when the cheat meal is 1,100 kcal |
| Week | Six low days and one high day | About **1,260 kcal** per day |

The high day's protein, carbohydrate, and fat cannot be stated exactly. The cheat meal (steak or burger, plus dessert) has no weighed foods. Breakfast, the yogurt bowl, and the optional shake are about 1,130 kcal before that meal.

Two undefined choices move the total a lot. Dry rice at 100 g is about 365 kcal, against about 130 kcal cooked. Full-fat yogurt is far above 0% yogurt.

This is a low-calorie diet. It is above the very-low-calorie line, which starts under 800 kcal. The [NHLBI practical guide](https://www.nhlbi.nih.gov/files/docs/guidelines/prctgd_c.pdf) describes low-calorie diets of about 1,000–1,200 kcal for most women and 1,200–1,600 kcal for men, with the higher band also fitting women over about 75 kg or people who exercise. Six days near 1,100 kcal, and a weekly average near 1,260 kcal, sit at or under the bottom of that band for an adult at 91 kg who also trains. Training pushes intake up, not down.

## What is sound

- Protein near **130 g** on the low day (about 1.4 g per kilogram at 91 kg), eaten several times in servings of roughly 24–40 g. That matches the bottom of the usual range for people who train. During a cut, a higher intake holds muscle better.
- **Creatine monohydrate at 5 g** matches a standard daily maintenance dose. The dose works when it is taken every day. The page prints it on the low-carb day only.
- The **four-day lifting split** (push, pull, legs, functional) uses real equipment and covers the main patterns.
- Water at 3 litres is a reasonable personal target at this body weight.
- The 30-seconds-on, 1-minute-off interval format is a normal work-to-rest setup.
- The page makes no detox, fat-burner, or spot-reduction claim.

## Weight-loss rate

The goal is **11 kg**, from **91 kg to 80 kg**, about 12% of starting weight. That loss is reasonable over a few months.

A usual rate is about **0.5–1% of body weight per week**, here about 0.5–0.9 kg per week, which is roughly 12–22 weeks for 11 kg. A moderate deficit is about 500–750 kcal under maintenance.

For many adults at 91 kg who lift four days and do intervals three days, maintenance often lands around 2,400–3,000 kcal. Against a 1,260 kcal average, the deficit is roughly 1,100–1,700 kcal a day, or about 1.0–1.5 kg a week. The plan would likely exceed the 0.5–1% per week rate. The first fortnight can look faster because of water and glycogen.

## Change before any build

1. **Raise the food.** Do not encode 1,100 kcal as the recommended low day. Set intake from a moderate deficit once age, sex, and height are known.
2. **Define every unit.** Scoop weight, fruit weight, chocolate square, cooked versus raw for meat and rice, yogurt fat percent, and whether almond milk is unsweetened. Oats and toast should not share one silent slider.
3. **Add vegetables** with a real amount. As written they are "included" and do not count, so fiber is likely far under a usual day.
4. **Take 5 g creatine every day**, including the high day and rest days. Keep the 3 litre water target.

Also, before building a daily tool: cap the cheat meal at the written 1,000–1,200 kcal (the slider currently allows 800–1,500), name which training day is the high day and where the three interval sessions sit, and log weight weekly against 91 kg and 80 kg.

`index.html` was left unchanged when this note was added.

The later daily weigh-in, weekly average, and macro-only adjustments are specified in [ADAPTIVE_PLAN.md](ADAPTIVE_PLAN.md) and are what the current page uses. This review stays the record of why the original portions were too low.
