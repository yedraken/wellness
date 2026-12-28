import { describe, expect, it } from 'vitest';
import { BREATHS, guided, linesFor, MEDITATIONS, ownBreath, perMinute, phaseAt, PROGRAMMES, programmeDone, THEMES } from '../src/core/breath';
import { CHAINS, chainMins, cleanStep, KINDS } from '../src/core/chain';
import { addDays, daysBetween, fromKey } from '../src/core/dates';
import { bestWindow, bySound, DEFAULT_TABLE, dueTopics, examPlan, GAPS, heatmap, nextExam, reviewed, subjectProgress, timetable, unfinished } from '../src/core/revise';
import { afterSleep, minsAsleep, steadiness } from '../src/core/sleep';
import { ROUTINES } from '../src/core/stretch';
import type { Exam, Study, Subject, Topic } from '../src/core/types';
import { T } from './fixtures';

const block = (ago: number, h: number, x: Partial<Study> = {}): Study & { id: string } => { const day = addDays(T, -ago), d = fromKey(day); d.setHours(h); return { id: `${ago}-${h}-${x.task ?? ''}`, day, start: +d, secs: 1500, mins: 25, ...x }; };
const topic = (id: string, x: Partial<Topic> = {}): Topic & { id: string } => ({ id, name: id, made: T, stage: 0, times: 0, subject: 'a', ...x });

