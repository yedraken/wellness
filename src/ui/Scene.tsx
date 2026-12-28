import { Maximize2, Play, Square, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { clock } from '../core/dates';
import { sameMix, SCENES, type SceneId } from '../core/sounds';
import { play, setMix, stop, useAmbient } from '../app/ambient';
import { keepAwake } from '../app/sound';
import { elapsed, remaining } from '../app/study';
import { PAINT } from './scenery';
import { useNow } from './Session';
import { Volume } from './Sounds';
import { useStudy } from './Study';

/** Draws a place. Still if you've asked for less movement, or if it's only a thumbnail. */
export function Scenery({ id, still, className = '' }: { id: SceneId; still?: boolean; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = ref.current, c = el?.getContext('2d'); if (!el || !c) return;
    const calm = still || matchMedia('(prefers-reduced-motion: reduce)').matches; let f = 0, last = 0;
    const draw = (t: number) => { const k = still ? 1 : Math.min(1.5, devicePixelRatio || 1), w = Math.max(1, el.clientWidth), h = Math.max(1, el.clientHeight); if (el.width !== Math.round(w * k) || el.height !== Math.round(h * k)) { el.width = Math.round(w * k); el.height = Math.round(h * k); } c.setTransform(k, 0, 0, k, 0, 0); PAINT[id](c, w, h, t); };
    const loop = (now: number) => { f = requestAnimationFrame(loop); if (now - last < 40) return; last = now; draw(now / 1000 + 5); }; // 25 a second is plenty, and kinder to the battery
    if (calm) { draw(8); const o = new ResizeObserver(() => draw(8)); o.observe(el); return () => o.disconnect(); }
    f = requestAnimationFrame(loop); return () => cancelAnimationFrame(f);
  }, [id, still]);
  return <canvas ref={ref} className={`block w-full h-full ${className}`} aria-hidden="true" />;
}
/** The whole screen as somewhere else. The controls get out of the way after a few seconds. */
export function ScenePage({ id, go }: { id?: string; go: (r: string) => void }) {
  const s = SCENES.find((x) => x.id === id) ?? SCENES[0], a = useAmbient(), r = useStudy(), here = a.on && sameMix(a.mixes[a.slot], s.mix);
  const [show, setShow] = useState(true), [touch, setTouch] = useState(0), busy = !!r && (r.phase === 'focus' || r.phase === 'break'), now = useNow(1000, busy && !!r?.since);
  useEffect(() => { if (!show || !here) return; const t = setTimeout(() => setShow(false), 5000); return () => clearTimeout(t); }, [show, touch, here]);
  useEffect(() => { keepAwake(true); return () => { keepAwake(false); if (document.fullscreenElement) void document.exitFullscreen().catch(() => {}); }; }, []);
  const poke = () => { setShow(true); setTouch((x) => x + 1); }, leave = () => (history.length > 1 ? history.back() : go('/sounds'));
  const start = () => { const slot = busy ? 'study' : 'free'; if (a.on && a.slot !== slot) stop(); setMix(slot, s.mix); play(slot, 3); };
  return (
    <div className="floor fixed inset-0 z-30 !min-h-0 overflow-hidden" onPointerMove={poke} onPointerDown={poke} onFocus={poke} onKeyDown={(e) => { if (e.key === 'Escape') leave(); }}>
      <Scenery id={s.id} className="absolute inset-0" />
      {busy && <p className="wide absolute top-[calc(1.25rem+env(safe-area-inset-top,0px))] left-5 text-[2rem] text-chalk [text-shadow:0_1px_8px_#000]">{clock(r.total ? Math.ceil(remaining(r, now)) : elapsed(r, now))}</p>}
      <div className={`absolute inset-x-0 top-0 p-3 pt-[calc(.75rem+env(safe-area-inset-top,0px))] flex justify-end gap-2 transition-opacity duration-500 ${show ? '' : 'opacity-0'}`}>{document.fullscreenEnabled && <button className="icon-btn bg-rubber/70" aria-label="Fill the screen" onClick={() => void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {})}><Maximize2 size={20} /></button>}<button className="icon-btn bg-rubber/70" aria-label="Close" onClick={leave}><X /></button></div>
      <div className={`absolute inset-x-0 bottom-0 p-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] transition-opacity duration-500 ${show ? '' : 'opacity-0'}`}><div className="max-w-lg mx-auto rounded-md bg-rubber/85 p-4 grid gap-2"><div className="flex items-center justify-between gap-3"><div><h1 className="h-sec">{s.name}</h1><p className="text-soft text-[0.9375rem]">{s.about}</p></div><button className={`btn shrink-0 ${here ? '' : 'btn-go'}`} onClick={() => (here ? stop() : start())}>{here ? <><Square size={16} aria-hidden="true" />Stop</> : <><Play size={16} aria-hidden="true" />Play</>}</button></div>{here && <Volume />}</div></div>
    </div>
  );
}
