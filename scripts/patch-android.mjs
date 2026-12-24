// Finishes the Android project after `npx cap add android` / `npx cap sync`. Safe to run again.
import { cpSync, existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const main = join(root, 'android/app/src/main');
if (!existsSync(main)) { console.error('No android/ folder. Run `npx cap add android` first.'); process.exit(1); }
const edit = (file, f) => { const before = readFileSync(file, 'utf8'), after = f(before); if (after !== before) writeFileSync(file, after); };
const must = (ok, what) => { if (!ok) { console.error(`patch-android: ${what}. Capacitor's template may have changed.`); process.exit(1); } };

// Icons, including the plain white one Android needs in the status bar.
rmSync(join(main, 'res/drawable-v24/ic_launcher_foreground.xml'), { force: true });
cpSync(join(root, 'native/android/res'), join(main, 'res'), { recursive: true });
// A plain dark opening screen in place of Capacitor's logo.
for (const d of readdirSync(join(main, 'res'))) if (d.startsWith('drawable')) rmSync(join(main, 'res', d, 'splash.png'), { force: true });
writeFileSync(join(main, 'res/drawable/splash.xml'), '<?xml version="1.0" encoding="utf-8"?>\n<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle"><solid android:color="#23282C" /></shape>\n');
edit(join(main, 'res/values/ic_launcher_background.xml'), (s) => s.replace(/#[0-9A-Fa-f]{6}/, '#23282C'));

// USE_EXACT_ALARM is granted on install, so reminders and the rest timer are on time without a trip to settings.
// Google Play only allows it for alarm and calendar apps: remove that line before ever publishing there, and the
// app will offer "Allow exact timing" instead.
edit(join(main, 'AndroidManifest.xml'), (s) => {
  for (const p of ['VIBRATE', 'USE_EXACT_ALARM', 'WAKE_LOCK', 'FOREGROUND_SERVICE', 'FOREGROUND_SERVICE_MEDIA_PLAYBACK', 'FOREGROUND_SERVICE_SPECIAL_USE', 'PACKAGE_USAGE_STATS', 'SYSTEM_ALERT_WINDOW', 'ACCESS_NOTIFICATION_POLICY']) if (!s.includes(`android.permission.${p}"`)) s = s.replace('</manifest>', `    <uses-permission android:name="android.permission.${p}" />\n</manifest>`);
  // Keeps study and sleep sounds going with the screen off, with a Stop button in the notification.
  const pkg = 'io.capawesome.capacitorjs.plugins.foregroundservice';
  if (!s.includes(pkg)) s = s.replace('</application>', `    <receiver android:name="${pkg}.NotificationActionBroadcastReceiver" android:exported="false" />\n        <service android:name="${pkg}.AndroidForegroundService" android:exported="false" android:foregroundServiceType="mediaPlayback" />\n    </application>`);
  must(s.includes('foregroundServiceType="mediaPlayback"'), 'sound service not added');
  // Deep focus: watches which app is on screen during a study block (native/android/java/FocusGuardService.java).
  if (!s.includes('.FocusGuardService')) s = s.replace('</application>', `    <service android:name=".FocusGuardService" android:exported="false" android:foregroundServiceType="specialUse">
            <property android:name="android.app.PROPERTY_SPECIAL_USE_FGS_SUBTYPE" android:value="Brings the user back to their study timer if they open an app they have not approved, during a block they started" />
        </service>\n    </application>`);
  // Lets it list your apps by name so you can approve them, without asking for the "see every app" permission.
  if (!s.includes('android.intent.category.HOME')) s = s.replace('</manifest>', `    <queries>
        <intent><action android:name="android.intent.action.MAIN" /><category android:name="android.intent.category.LAUNCHER" /></intent>
        <intent><action android:name="android.intent.action.MAIN" /><category android:name="android.intent.category.HOME" /></intent>
        <intent><action android:name="android.intent.action.TTS_SERVICE" /></intent>
    </queries>\n</manifest>`);
  must(s.includes('.FocusGuardService') && s.includes('category.HOME'), 'deep focus not added');
  must(s.includes('TTS_SERVICE'), 'voice not added');
  must(s.includes('USE_EXACT_ALARM') && s.includes('VIBRATE'), 'permissions not added');
  return s;
});

// Our own native code, in the app's package.
cpSync(join(root, 'native/android/java'), join(main, 'java/app/yedraken/wellness'), { recursive: true });
must(existsSync(join(main, 'java/app/yedraken/wellness/MainActivity.java')), 'native code not copied');

const version = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version;
const [a, b, c] = version.split('.').map(Number);
edit(join(root, 'android/app/build.gradle'), (s) => {
  s = s.replace(/versionCode \d+/, `versionCode ${a * 10000 + b * 100 + c}`).replace(/versionName "[^"]*"/, `versionName "${version}"`);
  // One fixed key, so a new build installs over the old one. A different key would mean uninstalling, which deletes your data.
  if (!s.includes('wellness.keystore')) s = s.replace(/android\s*\{/, `android {\n    signingConfigs {\n        debug {\n            storeFile file("../../native/android/wellness.keystore")\n            storePassword "android"\n            keyAlias "androiddebugkey"\n            keyPassword "android"\n        }\n    }`);
  must(s.includes('wellness.keystore') && s.includes(`versionName "${version}"`), 'build.gradle not updated');
  return s;
});
console.log(`Android project ready, version ${version}`);
