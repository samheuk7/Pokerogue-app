import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");
const gameDir = path.join(rootDir, "game");
const distDir = path.join(gameDir, "dist");

function run(cmd, args, cwd) {
  const result = spawnSync(cmd, args, {
    cwd,
    stdio: "inherit",
    shell: process.platform === "win32",
  });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

if (!fs.existsSync(path.join(gameDir, "assets", "logo512.png"))) {
  console.error("Error: game/assets submodule is missing. Run 'npm run game:submodules' first.");
  process.exit(1);
}

if (!fs.existsSync(path.join(gameDir, "locales", "en"))) {
  console.error("Error: game/locales submodule is missing. Run 'npm run game:submodules' first.");
  process.exit(1);
}

const useBun = spawnSync("bun", ["--version"], { stdio: "ignore" }).status === 0;
const pm = useBun ? "bun" : "pnpm";

if (!fs.existsSync(path.join(gameDir, "node_modules"))) {
  console.log(`Installing game dependencies with ${pm}...`);
  run(pm, ["install"], gameDir);
}

console.log(`Building PokéRogue standalone app bundle (build:app) with ${pm}...`);
run(pm, ["run", "build:app"], gameDir);

const required = ["index.html", "asset-manifest.json", "locales", "images"];
for (const item of required) {
  const target = path.join(distDir, item);
  if (!fs.existsSync(target)) {
    console.error(`Build verification failed: missing ${target}`);
    process.exit(1);
  }
}

console.log(`Verified standalone web bundle at: ${distDir}`);