describe('spaced reviews', () => {
  it('leaves longer each time it goes well, and starts again when it doesn’t', () => {
    let t: Topic = topic('x'), day = T; const gaps: number[] = [];
    for (let i = 0; i < 7; i++) { t = reviewed(t, 1, day); gaps.push(daysBetween(day, t.due!)); day = t.due!; }
    expect(gaps).toEqual([...GAPS, 60]); expect(daysBetween(day, reviewed(t, 0, day).due!)).toBe(1); expect(daysBetween(T, reviewed(topic('y'), 2, T).due!)).toBe(3); expect(t.times).toBe(7);
  });
  it('always comes round again before the exam', () => { expect(reviewed(topic('x', { last: T, stage: 3 }), 1, T, addDays(T, 9)).due).toBe(addDays(T, 8)); expect(reviewed(topic('x', { last: T, stage: 3 }), 1, T, addDays(T, 1)).due).toBe(addDays(T, 30)); });
  it('lists what’s due, longest waiting first, and leaves out what hasn’t been started', () => expect(dueTopics([topic('new'), topic('b', { due: T }), topic('a', { due: addDays(T, -4) }), topic('later', { due: addDays(T, 1) })], T).map((t) => t.id)).toEqual(['a', 'b']));
});
describe('exams and the timetable', () => {
  const S = (id: string, x: Partial<Subject> = {}): Subject & { id: string } => ({ id, name: id, colour: '#000', ...x }), exam = (subject: string, inDays: number): Exam => ({ subject, name: 'Paper 1', day: addDays(T, inDays) });
  it('works back from the day, without gaps or overlaps, however close it is', () => {
    for (let d = 0; d < 60; d++) { const p = examPlan(exam('a', d), [topic('1'), topic('2')], T); let next = T; for (const s of p.stages) { expect(s.from, `${d} days`).toBe(next); expect(s.to >= s.from, `${d} days`).toBe(true); next = addDays(s.to, 1); } expect(next).toBe(addDays(T, d)); }
    expect(examPlan(exam('a', 28), Array.from({ length: 9 }, (_, i) => topic(`${i}`)), T)).toMatchObject({ days: 28, left: 9, perWeek: 3, tight: false }); expect(examPlan(exam('a', 6), Array.from({ length: 9 }, (_, i) => topic(`${i}`)), T).tight).toBe(true);
  });
  const three = [S('a', { weekly: 120 }), S('b', { weekly: 120 }), S('c', { weekly: 60 })], table = { ...DEFAULT_TABLE, days: [0, 1, 2, 3, 4, 5, 6], mins: 75 };
  it('shares the week out by what you asked for, one after another', () => {
    const l = timetable(table, three, [], [], [], '2026-12-21'); expect(l).toHaveLength(21); const n = (id: string) => l.filter((x) => x.subject === id).length; expect(Math.abs(n('a') - n('b'))).toBeLessThanOrEqual(1); expect(n('a')).toBeGreaterThan(n('c')); expect(n('c')).toBeGreaterThanOrEqual(3);
    l.forEach((x, i) => { if (i) expect(x.subject).not.toBe(l[i - 1].subject); }); expect(l.slice(0, 3).map((x) => x.time)).toEqual(['16:00', '16:30', '17:00']);
  });
  it('says on Wednesday what it said on Monday', () => { const mon = timetable(table, three, [], [], [], '2026-12-21').filter((x) => x.day >= T && x.day <= '2026-12-27'), wed = timetable(table, three, [], [], [], T).filter((x) => x.day <= '2026-12-27'); expect(wed.map((x) => x.subject)).toEqual(mon.map((x) => x.subject)); });
  it('leans towards an exam as it gets close, then lets go of it', () => {
    const e = [exam('c', 5)], l = timetable(table, three, e, [], [], T); expect(l.filter((x) => x.subject === 'c').length).toBeGreaterThan(timetable(table, three, [], [], [], T).filter((x) => x.subject === 'c').length); expect(l.some((x) => x.day === e[0].day && x.subject === 'c')).toBe(false);
    expect(timetable(table, [S('a', { weekly: 60 }), S('z')], [exam('z', -1)], [], [], T).some((x) => x.subject === 'z')).toBe(false); expect(nextExam('c', [exam('c', 9), exam('c', 3), exam('c', -2)], T)!.day).toBe(addDays(T, 3));
  });
  it('gives out topics that are due first, each once, and ticks off what you’ve done', () => {
    const l = timetable(table, [S('a')], [], [topic('new1'), topic('new2', { made: addDays(T, 1) }), topic('due', { due: T, last: addDays(T, -3) })], [], T); expect(l.slice(0, 4).map((x) => x.topic)).toEqual(['due', 'new1', 'new2', undefined]);
    const d = timetable(table, [S('a')], [], [], [block(0, 9, { subject: 'a' }), block(0, 10, { subject: 'a' })], T); expect(d.filter((x) => x.day === T).map((x) => x.done)).toEqual([true, true, false]);
  });
  it('stays out of the way when it’s off or there’s nothing to plan', () => { expect(timetable(undefined, three, [], [], [], T)).toEqual([]); expect(timetable({ ...table, on: false }, three, [], [], [], T)).toEqual([]); expect(timetable(table, [], [], [], [], T)).toEqual([]); expect(timetable({ ...table, days: [] }, three, [], [], [], T)).toEqual([]); });
  it('adds up each subject by day and week', () => expect(subjectProgress('a', S('a', { daily: 50 }), [block(0, 9, { subject: 'a' }), block(1, 9, { subject: 'a' }), block(8, 9, { subject: 'a' }), block(0, 9, { subject: 'b' })], T)).toEqual({ today: 25, week: 50, daily: 50, weekly: undefined }));
});
describe('looking back at studying', () => {
  it('brings back what you didn’t finish, once each, and not today’s', () => {
    const l = [block(1, 9, { task: 'Essay' }), block(2, 9, { task: 'essay', finished: true }), block(1, 10, { task: 'Quiz', finished: true }), block(3, 9, { task: 'Quiz' }), block(0, 9, { task: 'Now' }), block(9, 9, { task: 'Old' })]; expect(unfinished(l, T).map((x) => x.task)).toEqual(['Essay']);
  });
  it('draws a year that ends today', () => { const h = heatmap([block(0, 9), block(1, 9), block(3, 9, { secs: 9000 })], T); expect(h.weeks).toHaveLength(53); expect(h.weeks.at(-1)!.at(-1)!.day).toBe(T); expect(h.weeks.flat().every((d, i, a) => !i || d.day === addDays(a[i - 1].day, 1))).toBe(true); expect([h.days, h.run, h.best]).toEqual([3, 2, 2]); expect(heatmap([block(1, 9)], T).run).toBe(1); });
  it('compares sounds only with enough blocks, and counts silence as one', () => {
    const l = [...Array.from({ length: 10 }, (_, i) => block(i, 9, { sound: 'Piano', early: i === 0 })), ...Array.from({ length: 5 }, (_, i) => block(i, 11, { sound: '', early: i < 2 })), ...Array.from({ length: 4 }, (_, i) => block(i, 13, { sound: 'Techno' })), ...Array.from({ length: 9 }, (_, i) => block(i, 15))];
    expect(bySound(l, T).map((s) => [s.name, s.done, s.of, s.pct])).toEqual([['Piano', 9, 10, 90], ['Silence', 3, 5, 60]]);
  });
  it('finds your good hours, once there’s enough to go on', () => { expect(bestWindow(Array.from({ length: 7 }, (_, i) => block(i, 10)), T)).toBe(null); const w = bestWindow([...Array.from({ length: 8 }, (_, i) => block(i, i % 2 ? 10 : 11)), ...Array.from({ length: 5 }, (_, i) => block(i, 20, { early: true }))], T)!; expect([w.from, w.to, w.done]).toEqual([10, 12, 8]); });
});
describe('sleep', () => {
  const night = (ago: number, bed: string, up: string, quality?: number) => ({ day: addDays(T, -ago), bed, up, quality });
  it('counts across midnight', () => { expect(minsAsleep({ bed: '23:30', up: '07:00' })).toBe(450); expect(minsAsleep({ bed: '00:30', up: '07:00' })).toBe(390); });
  it('measures how regular you are either side of midnight', () => { const s = steadiness([night(0, '23:50', '07:00'), night(1, '00:10', '07:10'), night(2, '00:00', '07:00'), night(3, '23:55', '07:05'), night(4, '00:05', '07:00')], T)!; expect(s.word).toBe('Very steady'); expect(s.usualBed % 1440).toBe(0); expect(steadiness([night(0, '23:00', '07:00')], T)).toBe(null); });
  it('compares days after long and short nights, and only when there’s something in it', () => {
    const l = Array.from({ length: 12 }, (_, i) => night(i, i % 2 ? '22:30' : '01:00', '07:00')), moods = l.map((s, i) => ({ day: s.day, at: i, v: i % 2 ? 4 : 2 })), same = l.map((s, i) => ({ day: s.day, at: i, v: 3 }));
    expect(afterSleep(l, moods, [], [], T).pairs).toMatchObject([{ id: 'mood', better: 'long', nLong: 6, nShort: 6 }]); expect(afterSleep(l, same, [], [], T).pairs[0].better).toBe(null); expect(afterSleep(l.slice(0, 5), moods, [], [], T).pairs).toEqual([]);
  });
});
describe('sessions', () => {
  it('has something for every moment, with enough to say, and no repeats', () => {
    expect(MEDITATIONS.length).toBeGreaterThanOrEqual(22); expect(new Set([...MEDITATIONS, ...BREATHS].map((m) => m.id)).size).toBe(MEDITATIONS.length + BREATHS.length);
    for (const t of THEMES) expect(MEDITATIONS.filter((m) => m.theme === t.id).length, t.name).toBeGreaterThanOrEqual(3);
    for (const m of MEDITATIONS) { expect(m.lines.length, m.name).toBeGreaterThanOrEqual(6); expect(new Set(m.lines).size > m.lines.length * 0.7, m.name).toBe(true); expect(m.mins).toEqual([...m.mins].sort((a, b) => a - b)); for (const l of m.lines) expect(l, `${m.name}: ${l}`).not.toMatch(/'|"|—|\s-\s/); if (m.theme === 'sleep') expect(m.quiet, m.name).toBe(true); else expect(m.quiet).toBeFalsy(); }
    // Slow enough to follow at the shortest length, and never a silence so long you'd wonder if it had stopped.
    for (const m of MEDITATIONS) { expect((m.mins[0] * 60) / m.lines.length, `${m.name} rushes`).toBeGreaterThan(9); if (!m.quiet) expect((m.mins.at(-1)! * 60) / m.lines.length, m.name).toBeLessThan(100); }
  });
  it('says less when you ask it to, keeping the start and the end', () => {
    for (const m of MEDITATIONS) for (const o of ['often', 'some', 'little'] as const) { const l = linesFor(m, o); expect(l[0]).toBe(m.lines[0]); expect(l.at(-1)).toBe(m.lines.at(-1)); if (m.story) expect(l).toBe(m.lines); else if (o === 'little') expect(l).toHaveLength(3); }
    expect([0, 1, 2, 3, 4, 7].map((c) => guided(c, 'some'))).toEqual([true, true, true, true, false, true]); expect(guided(40, 'little')).toBe(false); expect(guided(40, 'often')).toBe(true);
  });
  it('builds a pattern of your own that runs like the others', () => { const b = ownBreath('x', 'Mine', [4, 0, 6, 2], 3); expect(b.phases.map((p) => p.say)).toEqual(['In', 'Out', 'Hold']); expect(b.when).toBe('In 4, out 6, hold 2'); expect(perMinute(b)).toBe(5); expect(phaseAt(b, 13).cycle).toBe(1); expect(b.care).toBeUndefined(); expect(ownBreath('x', 'Mine', [4, 8, 8, 0], 3).care).toBeDefined(); });
  it('has whole programmes, made of real sessions at lengths they come in', () => {
    expect(PROGRAMMES.map((p) => p.days.length)).toEqual([7, 30]); for (const p of PROGRAMMES) for (const [i, d] of p.days.entries()) { const m = MEDITATIONS.find((x) => x.id === d.id); expect(m, `${p.id} day ${i + 1}: ${d.id}`).toBeDefined(); expect(m!.mins, `${p.id} day ${i + 1}: ${d.id}`).toContain(d.mins); }
    expect(programmeDone({ id: 'seven', start: T }, [{ day: T, prog: 'seven' }, { day: T, prog: 'seven' }, { day: addDays(T, 1), prog: 'seven' }, { day: addDays(T, 1), prog: 'thirty' }, { day: addDays(T, -1), prog: 'seven' }])).toBe(2);
  });
});
describe('routines', () => {
  it('only uses things that exist, at lengths that make sense', () => {
    for (const c of CHAINS) { expect(chainMins(c)).toBeGreaterThan(5); for (const s of c.steps) { expect(KINDS.some((k) => k.id === s.kind)).toBe(true); expect(cleanStep(s)).toEqual(s); if (s.kind === 'breathe') expect(BREATHS.some((b) => b.id === s.ref), s.ref).toBe(true); if (s.kind === 'meditate') expect(MEDITATIONS.some((m) => m.id === s.ref), s.ref).toBe(true); if (s.kind === 'stretch') expect(ROUTINES.some((r) => r.id === s.ref), s.ref).toBe(true); } }
    expect(chainMins(CHAINS[0])).toBe(60); expect(cleanStep({ kind: 'hologram' as never, mins: 9999 })).toMatchObject({ kind: 'rest', mins: 180 });
  });
});
