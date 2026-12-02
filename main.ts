// Entrypoint for Bloomfield (make.fun best-gardening-game-20261201-2200).
// Copies static game files and screenshots into MAKEFUN_OUTPUT_DIR (or /output)
// and emits a deterministic dossier.json via the vendored makefun-game library.

import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const REPO_ROOT = fileURLToPath(new URL('.', import.meta.url));
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const GATE_CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyDirectoryClean(sourceDir: string, targetDir: string): void {
  if (!existsSync(sourceDir)) {
    throw new Error(`Required directory missing: ${sourceDir}`);
  }
  rmSync(targetDir, { recursive: true, force: true });
  mkdirSync(targetDir, { recursive: true });
  cpSync(sourceDir, targetDir, { recursive: true });
}

function packageEntry(): void {
  mkdirSync(OUTPUT_DIR, { recursive: true });

  const sourceGameDir = join(REPO_ROOT, 'game');
  const sourceShotsDir = join(REPO_ROOT, 'screenshots');

  copyDirectoryClean(sourceGameDir, join(OUTPUT_DIR, 'game'));
  copyDirectoryClean(sourceShotsDir, join(OUTPUT_DIR, 'screenshots'));

  const dossierBytes = buildDossier(OUTPUT_DIR, GATE_CAPS);
  writeFileSync(join(OUTPUT_DIR, 'dossier.json'), dossierBytes);
}

try {
  packageEntry();
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`Bloomfield dossier error (${err.limit ?? 'validation'}): ${err.message}`);
  } else {
    console.error(`Bloomfield packaging failed: ${(err as Error).message}`);
  }
  process.exitCode = 1;
}
