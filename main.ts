// Lullock — Lantern Drift: the hand-in program.
//
// Running this file hands the game in. It copies the finished game
// (game/) and its screenshots (screenshots/) into the output directory
// and writes the dossier (dossier.json) the judge reads, built by the
// house library in vendor/makefun-game.ts.
//
// It runs on Node 22 with the standard library only, needs no install
// and no network, and is deterministic: the same repository always
// produces the same bytes in the output directory.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output.

import {
  copyFileSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { buildDossier } from './vendor/makefun-game.ts';

// The house gate's caps for this bounty: the dossier text cap, the
// screenshot count and size caps, and the game tree caps. buildDossier
// only shapes the text with text_max_bytes; the rest make this program
// refuse exactly where the gate would.
const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

// The three entries this program owns inside the output directory. A
// stale copy of any of them from an earlier run must never survive.
const OUTPUT_ENTRIES = ['game', 'screenshots', 'dossier.json'];

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)));
const OUTPUT_DIR = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');

function copyTree(sourceDir: string, targetDir: string): number {
  // Walk in sorted order so the copy — and everything downstream of it —
  // is the same on every run.
  mkdirSync(targetDir, { recursive: true });
  let copied = 0;
  for (const name of readdirSync(sourceDir).sort()) {
    const source = join(sourceDir, name);
    const target = join(targetDir, name);
    const stats = lstatSync(source);
    if (stats.isDirectory()) {
      copied += copyTree(source, target);
    } else if (stats.isFile()) {
      copyFileSync(source, target);
      copied += 1;
    } else {
      throw new Error(`refusing to hand in ${source}: not a plain file or directory`);
    }
  }
  return copied;
}

function clearPreviousHandIn(): void {
  for (const name of OUTPUT_ENTRIES) {
    rmSync(join(OUTPUT_DIR, name), { recursive: true, force: true });
  }
}

function requireGame(): { gameDir: string; shotsDir: string } {
  const gameDir = join(REPO_ROOT, 'game');
  const shotsDir = join(REPO_ROOT, 'screenshots');
  for (const [path, label] of [
    [gameDir, 'game/'],
    [shotsDir, 'screenshots/'],
  ] as const) {
    if (!existsSync(path) || !lstatSync(path).isDirectory()) {
      throw new Error(`cannot hand in Lullock: ${label} is missing at ${path}`);
    }
  }
  if (!existsSync(join(gameDir, 'index.html'))) {
    throw new Error('cannot hand in Lullock: game/index.html is missing');
  }
  return { gameDir, shotsDir };
}

function main(): void {
  const { gameDir, shotsDir } = requireGame();

  mkdirSync(OUTPUT_DIR, { recursive: true });
  clearPreviousHandIn();

  const gameFiles = copyTree(gameDir, join(OUTPUT_DIR, 'game'));
  const shotFiles = copyTree(shotsDir, join(OUTPUT_DIR, 'screenshots'));

  const dossier = buildDossier(OUTPUT_DIR, DOSSIER_CAPS);
  const dossierPath = join(OUTPUT_DIR, 'dossier.json');
  writeFileSync(dossierPath, dossier);

  // Read back what was written and confirm it is a dossier of the
  // schema the gate expects, so a broken hand-in fails here — loudly —
  // instead of passing a bad dossier on to the grader.
  const written = JSON.parse(readFileSync(dossierPath, 'utf8')) as { schema?: unknown };
  if (written.schema !== 'makefun/dossier/v1') {
    throw new Error(`dossier.json written but its schema is not makefun/dossier/v1`);
  }

  console.log(`Lullock handed in to ${OUTPUT_DIR}: ${gameFiles} game files, ${shotFiles} screenshots`);
  console.log(`dossier.json: ${dossier.length} bytes`);
}

try {
  main();
} catch (error) {
  console.error(`main.ts: ${(error as Error).message}`);
  process.exitCode = 1;
}
