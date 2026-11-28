// Lullock — Lantern Drift: the night begins here.
// Boots the river, wires the wheel, the sound and the screens, and runs
// the slow loop: turn, dock, dim, quiet — then breathe, then goodnight.
// There is no score, no timer, no fail state and nothing to win; the whole
// session is one unhurried wind-down for an adult switching off.

import { CONFIG } from './config.js';
import { createRiver, updateRiver, resetRiver } from './river.js';
import { attachWheelInput } from './rotate.js';
import { createRiverSound } from './sound.js';
import { createBreath, updateBreath, breathWords, beginBreath } from './breath.js';
import { drawScene } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');
const titleScreen = document.getElementById('title-screen');
const beginButton = document.getElementById('begin-button');
const hintLine = document.getElementById('hint');
const progressDots = document.getElementById('progress');
const breatheWordsLine = document.getElementById('breathe-words');
const goodnightScreen = document.getElementById('goodnight-screen');
const againButton = document.getElementById('again-button');
const soundButton = document.getElementById('sound-button');

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '1') || 1;

const river = createRiver(seed);
const breath = createBreath();
const sound = createRiverSound();
const pumpKeys = attachWheelInput(canvas, river, () => sound.start());

function resize() {
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.floor(window.innerWidth * ratio);
  canvas.height = Math.floor(window.innerHeight * ratio);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
}
window.addEventListener('resize', resize);
resize();

function say(text) {
  statusLine.textContent = text;
}

function renderProgress() {
  progressDots.innerHTML = '';
  for (let i = 0; i < CONFIG.lanternCount; i++) {
    const dot = document.createElement('span');
    dot.className = 'dot' + (i < river.dockedCount ? ' moored' : '');
    dot.title = i < river.dockedCount ? 'a lantern moored' : 'a lantern still drifting';
    progressDots.appendChild(dot);
  }
}

function showPhase() {
  const playing = river.phase === 'play';
  hintLine.hidden = !playing;
  progressDots.hidden = !playing;
  const breathing = river.phase === 'breathe';
  breatheWordsLine.hidden = !breathing;
  goodnightScreen.hidden = river.phase !== 'goodnight';
  titleScreen.hidden = river.phase !== 'title';
}

function beginNight() {
  sound.start();
  river.phase = 'play';
  river.phaseTime = 0;
  say('The night begins. Turn the wheel, slowly. Six lanterns to moor.');
  showPhase();
  renderProgress();
}

beginButton.addEventListener('click', beginNight);

againButton.addEventListener('click', () => {
  resetRiver(river);
  Object.assign(breath, createBreath());
  river.phase = 'play';
  river.phaseTime = 0;
  say('Another quiet night. Turn the wheel, slowly.');
  showPhase();
  renderProgress();
});

soundButton.addEventListener('click', () => {
  sound.setMuted(!sound.muted);
  soundButton.textContent = sound.muted ? 'sound: off' : 'sound: on';
  soundButton.setAttribute('aria-pressed', String(!sound.muted));
});

// A screenshot pose (?shot=...) skips the title screen and the waiting.
const shot = applyShot(river, breath);
if (shot) {
  if (shot === 'breathe') beginBreath(breath);
  showPhase();
  renderProgress();
  say(
    shot === 'breathe'
      ? 'Breathe in… breathe out…'
      : shot === 'dim'
        ? 'Four lanterns moored. The night is dimming.'
        : 'Turn the wheel, slowly. Six lanterns to moor.',
  );
} else {
  showPhase();
  renderProgress();
}

let lastTime = performance.now();
let lastDockAnnounced = 0;

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  pumpKeys();
  const previousPhase = river.phase;
  updateRiver(river, dt, (lantern, dockedCount) => {
    sound.chime();
    say(
      dockedCount === CONFIG.lanternCount
        ? 'The last lantern is moored. The night deepens.'
        : `${dockedCount} of ${CONFIG.lanternCount} lanterns moored. The night grows quieter.`,
    );
    renderProgress();
  });
  sound.setDim(river.dim);

  if (river.phase === 'breathe') {
    if (previousPhase !== 'breathe') beginBreath(breath);
    updateBreath(breath, dt);
    if (breath.justBeganIn) sound.breathSwell(CONFIG.breathInSeconds);
    breatheWordsLine.textContent = breathWords(breath);
    if (breath.done) {
      river.phase = 'goodnight';
      river.phaseTime = 0;
      say('Goodnight. Your lanterns are moored; the river will keep them.');
      showPhase();
    }
  }

  if (river.justDocked) lastDockAnnounced = river.dockedCount;
  void lastDockAnnounced;

  drawScene(ctx, river, breath, window.innerWidth, window.innerHeight);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
