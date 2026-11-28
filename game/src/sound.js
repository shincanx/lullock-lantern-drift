// Lullock — Lantern Drift: the sound of the river, made, not played back.
// Everything is synthesized in the browser with the Web Audio API — a soft
// brown-noise murmur through a low filter, a low drone underneath — so the
// app needs no sound files and no network. The volume follows the dimming:
// every docked lantern quiets the river one step, and by the breathing cue
// only a whisper is left. Sound starts only on the player's first gesture.

import { CONFIG } from './config.js';

export function createRiverSound() {
  const sound = {
    context: null,
    master: null,
    muted: false,
    started: false,
  };

  function buildNoiseBuffer(context) {
    const length = context.sampleRate * 4;
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i++) {
      // Brown noise: a slow wander, never a hiss.
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.5;
    }
    return buffer;
  }

  sound.start = function start() {
    if (sound.started) return;
    sound.started = true;
    const context = new (window.AudioContext || window.webkitAudioContext)();
    sound.context = context;

    sound.master = context.createGain();
    sound.master.gain.value = sound.muted ? 0 : CONFIG.soundStartGain;
    sound.master.connect(context.destination);

    // The river: looped brown noise through a low, slow filter.
    const noise = context.createBufferSource();
    noise.buffer = buildNoiseBuffer(context);
    noise.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    filter.Q.value = 0.4;
    const noiseGain = context.createGain();
    noiseGain.gain.value = 0.5;
    noise.connect(filter).connect(noiseGain).connect(sound.master);
    noise.start();

    // The drone: two low sines a fifth apart, barely there.
    const droneGain = context.createGain();
    droneGain.gain.value = 0.05;
    droneGain.connect(sound.master);
    for (const frequency of [110, 164.81]) {
      const osc = context.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = frequency;
      osc.connect(droneGain);
      osc.start();
    }
    sound.droneGain = droneGain;
  };

  // The river quiets as the scene dims: gain follows the dim level.
  sound.setDim = function setDim(dim) {
    if (!sound.master || !sound.context) return;
    const target =
      CONFIG.soundStartGain *
      (1 - (1 - CONFIG.soundMinGain / CONFIG.soundStartGain) * dim);
    sound.master.gain.setTargetAtTime(
      sound.muted ? 0 : target,
      sound.context.currentTime,
      0.8,
    );
  };

  // One soft chime when a lantern docks: a low sine that fades slowly.
  sound.chime = function chime() {
    if (!sound.context || !sound.master) return;
    const context = sound.context;
    const osc = context.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(523.25, context.currentTime);
    osc.frequency.exponentialRampToValueAtTime(
      392.0,
      context.currentTime + 1.4,
    );
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0001, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.12, context.currentTime + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 1.6);
    osc.connect(gain).connect(sound.master);
    osc.start();
    osc.stop(context.currentTime + 1.7);
  };

  // A slow swell of air for each breath in: nothing sudden, just a rise.
  sound.breathSwell = function breathSwell(inSeconds) {
    if (!sound.context || !sound.master) return;
    const context = sound.context;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0001, context.currentTime);
    gain.gain.linearRampToValueAtTime(
      0.06,
      context.currentTime + inSeconds * 0.8,
    );
    gain.gain.linearRampToValueAtTime(0.0001, context.currentTime + inSeconds);
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 500;
    const noise = context.createBufferSource();
    noise.buffer = buildNoiseBuffer(context);
    noise.loop = true;
    noise.connect(filter).connect(gain).connect(sound.master);
    noise.start();
    noise.stop(context.currentTime + inSeconds + 0.1);
  };

  sound.setMuted = function setMuted(muted) {
    sound.muted = muted;
    if (sound.master && sound.context) {
      sound.master.gain.setTargetAtTime(
        muted ? 0 : CONFIG.soundStartGain,
        sound.context.currentTime,
        0.3,
      );
    }
  };

  return sound;
}
