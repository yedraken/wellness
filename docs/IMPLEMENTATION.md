# Wellness implementation and continuation guide

Branch `codex/wellness-critical` started at `58658ad` (v1.11.0) of [yedraken/wellness](https://github.com/yedraken/wellness). Work in this branch. See [existing specification](SPECIFICATION-v3.md) for product context. This document sets the delivery order for the next iterations.

## Resume in Claude or another editor

> Read docs/IMPLEMENTATION.md and inspect git status, git log and the diff from the merge base with main. Keep existing user edits. Read the latest checkpoint, continue the first unfinished implementation item in priority order, run the relevant regression tests and update this checklist with evidence at each checkpoint. Then work through High before Medium. Keep data readable on existing installations. Report device checks separately from automated checks. Do not publish a release as part of development.

For a new checkout, use `git clone --branch codex/wellness-critical https://github.com/yedraken/wellness.git`. In an existing clone, fetch origin and switch to the branch when the working tree is clean. Use Node 24, npm ci, npm run typecheck, npm test, npm run build, npx playwright install chromium and npm run e2e. The browser suite also accepts ONLY as a case-insensitive step-name pattern. Run npm run e2e:desktop and npm run e2e:extension for integration changes. Android and Windows still need real-device checks. Use synthetic records and local test folders only.

## Current handoff

The six critical implementation checkpoints below are in the branch. Physical checks still gate a release. High 1 and High 2 have working first increments. Medium remains deferred. If the local checkout lacks these changes, fetch the feature branch before editing. Use the branch history to identify the last verified checkpoint.

**Next coding task** — extend the second camera to the bilateral leg press. Read the current legpress and horizontalpress poses, jointAt, alternateView and across in src/core/moves.ts. Keep the seat fixed and show foot placement and both knees from the foot end. Match knee flexion with the side view at five sampled times. Use the existing player clock, reduced-motion default and slider in src/ui/Move.tsx. Leave unilateral variants on one view until the resting foot is modelled. Add an exercise-specific case to tests/angles.test.ts and a browser case to Extra views. Check at 360 px, large text and desktop widths. Proceed to the next batch only after looking at the frames.

**Next catalogue batch** — compare the current EXERCISES list to actual station labels and movement differences. Check whether V-squat, donkey calf raise, incline cable fly, spider curl, seal row, kickstand Romanian deadlift and glute-ham raise need distinct entries. Belt squat, pendulum squat and high row already exist. Review those demos before adding close variants. Search the existing IDs and aliases first. Put a synonym in src/core/search.ts if no movement or kit change is needed. Keep a small batch reviewable in one commit. For a new station, advance kitVersion, migrate existing limited and saved secondary gyms and test a gym with only that item. Check load steps, assistance, left/right logging, instructions, mistake illustrations, favourites, workout swaps, pain exclusions and user-created exercises.

**Verification commands** for each batch

```sh
npm run typecheck
npm test -- --maxWorkers=3 --minWorkers=1
npm run build
ONLY='Dual station|Extra views|Your gym|Technique:|Swapping:|Different exercises|Backup:|Food:' npm run e2e
```

## Product boundaries

Keep local operation, no mandatory account, selectable features, no adverts, Android, Windows and browser support. Do not renumber exercises, move a saved personal record to a different lift, or overwrite a custom exercise. Keep sync v1 compatible and preserve unknown record kinds. Avoid release changes to package.json and main. Before release export a locked test backup, rehearse upgrade and restore on copies and compare counts and representative records. If a checkpoint regresses, revert its isolated commit on a development branch. Keep user data in place. Never resolve a conflict by deleting a database.

## Critical

- [x] C1. Backup and sync integrity. In src/core/merge.ts and src/app/store.ts, reject structurally broken records, retain scrubbed deletion markers beyond six months and avoid a successful merge report on failed persistence. Count actual inserts, edits and deletions in src/app/sync.ts. Test duplicates, older records, stale devices, failed writes, retry and local edits during a merge. Keep locked manual backups working. Explain the existing readable sync file in Settings. A future encrypted sync format needs explicit migration and multi-version support.
- [x] C2. Search and kit. In Picker, Kit and the shared core matchers, support commercial station labels, aliases, punctuation, alternate spellings, actual equipment and muscle filters. One pec deck station enables two separate exercises, pecdeck for chest and revpec for rear delts. Search both directions. Explain when kit hides a result. Ensure a new gym item does not silently enable itself on a saved limited gym.
- [x] C3. First exercise batch. Prioritise machines, Smith and cables with genuine differences in setup, movement or load. For each exercise define stable ID, needs alternatives, primary and secondary muscles, pattern, load type, sidedness, instructions, range, motion, common mistakes and regression tests. Check type-specific progression and count all new entries. Avoid counting aliases. The continuing catalogue target of 550–650 useful entries belongs to High 1 and is subject to review.
- [x] C4. Programming. In swap.ts and build.ts, rank equivalent movements before weaker matches, retain exclusions for pain, preferences and available kit, avoid near-duplicate slots and rotate beyond the first eight when comparable options exist. Give a busy-station choice scoped to this swap. Preserve sets, follow the selected movement's rep range and avoid carrying over kilos. Verify all plans, places and limited kit.
- [x] C5. Animation accuracy and dual-station pilot. Check moves.ts, steps.ts, technique.ts and Move.tsx together. Separate upward and downward cable paths, incline and decline presses and seated versus lying setups. Demonstrate the dual station with real alternate views using a shared rep phase. Keep scrubbing, slow speed, pause, breathing, mistake overlays and reduced motion. Test reach, clipping and visual differences at start, middle and end. Review compact and full-size players.
- [x] C6. Automate a complete browser journey. Configure a gym with only the dual station, search by the printed name, inspect both demos, change kit, swap during a session, save and restore a backup, reopen and check history. Try small phones and large screens. Extend coverage in tests/e2e.mjs and tests/*.test.ts.

## High, after critical work

1. More angles and catalogue depth. The initial squat, bench press and pulldown views are implemented. Continue with leg press, rows, deadlifts and curls. Use original geometry with the same movement phase. Never mirror an image to simulate another camera. Check left/right switching independently. Expand free weights, band and home variants in curated batches. Log unmatched searches locally only with user control.
2. Food. Lower manual totals now survive adding food. Keep the regression tests. For example, 1,200 kcal of meals corrected to 1,000 plus a new 100 should have a clear 1,100 outcome or an explicit choice. Test undo, protein and sync. Offer complete/partial day status alongside the current 500 kcal heuristic. Label missing data in charts. Explore recipes, servings, copy day, macros and optional barcode lookup with UK coverage and offline fallback.
3. Recovery and progress. Trace working sets through recover.ts, progress.ts, stats.ts and Progress. Test warm-ups, asymmetric sets, weighted bodyweight, assistance, holds, logged cardio, deloads and edited history. Show assumptions and the contribution of user feedback. Keep estimates distinct from measurements. Add trend comparisons, per-lift records and a weekly review with selectable periods.
4. Sleep. Store optional dated instants or elapsed duration for new logs to handle clock changes and travel. Preserve past local times and avoid retroactive guessing. Test overnight, naps, split sleep, shift work and both Europe/London clock changes. Keep mood and sleep comparisons descriptive and show sample sizes.
5. Cardio. Audit existing cardio types, units and energy estimates. Add distance, pace, intervals, repeatable sessions and personal bests where missing. Test pause, resume, backgrounding and cardio contributions to recovery. Consider gradual running programmes and optional wearable imports with deduplication.
6. Today, performance and access. Keep customisable ordering and hidden cards. Prototype one next action, an upcoming schedule and a weekly review. Test keyboard, screen reader, contrast, large text, motion preferences, offline cold start and multi-year synthetic histories before and after changes. Record median timings on the same devices.

## Medium, later

- Mobility and stretches. Review pose accuracy, sided timers and accessible alternatives. Connect optional warm-ups and cooldowns to trained muscles.
- Study and reminders. Test snoozes during deep focus, skipped days, quiet-hour exceptions, restart, daylight saving, long timers and lock-screen privacy. Explicitly decide which custom alerts may interrupt. Add missed-session replanning, exam workload balancing and timer presets.
- Mind, journal and audio. Consider local search, tags, optional device lock and clearer report wording. Check background playback, fade transitions, interruptions and battery use. Keep personal content out of previews by default.
- Rewards. Review streak recovery, challenge variety, duplicate awards after sync and opt-out behaviour. Keep food and weight outside the reward system.

## Design references

- [Dual station](https://www.lifefitness.com/en-gb/catalog/strength-training/selectorized/axiom-series-pectoral-fly-rear-deltoid), [low row](https://www.lifefitness.com/en-gb/catalog/strength-training/plate-loaded/plate-loaded-iso-lateral-low-row) and [kneeling curl](https://www.lifefitness.com/en-gb/catalog/strength-training/selectorized/hammer-strength-mts-kneeling-leg-curl) for names and machine distinctions.
- [Hevy library](https://www.hevyapp.com/features/exercise-library/) and [Fitbod equipment substitutions](https://fitbod.me/blog/equipment-planning-for-home-gym-travel-workouts/) for discoverability ideas. Do not import third-party artwork or routines.

## Checkpoint log

C1. The 338 existing tests passed before edits. Added five regression tests for imports, including a simulated transaction failure, retry and concurrent edit. Invalid record envelopes now reject the file. Full per-kind schema validation and physical-device sync remain follow-ups.

C2. Shared alias search and kit filters cover the library, plan and session pickers, and dual-station names in gym setup. Two discovery tests pass. Equipment migration is tracked with C3.

C3–C5 first batch. 366 exercises, 35 additions and five additional machines. Gym kitVersion 2 keeps new kit off in previously limited gyms. The old legcurl1 ID remains for the lying variation. A seated single-leg curl gets a fresh ID and independent history. Check saved plans on seated-only gyms. Do not silently merge the two histories. New motions cover angled presses and flies, supported rows, standing and kneeling curls, horizontal presses and more. Five machine regression tests cover limited gyms, station selection, directions, unilateral motion and rotations. The initial targeted suite passed 112 tests. Keep adding curated batches after device review. Check grip-specific text and real machine constraints before release.

C4. Generated sessions penalise closely related variants. Shuffle now considers the whole pool of comparable movements before a fallback of up to eight wider alternatives. The busy option temporarily excludes the first available equipment combination, including both cable labels for an occupied pulley. A manual choice remains possible. Swaps overview now expands per group. Later allow selecting the exact occupied component on machines with multiple configurations.

C3 and C4 checks. The catalogue now has 79 types of gym kit. Bilateral cable flies and presses need the two-sided crossover. A single pulley offers one-arm alternatives, and a crossover can also act as a single pulley. Review the cable selection on older gyms. A regression test with both presses favourited caught an unused variant set in buildWorkout. The generator now records the group of each selected exercise and prefers a different movement when available.

C5. The two machine fly demos use one arm model in src/core/fly.ts and an SVG renderer in src/ui/Fly.tsx. The player in src/ui/Move.tsx owns the clock. Front, Side and Above preserve the paused or playing phase. The compact thumbnails and mistake examples retain the original single view. The library has 145 motion templates. Geometry tests check reach, direction, elbow bend and framing. The full-frame test now collects non-finite points along with other errors instead of invoking the test runner per point.

C6. The Dual station step in tests/e2e.mjs starts with an empty gym, selects the dual station, searches both functions, scrubs and changes views, adds a crossover and swaps from the busy pec deck. It verifies that the old weight does not transfer, logs 15 kg × 12, restores the emitted backup into another browser profile, reloads and checks the two pieces of kit and the history. It reads the backup blob before disk I/O. The existing Backup steps separately check disk downloads.

High 1, first additional angles. Alongside the two fly demos, nine more exercises have a second view. Back and front squats get Front. Barbell and dumbbell bench presses get Head end. Standard, wide, close, neutral and underhand pulldowns get Rear. The side pose drives the other view in src/core/moves.ts. These are drawn illustrations with explicit stance and grip widths. The tests compare vertical positions, framing, bar grip, dumbbell convergence and switching without the player jumping. Skip one-arm and Smith variants until their support and guide rails are drawn.

High 2, correction fix. A lower corrected total stays in the existing fuel record when a food is added. Calories and protein change by the new food and the original entries stay editable. Removing a food adjusts the active total, with a floor of zero. Undo restores both. “Use the foods instead” returns to the sum. A stale manual value loses to a newer meal exactly as in dayFood. The positive remainder path still works. Four unit tests and two browser food journeys passed, including reload and undo. A concurrent correction on two offline devices still uses the existing latest-edit rule for the total. Test a future solution that can reconcile simultaneous edits without counting a meal twice.

## Verification record

Node 24. The production build and TypeScript check passed. Vitest passed all 360 tests in 22 files. Vite warned about the size of the main JavaScript chunk. Keep an eye on this as the catalogue grows. Consider separating illustrations from the initial load and measuring offline startup before and after a change.

All 21 selected Chromium journeys passed against the production build at [6f0e10b](https://github.com/yedraken/wellness/commit/6f0e10b66b15b7d6ece6e02c8b5a1bd870e5eb35). Reproduce this subset with the command below. The download checks are separate.

```sh
ONLY='Dual station|Extra views|It hurts|Swapping:|Different exercises|Your gym|Technique:|Not here|Upgrading|Sync:|Google Drive|Every screen|Nothing is lost|Every exercise has|Food:|Repeating a workout' npm run e2e
```

The browser run uses synthetic data. GitHub, Drive and phone plugins in tests/e2e.mjs use test doubles. The dual-station restore uses separate browser profiles with real IndexedDB. The receiver was set up first so the exported gym was newer. Existing backup imports apply the newest edit per record. A freshly configured receiver can retain its newer settings. Consider a preview that lists which settings will win and allows the user to choose before applying the import.

## Pre-release checks still open

- [ ] In a regular Playwright Chromium installation run the full browser suite, including file downloads. Here the browser cancelled disk writes even for a standalone five-byte file. The plain and password-protected backup checks passed using the actual emitted bytes in a temporary test harness. This checks import, unlock, wrong-password rejection and privacy after deletion. The original on-disk assertions remain in the repo.
- [ ] On Android and Windows use a copy of an old limited gym profile. Save a locked backup, upgrade, restore, verify history and retry a sync after disconnecting. Confirm no additional machines were enabled. Verify default and custom machine increments. Use synthetic data only.
- [ ] Compare both machine functions with their setup instructions at the gym. Check the start, midpoint and finish at normal and slow speed, large text, reduced motion and on a narrow screen. Review unfamiliar gear labels, seated-only curl plans and grip-specific cues before the next catalogue batch.
