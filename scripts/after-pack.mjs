import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");
const srcDist = path.join(rootDir, "game", "dist");

function copyDirExcludingMaps(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    if (entry.name.endsWith(".map")) continue;
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirExcludingMaps(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

export default async function afterPack(context) {
  const { electronPlatformName, appOutDir, packager, arch } = context;

  // For macOS universal builds, skip the intermediate x64/arm64 temp bundles
  // so @electron/universal doesn't hash 15,000+ static assets twice.
  // Arch.universal === 4 in builder-util.
  if (electronPlatformName === "darwin" && arch !== 4 && appOutDir.includes("-temp")) {
    return;
  }

  let resourcesDir;
  if (electronPlatformName === "darwin") {
    const appName = `${packager.appInfo.productFilename}.app`;
    resourcesDir = path.join(appOutDir, appName, "Contents", "Resources");
  } else {
    resourcesDir = path.join(appOutDir, "resources");
  }

  const targetDist = path.join(resourcesDir, "web-dist");
  console.log(`[afterPack] Copying web-dist -> ${targetDist}`);
  fs.rmSync(targetDist, { recursive: true, force: true });
  copyDirExcludingMaps(srcDist, targetDist);
}
