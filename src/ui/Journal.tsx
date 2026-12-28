import { Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { niceDay } from '../core/dates';
import { PROMPTS, promptFor } from '../core/mind';
import type { JournalSort } from '../core/types';
import { write } from '../app/mind';
import { local } from '../app/platform';
import { put, remove, restore, useStore } from '../app/store';
import { Page, toast } from './bits';
import { Back } from './Plan';

const SORTS = Object.keys(PROMPTS) as JournalSort[];
/** Somewhere to put things. What you're halfway through writing survives a reload, and nothing here is ever read by anyone else. */
export function JournalPage({ go, start }: { go: (r: string) => void; start?: string }) {
  const st = useStore(), all = st.list('journal').sort((a, b) => b.at - a.at), hour = new Date().getHours();
  const [sort, setSort] = useState<JournalSort>(SORTS.includes(start as JournalSort) ? (start as JournalSort) : hour >= 18 ? 'evening' : 'free'), [text, setText] = useState(() => local.get<string>('draft', '')), [q, setQ] = useState(''), [only, setOnly] = useState<JournalSort | ''>(''), [n, setN] = useState(15), [open, setOpen] = useState<string | null>(null);
  useEffect(() => { local.set('draft', text || null); }, [text]);
  const p = PROMPTS[sort], ask = promptFor(sort), words = q.toLowerCase().split(/\s+/).filter(Boolean), list = all.filter((j) => (!only || j.sort === only) && words.every((w) => `${j.text} ${j.prompt ?? ''}`.toLowerCase().includes(w)));
  const save = () => { if (!text.trim()) return; const id = write(sort, text, ask); setText(''); toast(sort === 'dump' ? 'Put down. It’ll be here in the morning' : 'Saved', () => remove(id)); };
  return (
    <Page title="Journal" back={<Back to="/mind" name="Mind" go={go} />}>
      <div className="grid pc:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] gap-x-12 gap-y-9 items-start">
        <form className="min-w-0" onSubmit={(e) => { e.preventDefault(); save(); }}>
          <div className="flex flex-wrap gap-2 mb-4" role="group" aria-label="What kind">{SORTS.map((s) => <button key={s} type="button" className="chip" aria-pressed={s === sort} onClick={() => setSort(s)}>{PROMPTS[s].name}</button>)}</div>
          <label><span className="wide text-[1.375rem] block mb-2">{ask}</span><textarea className="field !min-h-40 py-2.5 text-[1.0625rem]" value={text} maxLength={20000} placeholder={p.place} onChange={(e) => setText(e.target.value)} /></label>
          <button className="btn btn-go w-full mt-3" disabled={!text.trim()}>Save</button>
          <p className="text-soft text-[0.9375rem] mt-3">It stays on your devices, along with everything else. It’s in your sync file and backups too, so lock a backup with a password if you keep it somewhere shared.</p></form>
        <section className="min-w-0"><h2 className="h-sec mb-2">What you’ve written</h2>{all.length ? <>
          {all.length > 4 && <div className="grid grid-cols-[1fr_9.5rem] gap-2 mb-2"><input className="field" type="search" aria-label="Search your journal" placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} /><select className="field" aria-label="Show" value={only} onChange={(e) => setOnly(e.target.value as JournalSort | '')}><option value="">Everything</option>{SORTS.map((s) => <option key={s} value={s}>{PROMPTS[s].name}</option>)}</select></div>}
          <ul className="rows border-y border-line">{list.slice(0, n).map((j) => <li key={j.id} className="py-3 flex gap-2"><div className="flex-1 min-w-0"><p className="text-soft text-[0.9375rem]">{niceDay(j.day)}, {new Date(j.at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}{j.sort === 'free' ? '' : `. ${j.prompt ?? PROMPTS[j.sort]?.name ?? ''}`}</p>
            {open === j.id ? <textarea className="field mt-1 !min-h-32 py-2" aria-label="Change what you wrote" autoFocus defaultValue={j.text} maxLength={20000} onBlur={(e) => { const { id, updatedAt: _u, ...x } = j, v = e.target.value.trim(); if (v && v !== j.text) { put(id, 'journal', { ...x, text: v }); toast('Changed'); } setOpen(null); }} /> : <button className="text-left whitespace-pre-wrap break-words w-full min-h-11" onClick={() => setOpen(j.id)}>{j.text}</button>}</div><button className="icon-btn" aria-label={`Delete what you wrote ${niceDay(j.day)}`} onClick={() => { remove(j.id); toast('Deleted', () => restore(j.id)); }}><Trash2 size={18} /></button></li>)}</ul>
          {!list.length && <p className="py-3 text-soft">Nothing matches.</p>}{list.length > n && <button className="btn btn-sm mt-3" onClick={() => setN(n + 30)}>Show older</button>}</> : <p className="text-soft">Nothing yet. One line counts.</p>}</section>
      </div>
    </Page>
  );
}
