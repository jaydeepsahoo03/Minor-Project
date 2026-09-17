import { contextBridge, ipcRenderer, shell } from 'electron';

contextBridge.exposeInMainWorld('electronAPI', {
  platform: process.platform,
  openExternal: (url: string) => shell.openExternal(url),
  print: () => ipcRenderer.invoke('print-page'),
  getVersion: () => ipcRenderer.invoke('get-version')
});
