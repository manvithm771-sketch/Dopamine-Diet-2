/**
 * How rotten today's brain is. One place maps a reel count to a sprite, so the
 * overlay, widget preview, and dashboard stay consistent.
 */
export const BRAIN_ROT_THRESHOLDS = [0, 10, 25, 50, 100, 175, 250] as const;

export const BRAIN_ROT_LABELS = [
  'Fresh',
  'Bruised',
  'Foggy',
  'Fried',
  'Mushy',
  'Rotting',
  'Brain rot',
] as const;

export const BRAIN_ROT_STAGES = 7;

export function getBrainRotStage(count: number): number {
  let matched = 0;
  for (let i = BRAIN_ROT_THRESHOLDS.length - 1; i >= 0; i--) {
    if (count >= BRAIN_ROT_THRESHOLDS[i]) {
      matched = i;
      break;
    }
  }
  return matched;
}

export function getBrainRotSprite(stage: number): string {
  const clamped = Math.max(0, Math.min(BRAIN_ROT_STAGES - 1, stage));
  return `/assets/brain-${clamped}.png`;
}

export function getBrainRotLabel(stage: number): string {
  const clamped = Math.max(0, Math.min(BRAIN_ROT_STAGES - 1, stage));
  return BRAIN_ROT_LABELS[clamped];
}

/** Reels left until the next stage, or null at the last stage. */
export function getReelsUntilNextStage(count: number): number | null {
  const next = getBrainRotStage(count) + 1;
  return next < BRAIN_ROT_STAGES ? BRAIN_ROT_THRESHOLDS[next] - count : null;
}

/** From stage 4 the brain turns slimy green. */
export function isBrainSlimy(stage: number): boolean {
  return stage >= 4;
}
