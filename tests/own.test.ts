import { describe, expect, it } from 'vitest';
import { tiresOf } from '../src/core/cardio';
import { exercise, setOwnExercises } from '../src/core/exercises';
import { guessFrom, sameName } from '../src/core/guess';
import { noPicture } from '../src/core/moves';
import { analyse, setsCsv } from '../src/core/overload';
import { suggest } from '../src/core/progress';
import { recovery } from '../src/core/recover';
import { prs, setsPerMuscle } from '../src/core/stats';
import type { Exercise } from '../src/core/types';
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
});
