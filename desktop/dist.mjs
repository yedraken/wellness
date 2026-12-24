// Packs the built app (../dist) into an installer, with the same version number as the phone app.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const r = spawnSync('npx', ['electron-builder', '--win', '--publish', 'never', `-c.extraMetadata.version=${version}`], { stdio: 'inherit', shell: true, cwd: fileURLToPath(new URL('.', import.meta.url)) });
process.exit(r.status ?? 1);
