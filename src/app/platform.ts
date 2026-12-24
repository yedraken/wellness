import { Capacitor } from '@capacitor/core';
import { desk } from './desk';
export const isAndroid = Capacitor.isNativePlatform();
/** The one-page preview: sample data only, no reminders, files or sync. */
export const isPreview = import.meta.env.MODE === 'single';
/** The Windows app. The same pages in a browser are neither this nor Android. */
export const isDesktop = !!desk;
/** Browsers can only show reminders while the app is open. */
export const canNotify = !isPreview && (isAndroid || isDesktop || (typeof Notification !== 'undefined' && window.isSecureContext && window.top === window.self));

/** localStorage can be blocked (private windows, embedded previews), so nothing may depend on it. */
export const local = {
  get<T>(k: string, d: T): T { try { const v = localStorage.getItem(`wellness.${k}`); return v === null ? d : (JSON.parse(v) as T); } catch { return d; } },
  set(k: string, v: unknown) { try { if (v === null || v === undefined) localStorage.removeItem(`wellness.${k}`); else localStorage.setItem(`wellness.${k}`, JSON.stringify(v)); } catch { /* not kept */ } },
};
export function download(name: string, text: string, type: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
}
/** Saves a file: a share sheet on the phone (its web view can't download), a download elsewhere. */
export async function saveFile(name: string, text: string, type: string): Promise<void> {
  if (isPreview) throw new Error('The preview can’t save files. The real app can.');
  if (!isAndroid) return download(name, text, type);
  const [{ Filesystem, Directory, Encoding }, { Share }] = await Promise.all([import('@capacitor/filesystem'), import('@capacitor/share')]);
  const { uri } = await Filesystem.writeFile({ path: name, data: text, directory: Directory.Cache, encoding: Encoding.UTF8 });
  await Share.share({ title: name, files: [uri] });
}
