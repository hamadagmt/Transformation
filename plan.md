# Project plan

Single-page hub for the weight-loss and nutrition program. The working page is `index.html`. Do not change that page until `doc/INTERACTIVE_SPEC.md` is the guide for the build.

## 1. Content verification — done

The review is written in `doc/CONTENT_REVIEW.md`. Findings:

- Low days are about 1,100 kcal, the high day about 2,230 kcal, and the week averages about 1,260 kcal. No daily calorie target is stated on the page. That is low for someone at 91 kg who trains most days.
- Scoop, piece, and square have no weight. Cooked versus raw is undefined. Vegetables have no amount.
- Sound pieces to keep: protein near 130 g, 5 g creatine, and the four-day lifting split.
- The 11 kg goal (91 kg to 80 kg) is reasonable over a few months. These portions would likely drop weight faster than about 0.5–1% of body weight per week.
- Fixes to make before any build: raise the food, define every unit, add vegetables, take 5 g creatine every day.

## 2. Documentation — done

- `doc/original-program.md` — the original program, moved out of the root README
- `doc/CONTENT_REVIEW.md` — the review
- `doc/ADAPTIVE_PLAN.md` — weekly weight average changes macros only, including the step size now used on the page
- `doc/PROPOSED_PORTIONS.md` — the working menus (about 1,870 / 2,080 / 2,180 kcal)

Root `README.md` is a short project readme. `plan.md` stays in the root.

## 3. Adaptive tracking — on the page

`index.html` reads the working plan and the earlier lists, logs each day, and proposes next week's calorie and macro targets from the weekly average weight. The rule is in `doc/ADAPTIVE_PLAN.md`: at least 5 weigh-ins in each of two weeks, protein stays near 160 g, a change is at most 200 kcal, and nothing moves until the user accepts it. The menus are fitted to a 41-year-old man, 175 cm, 91 kg. About two months at this pace lands near 85 kg. 80 kg remains the later goal.

The browser keeps a copy of the log. The same log on a phone and a computer needs the Supabase project in `supabase/schema.sql`. The project URL and anon key stay in the browser.

## 4. Next steps

1. Create the Supabase project, run `supabase/schema.sql`, and sign in on the phone and on the computer.
2. Publish this page when the phone should pick it up. The live site stays on the previous file until this folder is pushed.
