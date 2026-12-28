import { registerPlugin } from '@capacitor/core';
import { isAndroid, local } from './platform';

/** Reads lines aloud: the phone's own voice in the Android app, whose web view has none, and the browser's elsewhere. */
const Native = registerPlugin<{ speak(o: { text: string; rate: number; volume: number }): Promise<{ ok: boolean }>; hush(): Promise<void> }>('Voice');
/** The voice has its own level, apart from the music and the sounds. */
export const voiceLevel = () => local.get('voiceLevel', 1);
export const setVoiceLevel = (v: number) => local.set('voiceLevel', v);
export function speak(text: string, rate = 0.95): void {
  if (isAndroid) { void Native.speak({ text, rate, volume: voiceLevel() }).catch(() => { /* no voice on this phone */ }); return; }
  try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = 'en-GB'; u.rate = rate; u.volume = voiceLevel(); speechSynthesis.speak(u); } catch { /* no voice here */ }
}
export function hush(): void {
  if (isAndroid) { void Native.hush().catch(() => {}); return; }
  try { speechSynthesis.cancel(); } catch { /* no voice here */ }
}
