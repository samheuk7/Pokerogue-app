const { contextBridge } = require("electron");

contextBridge.exposeInMainWorld("pokerogueDesktop", {
  platform: process.platform,
  arch: process.arch,
  isElectron: true,
});
