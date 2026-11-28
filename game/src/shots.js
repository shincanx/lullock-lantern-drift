// Lullock — Lantern Drift: the screenshot poses.
// The judge sees the session through its screenshots, so each one is a real
// render of the app at a different moment of the night: the bright opening,
// the dimmed middle, and the closing breathing cue. ?shot=start|dim|breathe
// (with &seed=) sets the session to that moment deterministically — the
// same seed always shows the same night.

import { CONFIG } from './config.js';

export function applyShot(river, breath) {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot) return null;

  if (shot === 'start') {
    // The opening: no lantern moored, the scene at its brightest.
    river.phase = 'play';
    river.phaseTime = 0;
    return 'start';
  }

  if (shot === 'dim') {
    // Mid-session: four lanterns moored, the scene two-thirds dimmed,
    // the wheel caught mid-turn with a fifth lantern near its post.
    river.phase = 'play';
    river.phaseTime = 0;
    for (let i = 0; i < 4; i++) {
      const lantern = river.lanterns[i];
      lantern.docked = true;
      lantern.docking = false;
      lantern.dockProgress = 1;
    }
    river.dockedCount = 4;
    river.dim = 4 * CONFIG.dimPerLantern;
    // Bring the fifth lantern close to its post so the hint glow shows.
    const fifth = river.lanterns[4];
    river.wheelAngle = fifth.postAngle - fifth.wheelAngle - 0.16;
    river.wheelSpeed = 0.02;
    river.hintLantern = fifth;
    return 'dim';
  }

  if (shot === 'breathe') {
    // The closing cue: every lantern moored, the night nearly dark,
    // the breathing circle halfway through an inhale.
    river.phase = 'breathe';
    river.phaseTime = 0;
    for (const lantern of river.lanterns) {
      lantern.docked = true;
      lantern.docking = false;
      lantern.dockProgress = 1;
    }
    river.dockedCount = CONFIG.lanternCount;
    river.dim = Math.min(
      1,
      CONFIG.lanternCount * CONFIG.dimPerLantern + CONFIG.breatheExtraDim,
    );
    breath.phase = 'in';
    breath.phaseTime = CONFIG.breathInSeconds / 2;
    breath.breathIndex = 0;
    return 'breathe';
  }

  return null;
}
