const { contextBridge, ipcRenderer } = require('electron');

// Exponer de forma segura las APIs del sistema operativo de Alpha a Next.js
contextBridge.exposeInMainWorld('alphaAPI', {
  getSystemStatus: () => ipcRenderer.invoke('get-system-status'),
  getConfig: () => ipcRenderer.invoke('get-config'),
  saveConfig: (config) => ipcRenderer.invoke('save-config', config),
  getGenesisDocs: () => ipcRenderer.invoke('get-genesis-docs'),
  getGenesisDocContent: (fileName) => ipcRenderer.invoke('get-genesis-doc-content', fileName),
  ingestProjectMetadata: () => ipcRenderer.invoke('ingest-project-metadata'),
  alphaCoreChat: (message, history) => ipcRenderer.invoke('alpha-core-chat', { message, history }),
  onToggleWindow: (callback) => ipcRenderer.on('toggle-window', (_, isOpen) => callback(isOpen)),
});
