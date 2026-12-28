# Wellness: specification v3

Replaces sections 1 and 2 of v2 after the [audit](AUDIT.md). Describes what version 1.10 does.

**In one line:** train with the kit you have, on the energy you have, and keep all of it on your own devices.

## Decisions

| Area | Decision |
| --- | --- |
| Platforms | Android app (Capacitor), a Windows app (Electron, with its own copy of everything) and a web page for anything else. One React and TypeScript codebase |
| Data | On the device first (IndexedDB). No account and no server |
| Sync | One file, `wellness-sync.json`, in Google Drive: the phone opens it with Android's file picker, the PC through the Drive folder. Or in a Dropbox or OneDrive folder, or a **private** GitHub repository. Plus a backup file, which can be locked with a password |
| Bands | Long loops, about 41 inches. Names, colours and order are yours to set |
| Food | Copy two numbers from your food app, or switch to logging each food |

## What it does

### Training
- Your gym starts with all 74 kinds of kit. Take off what it lacks, start from nothing, add kit of your own, or keep several gyms. Every plan, swap and suggestion follows it.
- 289 exercises, plus any you make. 58 of them need nothing at all. Each can be a favourite, hidden, given a note or its own weight step.
- Workouts can be changed as you go: add, move, swap or take out exercises, and change reps and rest. Finished ones can be edited, repeated, saved to a plan or added afterwards.
- A workout can come from a plan, be blank, or be built for you from the muscles you pick, the time you have and your kit.
- Plans of your own, from scratch or by copying a built-in one. Six are built in: full body, upper/lower, push/pull/legs, busy weeks, bands anywhere, no kit.
- Places: **My gym** (only your equipment), **Mix**, **Bands**, **At home** (bodyweight and what's in the house), **Just my body** (nothing else at all), and the **15-minute session** (five exercises, two sets, no anchor). All count the same towards your week.
- Bodyweight ladders from the easiest version to the hardest, such as wall push-up to archer push-up, or sit to stand to pistol squat.
- Swaps with a reason: busy (today only), not here (remembered), hurts (skip it first, two weeks off; anything offered is no harder and leans on the sore part less), fancy a change.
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

### Technique
Every exercise has its own page, opened from any list, with previous and next (buttons, arrow keys or a swipe) through the list it came from.

- **The picture** is a moving figure drawn by the app from poses, so it works offline and costs almost nothing in size. It moves at the speed the exercise should be done, names each half of the rep, says what to do and when to breathe. It can be paused, slowed, or dragged through. The working muscle is lit and a ring marks the joint to watch.
- **The words:** three set-up steps and two for the movement, sets, reps, rest and speed, where to feel it on a map of the body, and what to try if you can't.
- **Mistakes:** at least two each. Any that can be drawn plays beside the right way.
- **What next:** easier and harder versions, stand-ins for your gym, bands or no kit, your history and chart, your own notes, and buttons to do it now or add it to a plan.

The same coaching opens mid-workout without leaving your sets.

What the advice leans on, and how far it goes:
- Full range, with weight on the stretched part, and reps lasting roughly 2 to 8 seconds: a [2024 review of technique for muscle growth](https://pmc.ncbi.nlm.nih.gov/articles/PMC10801605/). A [2021 meta-analysis](https://pubmed.ncbi.nlm.nih.gov/34170576/) also favours full range for strength and leg growth.
- Thinking about the muscle: [one eight-week study](https://pubmed.ncbi.nlm.nih.gov/29533715/) found it helped biceps but not quads. Treated as a tip, not a rule.
- The figures show the shape of a movement from one side. They aren't a substitute for someone watching you lift.

### Stretching and yoga
- 57 stretches, yoga poses, moving drills and foam roller drills, each with its own page: how to do it, where to feel it, mistakes, and an easier and a deeper version.
- **For you:** tap the places that feel tight. The app builds a 5 to 20 minute routine for them, starting with whichever has had the least time in the last seven days, and counts the minutes each one gets.
- **Thirteen routines:** waking up, desk break, before you lift, hips and hamstrings, neck and shoulders, whole body, towards the splits, sun salutation, gentle yoga, standing yoga, stiff lower back, before bed, foam roller. Copy and change any, or make your own.
- **After a workout,** one built from what you trained is offered on the finish screen and on Today.
- **Follow along:** time to get into place, a countdown, both sides, slow breathing, what's next, a chime and a spoken voice, so the phone can stay on the floor.
- **Four checks** you can repeat with a tape measure: toe touch, knee to wall, hands behind your back, butterfly.

What the advice leans on, and what it doesn't claim:
- Ten minutes a week for each muscle is the target because a [2025 review of static stretching](https://pubmed.ncbi.nlm.nih.gov/39614059/) found gains level off about there. An [earlier one](https://pubmed.ncbi.nlm.nih.gov/29506306/) found at least five minutes a week mattered more than how long any one session was.
- Stretching after training is offered for flexibility and winding down. It [doesn't meaningfully reduce soreness](https://pubmed.ncbi.nlm.nih.gov/21735398/) or [speed up recovery](https://pmc.ncbi.nlm.nih.gov/articles/PMC8133317/), and the app says so.
- The routine for before lifting moves and doesn't hold. Full-range lifting also builds flexibility, so training counts too.
- The lower back routine is for stiffness, and says when to see a GP or physio.

### Recovery
Each hard set adds to a muscle's load; helper muscles count for less, and failure for more. Hours to recover = 24 + 6.5 × load, up to 96. That gives about two days after three hard sets and three after seven, in line with [one set of studies](https://pubmed.ncbi.nlm.nih.gov/12741861/) that tested recovery each day, and with [others](https://pubmed.ncbi.nlm.nih.gov/28965198/) finding that failure adds a day or two. Runs, rides and sports count too. It's loose on purpose: tapping "still sore" or "feels fine" overrules it until you next train that muscle, and answers over time shift that muscle's estimate. It's always called an estimate.

### Cardio
Eighteen kinds or your own, with time, distance, effort, calories and heart rate, and a timer. Weekly active minutes against the advised 150, with hard minutes counted twice. It only puts a plate on the bar if you ask it to.

### Motivation
- The week is a barbell: each session loads a plate.
- Streaks count good weeks, not days. You start with one spare week and earn another every four, up to two.
- New bests, and how often you felt better afterwards.

### Reminders
Forty-two kinds, plus your own. New installs start with "A few".

| Group | Kinds |
| --- | --- |
| Training | Training time, pack your kit, still time today, rest timer, workout left open, week nearly over, new bests, rest days, muscles ready again, cardio, stretch, welcome back |
| Food and body | Water, log food, weigh-in, stand and move |
| Mind | Study time and getting ready for it, your best window, topics to go over, unfinished topics, meditation, breathing break, a calm moment, mood check-in, morning intention, evening look back, empty your head, sleep log, bedtime, night sounds, reset between things, back to a programme, screen break, wind down, the week in Mind, milestones |
| Looking after things | Weekly recap, backup, rewards |

Rules:
1. Nothing is sent for something you've already done.
2. Water, moving and other automatic ones respect quiet hours. A time you set yourself still rings.
3. There's a daily cap, and each area has its own allowance within it. Re-planning during the day can't add to what's already gone off. The least useful go first. Your own and the rest timer don't count.
4. "Welcome back" is sent at 5, 10 and 20 days, then stops.
5. Buttons do the job: start, 15-minute version, add 250 ml, breathe, 10 minutes later, tonight, or skip today. On Android, a button also opens the app.

6. The words on a notification don't give away subjects, moods or anything written, unless you switch details on.
7. Nothing lands inside a study block, including the later rounds of a Pomodoro set.

Reminders are planned seven days ahead ("welcome back" up to 20), so they stop if the app isn't opened for a week.

### Mind
- **Home:** a five-point check-in, one suggestion that follows from it and the time of day, the areas below, and the week so far.
- **Breathe:** five breathing patterns with a loop to follow, a builder with sensible limits, and 25 meditations in seven themes with on-screen lines. Guidance can be spoken, chimed or felt, and more or less frequent. Eyes-closed mode blacks the screen. A plain timer rings bells. Programmes of 7 and 30 days count days done, not days in a row. Sleep sessions end in silence.
- **Planning study:** subjects with a colour and a weekly goal; exams with a topic list, split into learning, testing and a light last stretch; an optional timetable. Topics are recalled after a block and come back after 1, 3, 7, 14, 30 and 60 days, sooner if it went badly. A year map, time by subject, and which sounds went with finished blocks.
- **Sleep:** logged once a day. Shows length, how steady bed and wake times are, and quality. Night mode dims the app, sounds fade out, and morning sounds rise over ten minutes while the app is open.
- **Routines:** breathing, meditation, focus, movement, writing, recall and sound, in any order, run as one. Each part is logged as if it had been done alone.
- **Report:** compares days with and without something, only once there are enough of each, and says "tends to", never "because".
- **Low spells:** several low check-ins in a row, or a rough one, shows UK helplines. It never diagnoses.
- **Study:** name one thing, then pick one block (5, 15, 25 or 50 minutes, or "until I stop") or a **Pomodoro** set (three presets, or your own numbers) that moves on by itself. A weight plate gets used up as time passes. Park stray thoughts for later. Breaks suggest something physical. Time is logged by day.
- **Shutting out distractions:** nothing, reminders only, or **deep focus** (below).
- **Focus music:** eleven original pieces played by recorded instruments, grouped by vibe: mellow (lo-fi, piano, acoustic guitar, ambient), upbeat (disco funk, marimba, synthwave, film strings) and high energy (house, techno, drum and bass). A calm one, Floating, is for winding down. Each has two chapters of music in two layers, arranged live: sections build, thin out and change every few bars, and the chapter changes about every three minutes. **Energy** (calm, steady, full) sets how much happens. All but Floating carry an adjustable **focus pulse**: about 16 times a second, on the beat, only between 200 Hz and 1 kHz.
- **Sounds:** twenty more, from brown noise to a stream with birds, generated on the device. Mix any of them, name and keep the mixes, set music, sounds and voice apart, with a fade-out timer. Six full-screen scenes are drawn live. On Android they keep playing with the screen off.

#### Deep focus

| | Phone | Windows app | In a browser |
| --- | --- | --- | --- |
| Holds back | Every app you haven't approved | Every program and website you haven't approved | Every website you haven't approved |
| How | A service in the app checks what's on screen once a second and brings Wellness back | A small helper sees the front window and its address bar once a second. Programs are minimised, and for a website Wellness comes forward | A small Chrome and Edge extension |
| Always works | Calls, home screen, clock, Settings | Windows and its own tools, sign-in pages, new tabs, files | Sign-in pages, local files, the app itself |
| Other notifications | Do Not Disturb, put back afterwards | Windows' own Do not disturb, turned on by hand | The same |
| Can't do | Tell which website a browser is on | Read an unusual browser's address bar, or minimise a program run as administrator | Hold back Windows programs |

All three let you in for two minutes if you ask, open up for breaks, and can be ended at any time. Nothing is ever closed.

What shaped the music: a [2025 controlled study](https://pmc.ncbi.nlm.nih.gov/articles/PMC11819607/) found music with a strong rhythm, simple harmony, energy up to about 6 kHz and moderate movement improved mood and speed on an attention task, where minimal "deep focus" music, pop and office noise didn't. A company behind the tracks part-funded it. No words, and nothing sudden.

What the app may claim about focus sounds: a [2024 review of 13 studies](https://pubmed.ncbi.nlm.nih.gov/38428577/) found a small benefit from white and pink noise for people with ADHD, slightly worse results for people without it, and no studies of brown noise. The pulse follows [another 2024 study](https://pmc.ncbi.nlm.nih.gov/articles/PMC11499863/), where 16 times a second at medium strength did best for people with more ADHD-like traits. It was small, and its lead author works for Brain.fm, whose music it used. These tracks haven't been tested. Nothing here is described as treatment.

### Flexibility
- **One muscle:** `src/core/loosen.ts` lists what eases, moves, stretches and strengthens each of 20 areas. `order` picks anything untried first, then the best average drop in your before and after ratings, never the same one twice running.
- **Why four ways:** [rolling and stretching](https://pubmed.ncbi.nlm.nih.gov/35298696/) loosen you about equally straight after, [strength training](https://pmc.ncbi.nlm.nih.gov/articles/PMC9935664) adds about as much range as stretching over weeks, and [feeling tight doesn't always mean you've lost movement](https://newsnetwork.mayoclinic.org/?p=293944).
- **Push and relax:** 14 seconds settling, then 6 pushing and 14 sinking, repeated. A [2025 expert consensus](https://pubmed.ncbi.nlm.nih.gov/40513717/) recommends holding or push-and-relax stretches for lasting gains. It suggests about three sets of two minutes for each muscle; the app's ten minutes a week is a smaller, easier target.
- **Goals:** a goal is a list of days in order of importance, so a quick session keeps what matters. Three stages: longer holds, then push and relax, then longer again. Progress is counted from saved sessions, at most one a day.

### Plans and kit
- **Coverage:** `tests/plans.test.ts` builds every plan with nine kinds of kit and fails if any muscle falls short. For plans of three days or more: 7.5 sets a week for big muscles, 4.5 for arms, rear delts, calves and abs, 1.5 for the rest. An exercise that only helps counts as half. Two-day plans need about two thirds of that.
- **Choosing exercises:** a plan names a gym exercise. Without that kit, `src/core/ladder.ts` picks the best stand-in for the same movement from a hand-written list, at your strength level. Your own swaps always win.
- **Mix:** real kit first, then bands, then the house. Every second exercise brings a band in; the first never does. The other choices never mix.
- **Length:** quick keeps the fewest exercises that cover the day's main muscles (four or five; three sets of the first, two of the rest). Long adds a set to the first two and two small exercises for the day's muscles with the fewest sets. A lighter week overrides long. Saved in the old `energy` field.
- **Your own exercises:** `src/core/guess.ts` fills in muscles from the name, unusual ones first, then the closest name in the app. It leaves them blank rather than guess from a vague word. `far` counts metres, `loaded` adds a weight to timed sets, `also` is free text for muscles the app doesn't track.
- **Light kit:** [light and heavy sets](https://pmc.ncbi.nlm.nih.gov/articles/PMC7706639) build similar muscle when taken close to your limit, so reps go up to 10 to 20 and each exercise says how to make it hard.
- **Splits:** [a 2024 review](https://pubmed.ncbi.nlm.nih.gov/38595233/) found no difference between splits and full body at the same weekly sets, so the choice is about days and taste.

### Rewards
The aim is to make opening the app feel good, many times a day, without pushing anyone to overtrain, undereat or stay up.

- **Turning up:** each day you open the app counts, for 5 chalk rising to 30 by day six. Seven days in a row earns a spare (two at most), which covers a missed day by itself. After three or more days away there's a welcome-back bag.
- **Chalk per day:** workout 60 (once), cardio 1 a minute to 40, stretching 2 a minute to 30, breathing 5 a minute to 20, studying 1 a minute to 120, a deep focus block seen through 15 (twice), water 2 per 250 ml up to your target. Challenges are 15 each. Levels cost 60 chalk, then 30 more each time up to 600.
- **Bags:** four timed ones a day, none from 10pm to 5am. Earned ones wait two weeks. Odds: common 60%, rare 27%, epic 10%, legendary 3%. A new item 45% of the time, and always by the third bag until everything's found. Nothing is for sale.
- **Never rewarded:** eating less, weighing in, weight lost, more water than your target, or a second workout in a day.
- **Well-dones** wait until you've finished a set of anything: none appear during a workout, stretch, breathing exercise or focus block. Reward reminders don't ring during a block either, whatever level it's on.
- Everything except the days opened and the bags is worked out from the log, so it syncs, can't drift, and follows an undo.

### Food and progress
- Calories, protein and water against your own targets.
- **What you burn in a day:** average intake, minus what your weight trend says you stored, at 7,700 kcal a kilo over up to six weeks. It needs 14 days, 4 weigh-ins and 10 days of food before it says anything, always gives a range, and says so when the numbers can't be right. [Research on this method](https://pmc.ncbi.nlm.nih.gov/articles/PMC3127505/) needed over 28 days of daily weigh-ins to get within 300 kcal, so earlier results are marked rough. Goals are gentle (15% under or 10% over, with limits), it won't suggest a deficit below 1,500, and it can be hidden.
- **Lifting:** looks at 12 weeks. Each session's best set is scored as weight × (1 + reps / 30), only ever against the same lift. *Going up*: more weight or a better score in one of the last two sessions. *Stalled*: three or more sessions and 14 days without. *Slipping*: two in a row over 5% down at no more weight. Lighter weeks don't count, and a break of three weeks (or two with no training) is "building back".
- **Backing off** is suggested after six full weeks, or when 30% of regular lifts slip (two at least) or half stall (three at least); never within two weeks of the last one. The evidence is mixed: [a 9-week trial](https://pmc.ncbi.nlm.nih.gov/articles/PMC10809978/) with a week off halfway found the same growth and slightly less strength. [Adding reps or adding weight](https://pmc.ncbi.nlm.nih.gov/articles/PMC9528903/) did about as well as each other.
- **Studying:** four blocks of one length seen through with two drifts at most suggests the next length up; three of four cut short suggests the next one down.
- The estimate only counts food logged between the weigh-ins it uses. Weight goes up only when every planned set is logged with its effort.
- **Your week:** training, movement, study, sleep, mood and food on one page, with one thing to try next. No score.
- Weight trend, tape measurements, sets for each muscle and a chart for each exercise.

## Next
- Google Drive or Dropbox sign-in on the phone. Needs an app key that only you can register.

- The morning sounds only play while the app is open. Ringing with it closed needs a full alarm on Android.

## Not planned
Camera form checks, AR anchor overlay, smart scales and voice-only logging. Each is a project of its own and none helps you train this month.

## Done means
- Every muscle has a gym, band and no-anchor option, checked by a test.
- Every exercise has a picture, something to watch and at least two mistakes, one of them drawn. No pose asks for more than the limbs can reach.
- Every stretch has a picture, three steps, a feel, an easier version and at least one mistake. A built routine fits the time asked for and covers the first places chosen.
- Every plan can be filled with no kit at all.
- What you burn lands within 150 kcal of the truth on made-up people whose answer is known.
- A version 1.1 phone upgrades with its data and kit intact.
- Every plan can be filled for every equipment preset, and with no gym equipment at all.
- No suggested weight that the gym's equipment can't make.
- Reminders are never in the past, never doubled, and never over the cap, however often they're re-planned.
- Two devices that clash both end up with everything.
- Every sound loops without a click, never clips, and is measurably playing when it says it is.
- The focus pulse is measurably there, and its strength setting changes it.
- No reminder except your own lands inside a study block when they're held.
- In deep focus, an unapproved app or site is held, an approved one isn't, and everything opens again afterwards. Nothing typed into an open page is lost.
- A locked backup shows nothing without its password, and a deleted entry's words are gone from the next backup.
- Saving a backup never changes when you last synced.
- With "It hurts", nothing harder than what hurt is ever offered.
- A session for sleep makes no sound, buzz or chime at the end.
- No screen scrolls sideways at 320 pixels wide.
