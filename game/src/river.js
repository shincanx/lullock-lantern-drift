// Lullock — Lantern Drift: the river itself — the session's state.
// One wheel, six lanterns riding its rim, six mooring posts fixed to the
// night. A lantern leaves the wheel only when it drifts close to its own
// post while the wheel is barely moving, then glides out and docks, its
// flame settling to an ember. Every docking dims the scene one step and
// quiets the river one step. When the last lantern is moored, the session
// hands over to the breathing cue.

import { CONFIG } from './config.js';
import { mulberry32, range } from './random.js';

const TAU = Math.PI * 2;

function angleDistance(a, b) {
  let d = (a - b) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
}

export function createRiver(seed) {
  const random = mulberry32(seed);
  // Mooring posts stand at fixed angles around the wheel, evenly spaced
  // but rotated by a seeded offset so no two nights look quite alike.
  const postOffset = range(random, 0, TAU / CONFIG.lanternCount);
  const lanterns = [];
  for (let i = 0; i < CONFIG.lanternCount; i++) {
    // Each lantern starts on the wheel some way from its own post, so the
    // first turns of the wheel are a slow search, never a snap.
    const postAngle = postOffset + (i * TAU) / CONFIG.lanternCount;
    const startGap = range(random, 0.9, 1.6) * (random() < 0.5 ? 1 : -1);
    lanterns.push({
      index: i,
      // Angle on the wheel where the lantern hangs.
      wheelAngle: postAngle + startGap,
      // The fixed world angle of its mooring post.
      postAngle,
      docked: false,
      docking: false,
      dockProgress: 0,
      // A little individual character: size and sway, seeded.
      size: range(random, 0.92, 1.08),
      swayPhase: range(random, 0, TAU),
      swaySpeed: range(random, 0.25, 0.5),
      // Warmth of this lantern's flame, for its own glow.
      warmth: range(random, 0.85, 1.0),
    });
  }

  return {
    seed,
    wheelAngle: 0,
    wheelSpeed: 0,
    lanterns,
    dockedCount: 0,
    // 0 is the bright opening; 1 is nearly night.
    dim: 0,
    phase: 'title', // title | play | settle | breathe | goodnight
    phaseTime: 0,
    time: 0,
    // The lantern nearest its post, for the soft hint glow.
    hintLantern: null,
    // Set by the caller when a docking finishes, so the sound can answer.
    justDocked: null,
  };
}

// The world angle of a lantern: where it actually hangs tonight.
export function lanternWorldAngle(river, lantern) {
  return river.wheelAngle + lantern.wheelAngle;
}

export function updateRiver(river, dt, onDocked) {
  river.time += dt;
  river.phaseTime += dt;
  river.justDocked = null;

  if (river.phase === 'play') {
    // The wheel eases toward stillness whenever nobody is turning it.
    river.wheelSpeed *= Math.pow(CONFIG.turnFriction, dt * 60);
    if (Math.abs(river.wheelSpeed) < 0.0005) river.wheelSpeed = 0;
    river.wheelAngle = (river.wheelAngle + river.wheelSpeed * dt) % TAU;

    let nearest = null;
    let nearestGap = Infinity;
    for (const lantern of river.lanterns) {
      if (lantern.docked) continue;
      if (lantern.docking) {
        lantern.dockProgress += dt / CONFIG.dockGlideSeconds;
        if (lantern.dockProgress >= 1) {
          lantern.docking = false;
          lantern.docked = true;
          river.dockedCount += 1;
          river.dim = river.dockedCount * CONFIG.dimPerLantern;
          river.justDocked = lantern;
          if (onDocked) onDocked(lantern, river.dockedCount);
          if (river.dockedCount === CONFIG.lanternCount) {
            river.phase = 'settle';
            river.phaseTime = 0;
          }
        }
        continue;
      }
      const gap = Math.abs(
        angleDistance(lanternWorldAngle(river, lantern), lantern.postAngle),
      );
      if (gap < nearestGap) {
        nearestGap = gap;
        nearest = lantern;
      }
      // Settle only when close AND slow: the game rewards going gently.
      if (
        gap < CONFIG.dockAngleWindow &&
        Math.abs(river.wheelSpeed) < CONFIG.dockMaxSpeed
      ) {
        lantern.docking = true;
        lantern.dockProgress = 0;
      }
    }
    river.hintLantern =
      nearest && nearestGap < CONFIG.dockHintWindow ? nearest : null;
  }

  if (river.phase === 'settle') {
    // Two slow seconds while the last ember fades and the night deepens.
    river.dim = Math.min(
      1,
      river.dockedCount * CONFIG.dimPerLantern +
        (river.phaseTime / 2) * CONFIG.breatheExtraDim,
    );
    if (river.phaseTime >= 2) {
      river.phase = 'breathe';
      river.phaseTime = 0;
    }
  }

  if (river.phase === 'breathe') {
    river.dim = Math.min(
      1,
      river.dockedCount * CONFIG.dimPerLantern + CONFIG.breatheExtraDim,
    );
  }
}

// Start a fresh night: same seed, lanterns back on the wheel.
export function resetRiver(river) {
  const fresh = createRiver(river.seed);
  fresh.phase = 'play';
  Object.assign(river, fresh);
}
