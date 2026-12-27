# Wellness

A gym, study, breathing and food companion for Android and PC. It builds each session around the equipment your gym has, has a loop-band version for when you're away, and a 15-minute version for when you can't be bothered.

No account, no server and no adverts. Your data stays on your devices.

## Get it

**Android:** once the build has run, download `wellness.apk` from the [latest release](https://github.com/yedraken/wellness/releases/latest), open it on your phone and allow installs from that source. New versions install over the old one and keep your data.

**PC:** download `Wellness-Setup.exe` from the [latest release](https://github.com/yedraken/wellness/releases/latest) and open it. It's a program of its own for 64-bit Windows 10 and 11, with everything inside: no browser and no internet needed. It isn't signed (that costs money every year), so Windows may say it protected your PC. Choose **More info**, then **Run anyway**. New versions install over the old one and keep your data; **Settings > Check for a new version** tells you when there is one.

**In a browser instead:** [yedraken.github.io/wellness](https://yedraken.github.io/wellness/) is the same app, for a Mac, Linux or someone else's computer. It can't send reminders once it's closed, and deep focus needs an extension. To put a new version online, run **Actions > Publish the PC version**.

**Moving from the browser to the Windows app:** they keep separate data. In the browser, **Settings > Save a backup**; in the app, set it up, then **Settings > Add from a backup**. If you already sync, choose the same folder in the app and that's it.

## Your gym, your way

- **Kit:** the app assumes your gym has everything. Under **Train > Change kit**, take off what it doesn't, or start from nothing and tick what it does. Add your own kit, or a second gym.
- **Exercises and plans:** make your own exercises, copy and change any plan, or build one from scratch. Add, move or swap exercises mid-workout, and fix past ones under **Train > History**.
- **Every exercise has its own page:** it moves at the speed you should, says what to do at each point and when to breathe, and shows the usual mistakes beside the right way. There are easier and harder versions, stand-ins, and your own history.
- **No kit:** choose **No kit** on Today, or the No kit plan. Each bodyweight move has a harder one waiting.

## The workouts

Thirteen plans for two to six days a week: full body, push/pull/legs, upper/lower, push/pull/legs/upper/lower, upper/lower/full body, push/pull, chest and back/arms/legs, torso/limbs, one muscle a day, legs and glutes first, two-day, bands only and no kit. Every one trains all 17 muscles, and **Train** shows how many sets each gets.

Each time you train, say what you've got:

- **My gym:** the kit you've ticked.
- **Mix:** that kit and your bands together. The first lift stays plain, then about every other exercise adds a band, often to the same dumbbell or bar. You log the weight and the band.
- **Bands:** bands, plus what's in the house.
- **No kit:** your body, plus what's in the house. A rucksack of books is a weight you can add a kilo at a time, and a sturdy table is a row. Say what you have, and roughly how many push-ups you can do, under **Settings > At home**.
- **Lazy:** about 15 minutes, nothing to set up.

Pick a length as well. The time shows on each, and you can make one your usual:

- **Quick**, 20 to 30 minutes: the four or five exercises that still hit the day's main muscles, with fewer sets and shorter rests.
- **Normal**, 35 to 65 minutes: the plan as written.
- **Long**, 50 to 80 minutes: an extra set on your two big lifts, and two more exercises for the muscles that got least.

**Doing your own thing:** start a blank workout and type what you're doing. If the app doesn't have it, it guesses the muscles from the name ("tyre flip", "sled drag", "muscle-up") and you tap the body map to correct it. You can count reps, seconds or metres, with or without a weight, and add notes. It counts towards recovery, weekly sets and progress like anything else. Every finished workout shows what it trained, and if you fix an exercise's muscles later, past workouts update too. Activities such as bouldering can say what they worked as well.

With light kit, each exercise says how to make it hard enough, such as pausing, one and a half reps, or dropping to an easier version on the last set.

## Flexibility

Under **Train > Flexibility**:

- **Muscles:** tap anything that feels tight, from neck to feet (20 areas). You get a session that eases it, moves it, stretches it and then strengthens it at full stretch: quick (about 3 to 5 minutes), normal or long. Swap any part. Rate how tight it is before and after, and the app tries different exercises, then leans on the ones that helped you most. Say if you've got a foam roller, tennis ball or pull-up bar; none is fine.
- **Goals:** loosen up all over, touch your toes, front splits, side splits, a deep squat, arms straight overhead, or undo the desk. Three or four sessions a week that get longer and deeper, with nine measurements to see what's changing.
- **Push and relax:** for the bigger stretches, the app tells you when to push gently against the stretch and when to let go and sink further.
- **Routines and all 139 exercises:** each with a moving picture, how it should feel, common mistakes, and easier and deeper versions.

It isn't medical advice. Each muscle's page says when to get it looked at.

## Is it working?

Tick sets as you do them, with the weight, reps and how many you had left. **Progress > Lifting** then shows:

- **Each lift:** going up, holding, stalled or slipping, with what to try when it's stuck. More weight or more reps both count.
- **Push on or back off:** it suggests a lighter week after six full weeks in a row, or when several lifts stop or slip together, and always says why.
- **You choose:** building up, holding, or a lighter week. That changes the weights and sets you're given. After a lighter week you go back to your real weights.
- **Weight lifted and sets**, week by week, with last week against your usual.
- **Every set as a spreadsheet file.**

After each workout there's a comparison with last time. **Progress > Studying** does the same for focus: time by week, how many blocks you see through, how often you drift in deep focus, when you're at your best, and when to try a longer block.

## Stretching and yoga

**Train > Stretch.** Tap where you're tight and it builds a routine, starting with whatever's had the least time that week. There are ready-made ones too (after a workout, desk, hips and hamstrings, yoga flows, before bed), your own to build, and four measurements to see whether it's working. Follow along with the phone on the floor: it reads each stretch out and tells you when to swap sides.

The exercise list is `src/core/exercises.ts`, the figures are poses in `src/core/moves.ts`, and the coaching is `src/core/steps.ts` and `src/core/technique.ts`. Stretches and routines are `src/core/stretch.ts`, drawn from `src/core/poses.ts`.

## Rewards

Opening the app is enough to get something.

- **Gym bags** turn up four times a day, between 5am and 10pm. You earn extra ones for a workout, 25 minutes of studying, 8 minutes of stretching, finishing the day's challenges, and each new level. Inside is chalk or something new for your bar.
- **46 plates and bars** to collect, from old iron to a galaxy, in four rarities. Whatever you put on your bar is what fills up on Today as you train. At least every third bag has something new, and you never get the same one twice.
- **Chalk and levels** for everything you do, including training from before this existed.
- **Three small challenges** a day, **days in a row** (with spare days that cover a miss), and **25 trophies**.

Studying counts as much as training, with extra for deep focus. While a block is running, nothing to do with rewards rings or shows up.

There are daily limits so there's nothing to grind, food and weight never earn anything, and the odds are shown in the app. Switch it all off under **Settings > Rewards**, or just its reminders under **Reminders**.

## Reminders

On Android they arrive with the app closed. If they're late or missing:
1. Open Reminders and tap **Send a test**.
2. In your phone's settings, set Wellness to **Unrestricted** battery use. Samsung, Xiaomi and OnePlus phones are strict about this.
3. Open the app at least once a week: it plans seven days ahead.

On a PC they arrive while Wellness is running, and closing its window leaves it running by the clock. Turn on **Start with Windows** under Reminders so a restart doesn't stop them. In a browser they only arrive while the page is open. **Get the calendar file** adds your training days to your normal calendar.

## Study and sounds

Under **Mind** there's a study timer (single blocks or Pomodoro), focus music that keeps changing, and twelve other sounds. The music is played by real instruments, was written for this app ([how](scripts/music/README.md), [credits](docs/CREDITS.md)) and is arranged live by `src/core/music.ts`. It's inside the Android and Windows apps, so it works offline; in a browser each piece downloads the first time you play it. The other sounds are generated on the device.

On Android they keep playing with the screen off, with a Stop button in the notification. If they cut out, set battery use to **Unrestricted** as above.

## Deep focus

**On Android:** open Mind > Study, choose Deep focus and follow the two steps. On Android 15 and newer you'll probably need to open the app's page in your phone's settings, tap the three dots and choose **Allow restricted settings** first, because it wasn't installed from the Play Store.

**In the Windows app:** nothing to set up. Approve the programs and websites you study with. Any other program is minimised (never closed), and any other site in Firefox, Edge, Chrome, Brave or Opera brings Wellness to the front, with a few seconds to close the tab when you go back. File Explorer, Notepad, Calculator, Settings and the rest of Windows always open.

A small helper, `wellness-watch.exe` ([source](desktop/watch.cs)), looks at which window is in front and what its address bar says, once a second and only during a block. It records and sends nothing. If a browser's address bar can't be read, every site in it stays open. Programs run as administrator can't be minimised.

**In a browser:** download `wellness-focus-extension.zip` from the [latest release](https://github.com/yedraken/wellness/releases/latest) and unzip it. Open `chrome://extensions` or `edge://extensions`, turn on Developer mode, choose **Load unpacked** and pick the folder. It works with the app at `yedraken.github.io/wellness` or on `localhost`. If you host it anywhere else, add that address to `extension/manifest.json` and to `APP` in `extension/background.js`.

The extension asks to read and change all websites because it has to be able to cover any of them. It only acts during a deep focus block, and it records and sends nothing.

## Sync

Your phone and PC share one file, `wellness-sync.json`, in your Google Drive. There's no sign-in and no token.

1. **On your phone:** Settings > **Make a sync file**. In Android's file picker, open the menu (☰), choose Google Drive, pick or make a folder, and save.
2. **On your PC:** install [Google Drive for desktop](https://support.google.com/drive/answer/10838124) if you haven't. In Wellness, Settings > **Choose the folder** and pick the same folder.
3. **On any other device:** choose **I already use it on another device** on the first screen, and your workouts, plan and settings come across.

Every entry merges by itself and the newest edit wins, so both can be used offline and nothing is swapped out wholesale. The first time two devices meet, the one with more logged keeps its settings. It syncs when you open the app, soon after a change, and as you leave.

Settings shows when each device last used the file. If one looks out of date, choose the file again on it.

**Other ways:** a Dropbox or OneDrive folder works the same on a PC, and there's a private GitHub repository option for both. Use a **private** one, such as `wellness-data`, not this one, which is public: the app checks and refuses public ones. You'll need [a token](https://github.com/settings/personal-access-tokens/new) for that repository only, with "Contents: Read and write", on each device.

The sync file and backups aren't encrypted. A GitHub token is never put in either.

## Working on it

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # rules: plans, swaps, progression, reminders, merging, sounds
npm run build && npm run e2e   # a real browser, with stand-ins for Android and GitHub
npm run e2e:extension          # the extension, against pretend websites
cd desktop && npm install && npm start     # the Windows app, from the built pages
npm run e2e:desktop            # the same, tested, with a stand-in for its Windows helper
```

`src/core` holds the rules and has no interface code. `src/app` is storage, reminders and sync. `src/ui` is the screens. `desktop` is the Windows app: `main.mjs` is the program around the pages, `rules.mjs` is what deep focus lets through, and `watch.cs` is its helper. `extension` is the helper for browsers, and `native/android/java` is deep focus, the spoken voice and the sync file on the phone. To release, raise the version in `package.json` and push to `main`.

`native/android/wellness.keystore` is in this repository on purpose so every build can update the last. It isn't a secret, so only install APKs from your own releases page. Replace it before publishing on Google Play, and see the note about exact alarms in `scripts/patch-android.mjs`.

- [Audit of the original specification](docs/AUDIT.md)
- [Specification](docs/SPECIFICATION-v3.md)
- [Credits](docs/CREDITS.md)

## Please note

This is general fitness information, not medical advice. Check with a professional first if you have a health condition, an injury or you're pregnant.
