// Lullock — Lantern Drift: the closing breathing cue.
// Three slow breaths, in for four seconds and out for six, paced by one
// glowing circle that grows as you breathe in and shrinks as you breathe
// out. No counting, no timer on screen — just the words "breathe in" and
// "breathe out" and the glow. When the third breath ends, the night says
// goodnight.

import { CONFIG } from './config.js';

export function createBreath() {
  return {
    breathIndex: 0, // which of the three breaths, 0-based
    phase: 'in', // 'in' | 'out'
    phaseTime: 0,
    done: false,
    // Set by the caller when a breath phase begins, so the sound can swell.
    justBeganIn: false,
  };
}

export function updateBreath(breath, dt) {
  breath.justBeganIn = false;
  if (breath.done) return;
  breath.phaseTime += dt;
  const phaseLength =
    breath.phase === 'in' ? CONFIG.breathInSeconds : CONFIG.breathOutSeconds;
  if (breath.phaseTime >= phaseLength) {
    breath.phaseTime = 0;
    if (breath.phase === 'in') {
      breath.phase = 'out';
    } else {
      breath.breathIndex += 1;
      if (breath.breathIndex >= CONFIG.breathCount) {
        breath.done = true;
      } else {
        breath.phase = 'in';
        breath.justBeganIn = true;
      }
    }
  }
}

// 0 at the start of an inhale, 1 at its fullest, back toward 0 on exhale.
// Eased, so the circle never jumps.
export function breathFullness(breath) {
  if (breath.done) return 0;
  const phaseLength =
    breath.phase === 'in' ? CONFIG.breathInSeconds : CONFIG.breathOutSeconds;
  const t = Math.min(1, breath.phaseTime / phaseLength);
  const eased = t * t * (3 - 2 * t);
  return breath.phase === 'in' ? eased : 1 - eased;
}

export function breathWords(breath) {
  if (breath.done) return 'goodnight.';
  return breath.phase === 'in' ? 'breathe in…' : 'breathe out…';
}

// Start the very first inhale's swell when the cue opens.
export function beginBreath(breath) {
  breath.justBeganIn = true;
}
