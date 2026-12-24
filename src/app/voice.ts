import { registerPlugin } from '@capacitor/core';
import { isAndroid } from './platform';

/** Reads lines aloud: the phone's own voice in the Android app, whose web view has none, and the browser's elsewhere. */
const Native = registerPlugin<{ speak(o: { text: string; rate: number }): Promise<{ ok: boolean }>; hush(): Promise<void> }>('Voice');
export function speak(text: string, rate = 0.95): void {
  if (isAndroid) { void Native.speak({ text, rate }).catch(() => { /* no voice on this phone */ }); return; }
  try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = 'en-GB'; u.rate = rate; speechSynthesis.speak(u); } catch { /* no voice here */ }
}
export function hush(): void {
  if (isAndroid) { void Native.hush().catch(() => {}); return; }
  try { speechSynthesis.cancel(); } catch { /* no voice here */ }
}
