// Lantern Tide — hand-in program for the make.fun fishing-game bounty.
//
// Copies the playable game (game/) and its screenshots (screenshots/) into the
// output directory the grader names, then writes dossier.json there with the
// kit's vendored buildDossier, under the bounty's caps. The output directory
// is $MAKEFUN_OUTPUT_DIR outside the grader and /output inside it. The copy
// is byte-for-byte and sorted, so two runs write identical bytes.

import { cpSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';

const here = import.meta.dirname;
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function copyTree(from: string, to: string): number {
  mkdirSync(to, { recursive: true });
  let files = 0;
  for (const name of readdirSync(from).sort()) {
    const src = join(from, name);
    const dst = join(to, name);
    if (statSync(src).isDirectory()) {
      files += copyTree(src, dst);
    } else {
      cpSync(src, dst);
      files += 1;
    }
  }
  return files;
}

mkdirSync(outDir, { recursive: true });
// A re-run into the same directory must not leave stale files behind: the
// dossier has to describe exactly what this run handed in.
for (const stale of ['game', 'screenshots', 'dossier.json']) {
  rmSync(join(outDir, stale), { recursive: true, force: true });
}
const gameFiles = copyTree(join(here, 'game'), join(outDir, 'game'));
const shotFiles = copyTree(join(here, 'screenshots'), join(outDir, 'screenshots'));
if (shotFiles < 3 || shotFiles > 4) {
  throw new Error(`expected 3 or 4 screenshots, found ${shotFiles}`);
}

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);

console.log(
  `Lantern Tide handed in: ${gameFiles} game files, ${shotFiles} screenshots, ` +
    `dossier.json ${dossier.byteLength} bytes -> ${outDir}`,
);
