import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { app, BrowserWindow, dialog, Menu, protocol, shell } from "electron";
import { loadAppConfig, saveAppConfig } from "./config.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SCHEME = "pokerogue";
const OFFLINE_ORIGIN = `${SCHEME}://app`;
const ONLINE_URL = "https://pokerogue.net";

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".ttf": "font/ttf",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ogg": "audio/ogg",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".m4a": "audio/mp4",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".txt": "text/plain; charset=utf-8",
};

protocol.registerSchemesAsPrivileged([
  {
    scheme: SCHEME,
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
      stream: true,
    },
  },
]);

let mainWindow = null;
let appConfig = null;

function resolveWebDistDir() {
  if (app.isPackaged) {
    const externalDist = path.join(process.resourcesPath, "web-dist");
    if (fs.existsSync(path.join(externalDist, "index.html"))) {
      return externalDist;
    }
  }
  return path.resolve(__dirname, "..", "game", "dist");
}

function getTargetUrl(config) {
  if (config.mode === "online") {
    return ONLINE_URL;
  }
  if (config.mode === "custom" && config.customUrl) {
    return config.customUrl;
  }
  return `${OFFLINE_ORIGIN}/index.html`;
}

function registerStaticProtocol() {
  const webDistDir = resolveWebDistDir();

  protocol.handle(SCHEME, async (request) => {
    try {
      const reqUrl = new URL(request.url);
      let relPath = decodeURIComponent(reqUrl.pathname || "/");
      if (relPath === "/" || relPath === "") {
        relPath = "/index.html";
      }

      const fullPath = path.resolve(webDistDir, `.${relPath}`);
      if (!fullPath.startsWith(webDistDir)) {
        return new Response("Forbidden", { status: 403 });
      }

      let targetFile = fullPath;
      if (!fs.existsSync(targetFile) || fs.statSync(targetFile).isDirectory()) {
        const fallbackIndex = path.join(targetFile, "index.html");
        if (fs.existsSync(fallbackIndex)) {
          targetFile = fallbackIndex;
        } else {
          return new Response("Not Found", { status: 404 });
        }
      }

      const ext = path.extname(targetFile).toLowerCase();
      const contentType = MIME_TYPES[ext] || "application/octet-stream";
      const data = await fs.promises.readFile(targetFile);

      return new Response(data, {
        status: 200,
        headers: {
          "content-type": contentType,
          "cache-control": ext === ".json" || ext === ".html" ? "no-store" : "public, max-age=3600",
        },
      });
    } catch (err) {
      console.error("Protocol handler error:", err);
      return new Response("Internal Server Error", { status: 500 });
    }
  });
}

function buildAppMenu() {
  const isMac = process.platform === "darwin";

  const switchMode = async (mode) => {
    appConfig.mode = mode;
    saveAppConfig(app.getPath("userData"), appConfig);
    buildAppMenu();
    if (mainWindow && !mainWindow.isDestroyed()) {
      await mainWindow.loadURL(getTargetUrl(appConfig));
    }
  };

  const template = [
    ...(isMac
      ? [
          {
            label: app.name,
            submenu: [
              { role: "about" },
              { type: "separator" },
              { role: "services" },
              { type: "separator" },
              { role: "hide" },
              { role: "hideOthers" },
              { role: "unhide" },
              { type: "separator" },
              { role: "quit" },
            ],
          },
        ]
      : []),
    {
      label: "게임",
      submenu: [
        {
          label: "오프라인 모드 (내장 포케로그)",
          type: "radio",
          checked: appConfig.mode === "offline",
          click: () => switchMode("offline"),
        },
        {
          label: "온라인 모드 (pokerogue.net)",
          type: "radio",
          checked: appConfig.mode === "online",
          click: () => switchMode("online"),
        },
        { type: "separator" },
        {
          label: "앱 데이터 폴더 열기",
          click: () => shell.openPath(app.getPath("userData")),
        },
        {
          label: "새로고침",
          accelerator: "CmdOrCtrl+R",
          click: () => mainWindow?.webContents.reload(),
        },
        ...(isMac ? [] : [{ type: "separator" }, { role: "quit", label: "종료" }]),
      ],
    },
    {
      label: "보기",
      submenu: [
        { role: "togglefullscreen", label: "전체 화면" },
        { role: "resetZoom", label: "원래 크기" },
        { role: "zoomIn", label: "확대" },
        { role: "zoomOut", label: "축소" },
        { type: "separator" },
        { role: "toggleDevTools", label: "개발자 도구" },
      ],
    },
    {
      label: "창",
      submenu: [
        { role: "minimize", label: "최소화" },
        { role: "close", label: "닫기" },
      ],
    },
  ];

  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function createWindow() {
  const webDistDir = resolveWebDistDir();
  if (appConfig.mode === "offline" && !fs.existsSync(path.join(webDistDir, "index.html"))) {
    dialog.showErrorBox(
      "빌드 파일 없음",
      `오프라인 게임 번들을 찾을 수 없습니다:\n${webDistDir}\n\n먼저 'npm run game:build'를 실행해 주세요.`,
    );
  }

  mainWindow = new BrowserWindow({
    width: appConfig.windowBounds.width || 1280,
    height: appConfig.windowBounds.height || 760,
    minWidth: 800,
    minHeight: 500,
    title: "PokéRogue",
    backgroundColor: "#484050",
    autoHideMenuBar: process.platform !== "darwin",
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      backgroundThrottling: false,
    },
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith("http://") || url.startsWith("https://")) {
      shell.openExternal(url);
    }
    return { action: "deny" };
  });

  const persistBounds = () => {
    if (!mainWindow || mainWindow.isDestroyed() || mainWindow.isFullScreen() || mainWindow.isMaximized()) {
      return;
    }
    const [width, height] = mainWindow.getSize();
    appConfig.windowBounds = { width, height };
    saveAppConfig(app.getPath("userData"), appConfig);
  };

  mainWindow.on("resized", persistBounds);
  mainWindow.on("close", persistBounds);

  mainWindow.loadURL(getTargetUrl(appConfig));
}

app.whenReady().then(() => {
  appConfig = loadAppConfig(app.getPath("userData"));
  registerStaticProtocol();
  buildAppMenu();
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
