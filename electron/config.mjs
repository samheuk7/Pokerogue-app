import fs from "node:fs";
import path from "node:path";

const DEFAULT_CONFIG = {
  mode: "offline", // "offline" | "online" | "custom"
  customUrl: "https://pokerogue.net",
  windowBounds: {
    width: 1280,
    height: 760,
  },
};

export function loadAppConfig(userDataDir) {
  const configPath = path.join(userDataDir, "pokerogue-app-config.json");
  try {
    if (fs.existsSync(configPath)) {
      const raw = JSON.parse(fs.readFileSync(configPath, "utf-8"));
      return {
        ...DEFAULT_CONFIG,
        ...raw,
        windowBounds: {
          ...DEFAULT_CONFIG.windowBounds,
          ...(raw.windowBounds || {}),
        },
      };
    }
  } catch (err) {
    console.warn("Failed to read app config, using defaults:", err);
  }
  return { ...DEFAULT_CONFIG };
}

export function saveAppConfig(userDataDir, config) {
  const configPath = path.join(userDataDir, "pokerogue-app-config.json");
  try {
    fs.mkdirSync(userDataDir, { recursive: true });
    fs.writeFileSync(configPath, JSON.stringify(config, null, 2), "utf-8");
  } catch (err) {
    console.warn("Failed to save app config:", err);
  }
}
