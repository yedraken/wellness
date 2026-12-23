import { renderPart, type PartKey } from './music';
import { renderLoop, type LoopId, type Stereo } from './sounds';
export type Key = LoopId | PartKey;
export const make = (k: Key): Stereo => (k.includes('/') ? renderPart(k as PartKey) : renderLoop(k as LoopId));
