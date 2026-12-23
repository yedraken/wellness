# Wellness: specification v3

Replaces sections 1 and 2 of v2 after the [audit](AUDIT.md). Describes what version 1.0 does.

**In one line:** train with the kit you have, on the energy you have, and keep all of it on your own devices.

## Decisions

| Area | Decision |
| --- | --- |
| Platforms | Android app (Capacitor), and an installable web app for PC. One React and TypeScript codebase |
| Data | On the device first (IndexedDB). No account and no server |
| Sync | One file, `wellness-sync.json`, in a **private** GitHub repository, or in a PC folder that Drive, Dropbox or OneDrive already syncs. Plus a backup file |
| Bands | Long loops, about 41 inches. Names, colours and order are yours to set |
| Food | Copy two numbers from your food app, or switch to logging each food |

## In version 1.0

### Training
- Five plans: full body, upper/lower, push/pull/legs, busy weeks, bands anywhere.
- Three places: **My gym** (only your equipment), **Loop bands**, and **Lazy** (five exercises, two sets, about 15 minutes, no anchor). All three count the same towards your week.
- Swaps with a reason: busy (today only), not here (remembered), hurts (gentler options, two weeks off), fancy a change.
- Every set logged with weight or band, reps and reps left. Rest timer. Plates drawn for the bar. Warm-up sets.

### How it progresses

| Situation | What it suggests |
| --- | --- |
| Every set reached the top of the range, with a rep or more in hand | The next weight your gym has (5 kg steps on big lower-body lifts from 60 kg) |
| Next weight is more than a 10% jump | Two extra reps on every set first |
| Reached the reps with nothing left | Repeat it |
| At least two sets, all with 3 or more reps left | Go up early |
| Best set under the range twice in a row | Drop about 10% |
| 14 days since that exercise (21 if you've kept training) | Start about 10% lighter |
| 28 days (42 if you've kept training) | Start about 20% lighter |
| Bands | More reps, then a three-second lower, then the next band; after the heaviest, add a lighter one to it |
| Six full weeks in a row | Offers a lighter week |

### Motivation
- The week is a barbell: each session loads a plate.
- Streaks count good weeks, not days. You start with one spare week and earn another every four, up to two.
- New bests, and how often you felt better afterwards.

### Reminders
Eighteen kinds, plus your own.

| Group | Kinds |
| --- | --- |
| Training | Training time, pack your kit, still time today, rest timer, workout left open, week nearly over, new bests, rest days, welcome back |
| Food and body | Water, log food, weigh-in, stand and move |
| Mind | Study time, breathing break, wind down |
| Looking after things | Weekly recap, backup |

Rules:
1. Nothing is sent for something you've already done.
2. Water, moving and other automatic ones respect quiet hours. A time you set yourself still rings.
3. There's a daily cap. The least useful go first. Your own and the rest timer don't count.
4. "Welcome back" is sent at 5, 10 and 20 days, then stops.
5. Buttons do the job: start, 15-minute version, add 250 ml, breathe, or remind me in 30 minutes. On Android, a button also opens the app.

Reminders are planned seven days ahead ("welcome back" up to 20), so they stop if the app isn't opened for a week.

### Mind
- **Breathe:** five breathing patterns with a loop to follow, and four meditations with on-screen lines that can be read aloud. Either can have a background sound, which fades out at the end.
- **Study:** name one thing, then pick one block (5, 15, 25 or 50 minutes, or "until I stop") or a **Pomodoro** set (three presets, or your own numbers) that moves on by itself. A weight plate gets used up as time passes. Park stray thoughts for later. Breaks suggest something physical. Time is logged by day.
- **Shutting out distractions:** nothing, reminders only, or **deep focus** (below).
- **Focus music:** ten original pieces, grouped by vibe: mellow (ambient, piano, guitar, lo-fi), upbeat (upbeat, marimba, arcade) and high energy (electronic, techno, drum and bass). A calm one, Floating, is for winding down. They're made of layers with different lengths, so none comes back to the same place for at least 25 minutes. The ten carry an adjustable **focus pulse**: about 16 times a second, on the beat, only between 200 Hz and 1 kHz.
- **Sounds:** twelve more, from brown noise to singing bowls. Mix any of them, with a fade-out timer. All generated on the device. On Android they keep playing with the screen off.

#### Deep focus

| | Phone | PC |
| --- | --- | --- |
| Holds back | Every app you haven't approved | Every website you haven't approved |
| How | A service in the app checks what's on screen once a second and brings Wellness back | A small Chrome and Edge extension |
| Always works | Calls, home screen, clock, Settings | Sign-in pages, local files, the app itself |
| Other notifications | Do Not Disturb, put back afterwards | Windows' own Do not disturb, turned on by hand |
| Can't do | Tell which website a browser is on | Hold back Windows programs |

Both let you in for two minutes if you ask, open up for breaks, and can be ended at any time. A page that was already open is covered, not closed.

What the app may claim about focus sounds: a [2024 review of 13 studies](https://pubmed.ncbi.nlm.nih.gov/38428577/) found a small benefit from white and pink noise for people with ADHD, slightly worse results for people without it, and no studies of brown noise. The pulse follows [another 2024 study](https://pmc.ncbi.nlm.nih.gov/articles/PMC11499863/), where 16 times a second at medium strength did best for people with more ADHD-like traits. It was small, and its lead author works for Brain.fm, whose music it used. These tracks haven't been tested. Nothing here is described as treatment.

### Food and progress
- Calories, protein and water against your own targets.
- Weight trend, tape measurements, sets for each muscle and a chart for each exercise.

## Next
- Google Drive or Dropbox sign-in on the phone. Needs an app key that only you can register.
- Daily calorie needs worked out from your weight trend.
- A Windows app that can remind you while closed, and hold back other programs in deep focus.
- Your own plans.

## Not planned
Camera form checks, AR anchor overlay, smart scales and voice-only logging. Each is a project of its own and none helps you train this month.

## Done means
- Every muscle has a gym, band and no-anchor option, checked by a test.
- Every plan can be filled for every equipment preset, and with no gym equipment at all.
- No suggested weight that the gym's equipment can't make.
- Reminders are never in the past, never doubled, and never over the cap, however often they're re-planned.
- Two devices that clash both end up with everything.
- Every sound loops without a click, never clips, and is measurably playing when it says it is.
- The focus pulse is measurably there, and its strength setting changes it.
- No reminder except your own lands inside a study block when they're held.
- In deep focus, an unapproved app or site is held, an approved one isn't, and everything opens again afterwards. Nothing typed into an open page is lost.
- No screen scrolls sideways at 320 pixels wide.
