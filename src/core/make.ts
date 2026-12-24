import { renderLoop, type LoopId, type Stereo } from './sounds';
export type Key = LoopId;
export const make = (k: Key): Stereo => renderLoop(k);
