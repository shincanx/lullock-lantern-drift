// Lullock — Lantern Drift: the numbers that set the pace of the night.
// Everything here is slow on purpose: the wheel never hurries, the light
// never jumps, the breath never rushes. Change a number here and the whole
// session's temperament changes with it.

export const CONFIG = {
  // The puzzle: how many paper lanterns wait on the river.
  lanternCount: 6,

  // The wheel: the slowest the game ever lets a turn feel.
  // Max turn speed in radians per second — about one full turn in 21 seconds.
  maxTurnSpeed: 0.3,
  // How quickly the wheel answers a drag and how quickly it settles.
  turnEase: 0.12,
  turnFriction: 0.94,

  // Docking: a lantern settles onto its mooring only when it is close
  // AND the wheel is barely moving — the game rewards going slow.
  dockAngleWindow: 0.1, // radians of closeness to the mooring
  dockMaxSpeed: 0.1, // radians per second; faster than this, no docking
  dockHintWindow: 0.38, // radians: inside this, the mooring glows softly
  dockGlideSeconds: 1.1, // the slow glide from the wheel to the mooring

  // Dimming: the scene darkens one step per docked lantern, then deeper
  // still while breathing. 0 is the bright opening, 1 is nearly night.
  dimPerLantern: 1 / 6,
  breatheExtraDim: 0.26,

  // The closing breathing cue: three slow breaths, in for 4, out for 6.
  breathInSeconds: 4,
  breathOutSeconds: 6,
  breathCount: 3,

  // Sound: the river murmur starts hushed and gets quieter as lanterns dock.
  soundStartGain: 0.5,
  soundMinGain: 0.08,

  // The look: a calm low-contrast night palette that stays readable
  // as it darkens.
  palette: {
    skyTop: '#141a33',
    skyBottom: '#0a0e22',
    riverTop: '#16233d',
    riverBottom: '#0b1126',
    wheelWood: '#6b4a2f',
    wheelWoodDark: '#4a3220',
    wheelRim: '#8a6844',
    lanternPaper: '#f7d9a0',
    lanternGlow: '#f5c98a',
    emberGlow: '#c97e4a',
    mooringWood: '#5d4128',
    textSoft: '#e8e0d0',
    textFaint: '#9a94a8',
    ripple: '#2c3f63',
  },
};
