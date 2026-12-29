import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");
const sourceLogo = path.join(rootDir, "game", "assets", "logo512.png");
const outDir = path.join(rootDir, "build-assets");

fs.mkdirSync(outDir, { recursive: true });

if (!fs.existsSync(sourceLogo)) {
  console.warn("Source logo not found at game/assets/logo512.png; skipping icon generation.");
  process.exit(0);
}

const pngOut = path.join(outDir, "icon.png");
if (process.platform === "darwin") {
  const res = spawnSync("sips", ["-s", "format", "png", "-z", "1024", "1024", sourceLogo, "--out", pngOut], {
    stdio: "ignore",
  });
  if (res.status !== 0) {
    fs.copyFileSync(sourceLogo, pngOut);
  }
} else {
  fs.copyFileSync(sourceLogo, pngOut);
}

console.log(`Prepared app icon: ${pngOut}`);
