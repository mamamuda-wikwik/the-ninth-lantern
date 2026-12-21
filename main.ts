// main.ts — hands the game in: copies game/ and screenshots/ from this
// repository to the output directory and writes dossier.json there with
// buildDossier from the kit's vendor/makefun-game.ts (unchanged).
// Output: MAKEFUN_OUTPUT_DIR when set, else /output, else a fresh
// folder under os.tmpdir() — never ".", because the grader's final
// phase can run with cwd "/" and the env var unset.

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const repoRoot = dirname(fileURLToPath(import.meta.url));

function pickOutputDir(): string {
  const fromEnv = process.env.MAKEFUN_OUTPUT_DIR;
  if (fromEnv) return fromEnv;
  try {
    mkdirSync("/output", { recursive: true });
    return "/output";
  } catch {
    return join(tmpdir(), "the-ninth-lantern-output");
  }
}

function copyTree(name: string, outDir: string): void {
  const from = join(repoRoot, name);
  if (!existsSync(from)) throw new Error(`missing ${name}/ beside main.ts`);
  cpSync(from, join(outDir, name), { recursive: true });
}

function main(): void {
  const outDir = pickOutputDir();
  mkdirSync(outDir, { recursive: true });
  copyTree("game", outDir);
  copyTree("screenshots", outDir);
  const dossier = buildDossier(repoRoot, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 48 * 1024 * 1024,
    game_path_max_bytes: 1000,
  });
  writeFileSync(join(outDir, "dossier.json"), dossier);
  console.log(`the-ninth-lantern: game/, screenshots/ and dossier.json (${dossier.length} bytes) -> ${outDir}`);
}

main();
