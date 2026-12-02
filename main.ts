// Emberfall Arena v4 — the hand-in program.
//
// Copies the finished game and its screenshots into the grader's output
// directory and writes the dossier the kit's library builds from them.
// v4's game is thirteen source files: the simulation, the renderer, the
// shot scenes, and the four new systems (elites, bosses, weapons, events).
// Node 22 standard library only; it never deletes anything, so the
// grader's mounted output directory is left exactly as it was found
// apart from the files this program writes.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)));
const outputDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

const dossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
};

function copyTreeIntoOutput(name) {
  const source = join(repoRoot, name);
  if (!existsSync(source)) {
    throw new Error(`missing ${name}/ beside main.ts`);
  }
  cpSync(source, join(outputDir, name), { recursive: true });
}

function countOutputFiles(dir) {
  let total = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    total += entry.isDirectory() ? countOutputFiles(path) : 1;
  }
  return total;
}

mkdirSync(outputDir, { recursive: true });
copyTreeIntoOutput('game');
copyTreeIntoOutput('screenshots');

const dossier = buildDossier(outputDir, dossierCaps);
const dossierPath = join(outputDir, 'dossier.json');
writeFileSync(dossierPath, dossier);

// The gate refuses a dossier over 1.5 MB; fail loudly here instead of
// handing in an entry that can only be scored invalid.
const dossierBytes = statSync(dossierPath).size;
if (dossierBytes > 1_500_000) {
  throw new Error(`dossier is ${dossierBytes} bytes, over the 1500000 byte cap`);
}

// One plain line on stdout saying what the run handed in. It reports
// only counts and sizes, so it is the same on every run, like the files.
const screenshotCount = readdirSync(join(outputDir, 'screenshots')).length;
console.log(
  `emberfall v4: ${countOutputFiles(outputDir)} files in ${outputDir}, ${screenshotCount} screenshots, dossier ${dossierBytes} bytes`,
);
