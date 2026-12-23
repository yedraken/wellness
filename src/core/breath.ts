export interface Phase { say: string; secs: number; to: number } // `to`: how open the loop is, 0–1
export interface Breath { id: string; name: string; when: string; mins: number; phases: Phase[]; care?: string }
export const BREATHS: Breath[] = [
  { id: 'cooldown', name: 'Post-workout cooldown', when: 'After training, to bring your heart rate down', mins: 3, phases: [{ say: 'In', secs: 4, to: 1 }, { say: 'Out', secs: 6, to: 0 }] },
  { id: 'box', name: 'Box breathing', when: 'To steady yourself before a big lift or meeting', mins: 4, phases: [{ say: 'In', secs: 4, to: 1 }, { say: 'Hold', secs: 4, to: 1 }, { say: 'Out', secs: 4, to: 0 }, { say: 'Hold', secs: 4, to: 0 }] },
  { id: 'even', name: 'Slow and even', when: 'A daily habit; about 5 to 6 breaths a minute', mins: 5, phases: [{ say: 'In', secs: 5.5, to: 1 }, { say: 'Out', secs: 5.5, to: 0 }] },
  { id: 'sigh', name: 'Double-inhale sigh', when: 'When you want to calm down quickly', mins: 2, phases: [{ say: 'In', secs: 2.5, to: 0.75 }, { say: 'Top up', secs: 1, to: 1 }, { say: 'Long out', secs: 6.5, to: 0 }] },
  { id: '478', name: '4-7-8', when: 'In bed, to wind down', mins: 3, phases: [{ say: 'In', secs: 4, to: 1 }, { say: 'Hold', secs: 7, to: 1 }, { say: 'Out', secs: 8, to: 0 }], care: 'The hold is long. If you feel light-headed, breathe normally.' },
];
/** Lines are shown at a share of the total time, so a session stretches to the length you pick. */
export interface Meditation { id: string; name: string; when: string; mins: number[]; lines: string[] }
export const MEDITATIONS: Meditation[] = [
  { id: 'breathfocus', name: 'Follow the breath', when: 'Any time; the simplest place to start', mins: [3, 5, 10, 15], lines: [
    'Sit or lie down. Let your hands rest.', 'Notice where you feel your breath most: nose, chest or belly.', 'Stay with that one spot.', 'Your mind will wander. That’s the exercise, not a mistake.', 'When you notice it has, come back to the next breath.',
    'Let the out-breath be a little longer.', 'Count breaths to ten if it helps, then start again.', 'Back to that one spot.', 'Feel the weight of your body where you’re sitting.', 'Take one deeper breath, and open your eyes when you’re ready.'] },
  { id: 'bodyscan', name: 'Body scan', when: 'After training or on a rest day', mins: [5, 10, 15], lines: [
    'Lie down if you can. Let the floor take your weight.', 'Bring your attention to your feet. Notice warmth, pressure or nothing at all.', 'Move up to your calves and knees. Let them soften.', 'Your thighs and hips. If you trained them, notice how they feel without judging it.', 'Your lower back and belly. Feel them move as you breathe.',
    'Your chest and upper back. Let your shoulders drop.', 'Your arms, down to your fingertips. Uncurl your hands.', 'Your neck and jaw. Unclench your teeth.', 'Your face and forehead. Let them go smooth.', 'Feel your whole body at once, breathing.', 'Wiggle your fingers and toes, and get up slowly.'] },
  { id: 'prelift', name: 'Before you lift', when: 'Two minutes in the car or changing room', mins: [2, 3], lines: [
    'Stand or sit tall. Two slow breaths.', 'Picture the first lift of the day: the grip, the brace, the first rep.', 'See it move well. Not the heaviest it’s ever been, just clean.', 'Pick one cue to keep in your head today.', 'Whatever today’s numbers are, showing up is the part that counts.', 'One more breath. Go.'] },
  { id: 'sleep', name: 'Wind down for sleep', when: 'In bed, screen face down', mins: [5, 10, 20], lines: [
    'Lie comfortably. Nothing left to do today.', 'Breathe in gently, and out for longer.', 'Let your legs grow heavy.', 'Let your arms grow heavy.', 'If tomorrow turns up in your mind, tell it “later” and come back to your breath.', 'Unclench your jaw.', 'Each out-breath, sink a little further.', 'No need to stay awake for the end.'] },
];
export function phaseAt(b: Breath, t: number): { i: number; into: number; left: number; open: number; cycle: number } {
  const total = b.phases.reduce((a, p) => a + p.secs, 0);
  const cycle = Math.floor(t / total);
  let x = t - cycle * total;
  let i = 0;
  while (i < b.phases.length - 1 && x >= b.phases[i].secs) { x -= b.phases[i].secs; i++; }
  const from = b.phases[(i + b.phases.length - 1) % b.phases.length].to;
  const k = Math.min(1, x / b.phases[i].secs);
  const ease = (1 - Math.cos(Math.PI * k)) / 2;
  return { i, into: x, left: b.phases[i].secs - x, open: from + (b.phases[i].to - from) * ease, cycle };
}
