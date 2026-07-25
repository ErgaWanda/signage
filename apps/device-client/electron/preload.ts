import { contextBridge, ipcRenderer } from 'electron';

/**
 * Preload script — exposes safe APIs to renderer process via contextBridge
 */
contextBridge.exposeInMainWorld('electronAPI', {
  // Platform info
  platform: process.platform,

  // IPC communication (can be extended as needed)
  send: (channel: string, data: unknown) => {
    const allowedChannels = ['device-ready', 'device-error'];
    if (allowedChannels.includes(channel)) {
      ipcRenderer.send(channel, data);
    }
  },

  on: (channel: string, callback: (...args: unknown[]) => void) => {
    const allowedChannels = ['device-command'];
    if (allowedChannels.includes(channel)) {
      ipcRenderer.on(channel, (_event, ...args) => callback(...args));
    }
  },
});
