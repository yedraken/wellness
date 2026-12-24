import { describe, expect, it } from 'vitest';
import { tiresOf } from '../src/core/cardio';
import { allExercises, exercise, setOwnExercises } from '../src/core/exercises';
import { guessFrom, sameName } from '../src/core/guess';
import { noPicture } from '../src/core/moves';
import { analyse, setsCsv } from '../src/core/overload';
import { suggest } from '../src/core/progress';
import { recovery } from '../src/core/recover';
import { prs, setsPerMuscle } from '../src/core/stats';
import { alternatives, buildDay } from '../src/core/swap';
import type { Exercise, SetLog } from '../src/core/types';
import { profile, session, T } from './fixtures';

const flip: Exercise = { id: 'my1', name: 'Tyre flip', pattern: 'other', primary: ['glutes', 'quads'], secondary: ['upperback'], kind: 'machine', needs: [[]], cues: [], own: true };
const drag: Exercise = { ...flip, id: 'my2', name: 'Sled drag', primary: ['hamstrings'], secondary: ['calves'], kind: 'time', far: true, loaded: true, also: 'shins' };
describe('doing your own thing', () => {
  it('guesses what unusual things work, and admits when it can’t', () => {
    expect(guessFrom('Tyre flips')).toMatchObject({ pattern: 'other', primary: ['glutes', 'quads'] });
    expect(guessFrom('Sled drag')).toMatchObject({ kind: 'time', far: true, loaded: true });
    expect(guessFrom('Muscle-ups')!.primary).toEqual(['lats', 'chest']);
    expect(guessFrom('Reverse nordics')!.primary).toEqual(['quads']); expect(guessFrom('Nordics')!.primary).toEqual(['hamstrings']);
    expect(guessFrom('Neck curls')!.also).toBe('neck');
    expect(guessFrom('Zottman curl')).toMatchObject({ primary: ['biceps'], pattern: 'curl' });
    expect(guessFrom('Banded Zottman curl')!.kind).toBe('band');
    for (const n of ['', 'x', 'Gym', 'Landmine rotation', 'Something new', 'Yoga']) expect(guessFrom(n), n).toBeNull();
    expect(sameName('pull up')?.id).toBe('pullup'); expect(sameName('Tyre flip')).toBeUndefined();
  });
  it('counts them towards your muscles, recovery and the spreadsheet', () => {
    setOwnExercises([flip, drag]);
    const s = session(T, 'my1', [{ kg: 100, reps: 6, done: true }, { kg: 100, reps: 6, done: true }]); s.slots[0].note = 'Big one, by the gate'; s.slots.push({ ...s.slots[0], exercise: 'my2', note: undefined, sets: [{ kg: 60, m: 20, done: true }] });
    expect(setsPerMuscle([s])).toMatchObject({ glutes: 2, quads: 2, upperback: 1, hamstrings: 1, calves: 0.5 });
    expect(recovery([{ ...s, end: s.start + 1 }], [], [], s.start + 3_600_000).glutes.state).not.toBe('ready');
    const csv = setsCsv([s], profile()).split('\r\n'); expect(csv[0]).toMatch(/Metres,Main muscles,Helping muscles,Notes$/); expect(csv[1]).toMatch(/"Glutes, Quads",Upper back,"Big one, by the gate"$/); expect(csv[3]).toMatch(/,20,Hamstrings,"Calves, shins",$/);
    expect(noPicture(flip)).toBe(true); expect(noPicture(exercise('bench'))).toBe(false);
    setOwnExercises([]);
  });
  it('tracks weight and distance together', () => {
    setOwnExercises([drag]);
    const a = session('2026-12-20', 'my2', [{ kg: 60, m: 20, done: true }]), further = session(T, 'my2', [{ kg: 60, m: 30, done: true }]), heavier = session(T, 'my2', [{ kg: 70, m: 15, done: true }]), easier = session(T, 'my2', [{ kg: 40, m: 40, done: true }]);
    expect(prs(further, [a])[0].text).toBe('30 metres'); expect(prs(heavier, [a])[0].text).toMatch(/70 kg/); expect(prs(easier, [a])).toEqual([]);
    expect(suggest('my2', 20, 60, [{ day: '2026-12-20', log: a.slots[0] }], profile(), T)).toMatchObject({ target: 25, move: 'up' });
    expect(() => analyse([a, further], profile(), T)).not.toThrow();
    setOwnExercises([]);
  });
  it('lets a hand-typed activity say what it worked', () => {
    expect(tiresOf({ what: 'Aerial silks', main: ['lats'], help: ['abs'] })).toEqual({ lats: 1, abs: 0.4 });
    expect(tiresOf({ what: 'climb' }).forearms).toBeGreaterThan(1); expect(tiresOf({ what: 'Something' })).toEqual({});
  });
  it('isn’t fooled by a word that means something else', () => {
    for (const [n, m] of [['Cross body mountain climbers', 'abs'], ['Paused suitcase carry', 'obliques'], ['Heavy overhead carry', 'shoulders'], ['Reverse nordic curl', 'quads'], ['Bouldering', 'forearms'], ['Neck curl', 'traps']]) expect(guessFrom(n)?.primary, n).toContain(m);
    for (const n of ['Kegels', 'Stair climbing', 'Behind the neck press']) expect(guessFrom(n)?.primary ?? [], n).not.toContain(n[0] === 'S' ? 'forearms' : n[0] === 'B' ? 'traps' : 'glutes');
    expect(guessFrom('Relaxed squat')?.primary).toContain('quads');
    // Dressing up any exercise’s name still finds that exercise.
    for (const e of allExercises()) { if (e.plusBand) continue; const g = guessFrom(`Paused ${e.name}`); if (g) expect(g.primary, e.name).toContain(e.primary[0]); }
  });
  it('gives real advice for weighted carries', () => {
    const at = (kg: number, secs: number, p = profile(), day = '2026-12-20') => suggest('farmer', 20, 40, [{ day, log: session(day, 'farmer', [{ kg, secs, done: true }, { kg, secs: secs + 5, done: true }]).slots[0] }], p, T);
    const up = at(20, 40); expect(up).toMatchObject({ move: 'up', target: 20 }); expect(up.kg).toBeGreaterThan(20);
    expect(at(20, 25)).toMatchObject({ kg: 20, target: 30 }); expect(at(20, 40, profile({ lighterUntil: '2026-12-30' })).kg).toBeLessThan(20); expect(at(20, 40, profile(), '2026-11-20')).toMatchObject({ move: 'back' });
  });
  it('asks for the same again, not more, when you’re holding steady', () => {
    const p = profile({ holding: true }), h = (id: string, x: SetLog) => [{ day: '2026-12-20', log: session('2026-12-20', id, [{ ...x, done: true }, { ...x, done: true }]).slots[0] }];
    expect(suggest('plank', 20, 60, h('plank', { secs: 25, done: true }), p, T)).toMatchObject({ move: 'hold', target: 25 });
    expect(suggest('bench', 5, 8, h('bench', { kg: 60, reps: 6, rir: 3, done: true }), p, T)).toMatchObject({ move: 'hold', target: 6, kg: 60 });
  });
  it('copes when you change what an exercise counts', () => {
    setOwnExercises([drag]);
    const was = session('2026-12-20', 'my2', [{ kg: 60, reps: 10, done: true }]), now = session(T, 'my2', [{ kg: 60, m: 20, done: true }]);
    expect(suggest('my2', 20, 60, [{ day: '2026-12-20', log: was.slots[0] }], profile(), T).move).toBe('first'); expect(prs(now, [was])).toEqual([]);
    setOwnExercises([]);
  });
  it('doesn’t assume your house has it, and forgets it once deleted', () => {
    setOwnExercises([flip]); for (const pl of ['none', 'bands'] as const) expect(alternatives('hipthrust', pl, profile(), T).some((e) => e.id === 'my1')).toBe(false); expect(alternatives('hipthrust', 'gym', profile(), T).some((e) => e.id === 'my1')).toBe(true);
    const day = { id: 'a', name: 'A', slots: [{ ex: 'my1', sets: 3, lo: 5, hi: 8, rest: 90 }] }; expect(buildDay(day, 'gym', 2, profile(), T)[0].ex).toBe('my1');
    setOwnExercises([], [flip]); const d = buildDay(day, 'gym', 2, profile(), T); expect(d).toHaveLength(1); expect(d[0].ex).not.toBe('my1'); expect(exercise('my1').name).toBe('Tyre flip');
    setOwnExercises([]);
  });
});
