# Wellness

A gym, study, breathing and food companion for Android and PC. It builds each session around the equipment your gym has, has a loop-band version for when you're away, and a 15-minute version for when you can't be bothered.

No account, no server and no adverts. Your data stays on your devices.

## Get it

**Android:** once the build has run, download `wellness.apk` from the [latest release](https://github.com/yedraken/wellness/releases/latest), open it on your phone and allow installs from that source. New versions install over the old one and keep your data.

**PC:** open [yedraken.github.io/wellness](https://yedraken.github.io/wellness/) in Chrome or Edge and choose Install. To put a new version online, run **Actions > Publish the PC version**.

## Your gym, your way

- **Kit:** the app assumes your gym has everything. Under **Train > Change kit**, take off what it doesn't, or start from nothing and tick what it does. Add your own kit, or a second gym.
- **Exercises and plans:** make your own exercises, copy and change any plan, or build one from scratch. Add, move or swap exercises mid-workout, and fix past ones under **Train > History**.
- **Every exercise has its own page:** it moves at the speed you should, says what to do at each point and when to breathe, and shows the usual mistakes beside the right way. There are easier and harder versions, stand-ins, and your own history.
- **No kit:** choose **No kit** on Today, or the No kit plan. Each bodyweight move has a harder one waiting.

## Stretching and yoga

**Train > Stretch.** Tap where you're tight and it builds a routine, starting with whatever's had the least time that week. There are ready-made ones too (after a workout, desk, hips and hamstrings, yoga flows, before bed), your own to build, and four measurements to see whether it's working. Follow along with the phone on the floor: it reads each stretch out and tells you when to swap sides.

The exercise list is `src/core/exercises.ts`, the figures are poses in `src/core/moves.ts`, and the coaching is `src/core/steps.ts` and `src/core/technique.ts`. Stretches and routines are `src/core/stretch.ts`, drawn from `src/core/poses.ts`.

## Reminders

On Android they arrive with the app closed. If they're late or missing:
1. Open Reminders and tap **Send a test**.
2. In your phone's settings, set Wellness to **Unrestricted** battery use. Samsung, Xiaomi and OnePlus phones are strict about this.
3. Open the app at least once a week: it plans seven days ahead.

On a PC they only arrive while Wellness is open or minimised. **Get the calendar file** adds your training days to your normal calendar.

## Study and sounds

Under **Mind** there's a study timer (single blocks or Pomodoro), focus music that keeps changing, and twelve other sounds. The music is played by real instruments, was written for this app ([how](scripts/music/README.md), [credits](docs/CREDITS.md)) and is arranged live by `src/core/music.ts`. It's inside the Android app, so it works offline; on a PC each piece downloads the first time you play it. The other sounds are generated on the device.

On Android they keep playing with the screen off, with a Stop button in the notification. If they cut out, set battery use to **Unrestricted** as above.

## Deep focus

**On Android:** open Mind > Study, choose Deep focus and follow the two steps. On Android 15 and newer you'll probably need to open the app's page in your phone's settings, tap the three dots and choose **Allow restricted settings** first, because it wasn't installed from the Play Store.

**On a PC:** download `wellness-focus-extension.zip` from the [latest release](https://github.com/yedraken/wellness/releases/latest) and unzip it. Open `chrome://extensions` or `edge://extensions`, turn on Developer mode, choose **Load unpacked** and pick the folder. It works with the app at `yedraken.github.io/wellness` or on `localhost`. If you host it anywhere else, add that address to `extension/manifest.json` and to `APP` in `extension/background.js`.

The extension asks to read and change all websites because it has to be able to cover any of them. It only acts during a deep focus block, and it records and sends nothing.

## Sync

Use a **private** repository, not this one, which is public. The app checks and refuses public ones.

1. Make a private repository, such as `wellness-data`.
2. [Make a token](https://github.com/settings/personal-access-tokens/new) for that repository only, with "Contents: Read and write".
3. In the app, open Settings > Sync and put both in. Do the same on each device.

On a PC you can choose a folder inside Google Drive, Dropbox or OneDrive instead.

The sync file and backups aren't encrypted. Your token is never put in either.

## Working on it

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # rules: plans, swaps, progression, reminders, merging, sounds
npm run build && npm run e2e   # a real browser, with stand-ins for Android and GitHub
npm run e2e:extension          # the extension, against pretend websites
```

`src/core` holds the rules and has no interface code. `src/app` is storage, reminders and sync. `src/ui` is the screens. `extension` is the PC helper, and `native/android/java` is deep focus and the spoken voice on the phone. To release, raise the version in `package.json` and push to `main`.

`native/android/wellness.keystore` is in this repository on purpose so every build can update the last. It isn't a secret, so only install APKs from your own releases page. Replace it before publishing on Google Play, and see the note about exact alarms in `scripts/patch-android.mjs`.

- [Audit of the original specification](docs/AUDIT.md)
- [Specification](docs/SPECIFICATION-v3.md)
- [Credits](docs/CREDITS.md)

## Please note

This is general fitness information, not medical advice. Check with a professional first if you have a health condition, an injury or you're pregnant.
