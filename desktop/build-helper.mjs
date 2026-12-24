// Builds the small deep focus helper with the C# compiler that comes with Windows itself.
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
if (process.platform !== 'win32') { console.log('The deep focus helper is only built on Windows.'); process.exit(process.argv.includes('--maybe') ? 0 : 1); }
const here = fileURLToPath(new URL('.', import.meta.url)), net = join(process.env.SystemRoot, 'Microsoft.NET', 'Framework64', 'v4.0.30319');
mkdirSync(join(here, 'build'), { recursive: true });
execFileSync(join(net, 'csc.exe'), ['/nologo', '/target:winexe', '/platform:x64', '/optimize+', '/warnaserror+', `/out:${join(here, 'build', 'wellness-watch.exe')}`,
  '/r:System.Web.Extensions.dll', ...['UIAutomationClient', 'UIAutomationTypes', 'WindowsBase'].map((d) => `/r:${join(net, 'WPF', `${d}.dll`)}`), join(here, 'watch.cs')], { stdio: 'inherit' });
console.log('Built wellness-watch.exe');
