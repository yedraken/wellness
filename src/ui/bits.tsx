import { X } from 'lucide-react';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { PLACES, type Place } from '../core/types';

export function Choice<T extends string | number>({ label, value, options, onChange }: { label: string; value: T | undefined; options: { id: T; name: ReactNode }[]; onChange: (v: T) => void }) {
  return (
    <div className="choice" role="radiogroup" aria-label={label} onKeyDown={arrows}>
      {options.map((o, i) => (
        <button key={o.id} type="button" role="radio" aria-checked={o.id === value} tabIndex={o.id === value || (value === undefined && i === 0) ? 0 : -1} onClick={() => onChange(o.id)}>{o.name}</button>
      ))}
    </div>
  );
}
/** Six places is too many to sit side by side on a phone. */
export const PlaceSelect = ({ label, value, onChange }: { label: string; value: Place; onChange: (p: Place) => void }) => <select className="field" aria-label={label} value={value} onChange={(e) => onChange(e.target.value as Place)}>{PLACES.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>;
export function arrows(e: React.KeyboardEvent<HTMLElement>) {
  const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
  if (!d) return;
  const b = [...e.currentTarget.querySelectorAll<HTMLElement>('[role=radio],[role=tab]')];
  const n = b[(b.indexOf(document.activeElement as HTMLElement) + d + b.length) % b.length];
  if (n) { e.preventDefault(); n.focus(); n.click(); }
}
export function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return <button type="button" role="switch" className="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} />;
}
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const r = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => { const d = r.current!; if (!d.open) d.showModal(); document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = ''; }; }, []);
  return (
    <dialog ref={r} className="sheet" aria-labelledby={id} onClose={onClose} onClick={(e) => { if (e.target === r.current) r.current?.close(); }}>
      <div className="p-4 pc:p-6 pb-[calc(1.5rem+var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px)))]">
        <div className="flex items-start justify-between gap-3 mb-3">
          <h2 id={id} className="h-sec text-[1.375rem] pt-2">{title}</h2>
          <button type="button" className="icon-btn -mr-2" aria-label="Close" onClick={() => r.current?.close()}><X /></button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
/** A number box that keeps what you type until you leave it, so "7." or an empty box doesn't jump about. */
export function NumField({ value, onChange, label, min = 0, max = 100000, className = 'field', placeholder, id }: { value: number | undefined; onChange: (v: number | undefined) => void; label?: string; min?: number; max?: number; className?: string; placeholder?: string; id?: string }) {
  const [text, setText] = useState<string | null>(null);
  const shown = text ?? (value === undefined ? '' : String(value));
  return (
    <input id={id} className={className} inputMode="decimal" aria-label={label} placeholder={placeholder} value={shown}
      onFocus={(e) => e.target.select()}
      onChange={(e) => {
        const t = e.target.value.replace(',', '.').replace(/[^\d.]/g, '');
        setText(t);
        if (t === '') return onChange(undefined);
        const n = Number(t);
        if (Number.isFinite(n) && n >= min && n <= max) onChange(n);
      }}
      onBlur={() => setText(null)} />
  );
}
export function Stepper({ value, onChange, label, down, up }: { value: number | undefined; onChange: (v: number | undefined) => void; label: string; down: () => void; up: () => void }) {
  return (
    <div className="step" role="group" aria-label={label}>
      <button type="button" aria-label={`Less: ${label}`} onClick={down}>−</button>
      <NumField className="" value={value} onChange={onChange} label={label} max={2000} placeholder="–" />
      <button type="button" aria-label={`More: ${label}`} onClick={up}>+</button>
    </div>
  );
}
let showToast: (t: { text: string; undo?: () => void }) => void = () => {};
export const toast = (text: string, undo?: () => void) => showToast({ text, undo });
export function Toaster() {
  const [t, set] = useState<{ text: string; undo?: () => void } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  showToast = (x) => { set(x); clearTimeout(timer.current); timer.current = setTimeout(() => set(null), x.undo ? 7000 : 4000); };
  return (
    <div role="status" className="fixed inset-x-0 top-[calc(3.75rem+var(--safe-area-inset-top,env(safe-area-inset-top,0px)))] pc:top-auto pc:bottom-6 z-40 grid place-items-center px-4 pointer-events-none">
      {t && (
        <div className="pointer-events-auto flex items-center gap-2 rounded-lg bg-chalk text-rubber border-2 border-rubber px-4 min-h-12 shadow-lg max-w-md">
          <span className="py-2">{t.text}</span>
          {t.undo && <button className="min-h-11 -mr-2 px-3 font-bold underline" onClick={() => { t.undo!(); set(null); }}>Undo</button>}
        </div>
      )}
    </div>
  );
}
export function Page({ title, children, aside, back }: { title: string; children: ReactNode; aside?: ReactNode; /** Above the title: the way back to wherever this belongs. */ back?: ReactNode }) {
  return (
    <div className={`px-4 pc:px-8 max-w-6xl ${back ? 'pt-2 pb-5' : 'py-5'}`}>
      {back}
      <div className="flex items-end justify-between gap-3 mb-4 flex-wrap"><h1 className="h-page">{title}</h1>{aside}</div>
      {children}
    </div>
  );
}
export const DAYS_ORDER = [1, 2, 3, 4, 5, 6, 0];
export function DayPicker({ days, onChange, label }: { days: number[]; onChange: (d: number[]) => void; label: string }) {
  const n = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  return (
    <div className="flex gap-1.5" role="group" aria-label={label}>
      {DAYS_ORDER.map((d) => <button key={d} type="button" className="chip flex-1 !px-0 min-w-0" aria-label={n[d]} aria-pressed={days.includes(d)} onClick={() => onChange(days.includes(d) ? days.filter((x) => x !== d) : [...days, d].sort())}>{n[d].slice(0, 2)}</button>)}
    </div>
  );
}
