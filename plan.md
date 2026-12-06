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
- `doc/ADAPTIVE_PLAN.md` — the later weigh-in feature
- `doc/PROPOSED_PORTIONS.md` — corrected portions, written and waiting for review

Root `README.md` is a short project readme: what this is, a pointer to `index.html`, and links into `doc/`. `plan.md` stays in the root. `index.html` stays unchanged. `doc/PROPOSED_PORTIONS.md` now exists (about 1,870 / 2,080 / 2,180 kcal). It is not applied to the page.

## 3. Adaptive tracking — specified, not built

`doc/ADAPTIVE_PLAN.md` holds the weigh-in rule: daily weight, weekly average, macro-only changes. `doc/INTERACTIVE_SPEC.md` is the page spec that uses that rule. The page would let the user read the original program and the proposed portions, log food and training each day, and set next week's calorie and macro targets from the weekly average weight. An earlier attempt to build that page was halted. `index.html` was not changed.

## 4. Next steps

1. Treat `doc/INTERACTIVE_SPEC.md` as the next step before any build. Do not change `index.html` until that spec is the guide for the work.
2. The starting menus in that spec are `doc/PROPOSED_PORTIONS.md` (about 1,870 / 2,080 / 2,180 kcal, protein near 130 g, 5 g creatine every day).
3. Build the page from the spec: read the program, log each day, then adjust next week's macros only, using `doc/ADAPTIVE_PLAN.md`.
