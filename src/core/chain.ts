import type { Mix } from './sounds';

/**
 * A routine: several things from the app, one after another, moving on by itself. Breathe, study with something playing,
 * stretch, write down what you remember. Each one can have its own reminder.
 */
export type StepKind = 'breathe' | 'meditate' | 'focus' | 'recall' | 'stretch' | 'move' | 'write' | 'rest';
export interface ChainStep { kind: StepKind; mins: number; /** Which breathing pattern, meditation or stretching routine. */ ref?: string; name?: string; note?: string; /** For studying: what plays, and whether distractions are held back. */ mix?: Mix; deep?: boolean }
export interface Chain { name: string; about?: string; steps: ChainStep[]; at?: { on: boolean; time: string; days: number[] }; made?: number }
export const KINDS: { id: StepKind; name: string; about: string; mins: number; ref?: string; note?: string }[] = [
  { id: 'breathe', name: 'Guided breathing', about: 'Follow the loop', mins: 2, ref: 'even' },
  { id: 'meditate', name: 'Meditation', about: 'A guided session', mins: 5, ref: 'breathfocus' },
  { id: 'focus', name: 'Deep focus', about: 'A study block, with sound if you like', mins: 25 },
  { id: 'recall', name: 'Active recall', about: 'Write down what you remember, then check it', mins: 10 },
  { id: 'stretch', name: 'Stretch', about: 'Follow a routine', mins: 3, ref: 'desk' },
  { id: 'move', name: 'Movement break', about: 'Up, out of the chair, and some water', mins: 5, note: 'Ten squats, roll your shoulders, and fill your glass.' },
  { id: 'write', name: 'Write something down', about: 'A line or two in your journal', mins: 3, note: 'How did it go, and what’s next?' },
  { id: 'rest', name: 'Do nothing', about: 'A proper rest, no screen', mins: 5, note: 'Look out of a window. Nothing to do until it rings.' },
];
export const kindOf = (id: string) => KINDS.find((k) => k.id === id) ?? KINDS[7];
export const chainMins = (c: Pick<Chain, 'steps'>) => c.steps.reduce((a, s) => a + s.mins, 0);
type Preset = Chain & { id: string };
export const CHAINS: Preset[] = [
  { id: 'revise', name: 'Revision', about: 'An hour that starts calm and ends with a plan', steps: [
    { kind: 'breathe', name: 'Settle in', mins: 2, ref: 'even' }, { kind: 'focus', name: 'Deep focus', mins: 25, mix: { piano: 0.65, rain: 0.35 }, deep: true }, { kind: 'move', name: 'Movement break', mins: 5, note: 'Desk stretches and a glass of water.' },
    { kind: 'recall', name: 'Active recall', mins: 25, note: 'Close your notes. Write everything you remember, then open them and fill the gaps.' }, { kind: 'write', name: 'Finish and reflect', mins: 3, note: 'What stuck, what didn’t, and what’s first next time?' }] },
  { id: 'wake', name: 'Waking up', about: 'Ten minutes before the day gets hold of you', steps: [
    { kind: 'meditate', name: 'Morning reset', mins: 2, ref: 'reset' }, { kind: 'stretch', name: 'Get the stiffness out', mins: 5, ref: 'morning' }, { kind: 'write', name: 'One thing for today', mins: 2, note: 'What’s the one thing you want to get done?' }] },
  { id: 'work', name: 'Working', about: 'Two good blocks with a real break between them', steps: [
    { kind: 'meditate', name: 'Settle', mins: 2, ref: 'settle' }, { kind: 'focus', name: 'First block', mins: 50, mix: { keys: 0.75 } }, { kind: 'stretch', name: 'Desk break', mins: 4, ref: 'desk' }, { kind: 'focus', name: 'Second block', mins: 50, mix: { keys: 0.75 } }, { kind: 'rest', name: 'Away from the screen', mins: 10, note: 'Outside, if you can.' }] },
  { id: 'after', name: 'After the gym', about: 'Bring it all back down', steps: [
    { kind: 'breathe', name: 'Slow your breathing', mins: 3, ref: 'cooldown' }, { kind: 'stretch', name: 'Hips and hamstrings', mins: 8, ref: 'hips' }, { kind: 'meditate', name: 'Let it soak in', mins: 3, ref: 'aftergym' }] },
  { id: 'relax', name: 'Relaxing', about: 'Twenty minutes with nothing to show for it', steps: [
    { kind: 'breathe', name: 'Long breaths out', mins: 2, ref: 'sigh' }, { kind: 'meditate', name: 'Let go of tension', mins: 8, ref: 'release' }, { kind: 'rest', name: 'Do nothing', mins: 10, note: 'Lie on the floor. Tea counts.' }] },
  { id: 'bed', name: 'Going to bed', about: 'Empties your head, then switches everything off', steps: [
    { kind: 'write', name: 'Get it out of your head', mins: 4, note: 'Anything you’re still carrying: worries, jobs, tomorrow. It’ll be here in the morning.' }, { kind: 'stretch', name: 'Easy stretches', mins: 6, ref: 'bed' }, { kind: 'meditate', name: 'Letting go of the day', mins: 10, ref: 'letgo' }] },
];
/** A step from another device might name something this version hasn't got, or be a daft length. */
export const cleanStep = (s: ChainStep): ChainStep => ({ ...s, kind: kindOf(s.kind).id, mins: Math.max(1, Math.min(180, Math.round(Number(s.mins)) || 5)) });
