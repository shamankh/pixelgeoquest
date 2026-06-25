const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('studioAPI', {
  openImages: (options) => ipcRenderer.invoke('dialog:openImages', options),
  openFolder: () => ipcRenderer.invoke('dialog:openFolder'),
  listFrames: () => ipcRenderer.invoke('frames:list'),
  saveFrameConfig: (payload) => ipcRenderer.invoke('frames:saveConfig', payload),
  saveProject: (payload) => ipcRenderer.invoke('project:save', payload),
  openProject: () => ipcRenderer.invoke('project:open'),
  loadSettings: () => ipcRenderer.invoke('settings:load'),
  saveSettings: (settings) => ipcRenderer.invoke('settings:save', settings),
  exportImage: (payload) => ipcRenderer.invoke('export:writeDataUrl', payload),
  showItem: (filePath) => ipcRenderer.invoke('shell:showItem', filePath)
});
