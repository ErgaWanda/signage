import { app, BrowserWindow, powerSaveBlocker } from 'electron';
import path from 'path';

// Suppress internal Chromium hardware acceleration warnings
app.commandLine.appendSwitch('ignore-gpu-blocklist');
app.commandLine.appendSwitch('disable-gpu-vsync');

// Prevent multiple instances of the device client running simultaneously
const gotTheLock = app.requestSingleInstanceLock();

if (!gotTheLock) {
  app.quit();
} else {
  // Prevent display sleep / screensaver while signage is running
  let powerSaveBlockerId: number | null = null;

  function createWindow() {
    powerSaveBlockerId = powerSaveBlocker.start('prevent-display-sleep');

    const win = new BrowserWindow({
      width: 1920,
      height: 1080,
      fullscreen: true,
      kiosk: process.env.KIOSK_MODE === 'true', // Enable true kiosk mode via env or set true for production
      autoHideMenuBar: true,
      webPreferences: {
        preload: path.join(__dirname, 'preload.js'),
        nodeIntegration: false,
        contextIsolation: true,
        webviewTag: true, // Enable webview for URL content type
      },
    });

    // In production, load the built files
    // In development, load from Vite dev server
    if (process.env.NODE_ENV === 'development') {
      win.loadURL('http://localhost:5173');
    } else {
      win.loadFile(path.join(__dirname, '../dist/index.html'));
    }

    // Toggle fullscreen on F11 (dev / admin testing)
    win.webContents.on('before-input-event', (_event, input) => {
      if (input.key === 'F11') {
        win.setFullScreen(!win.isFullScreen());
      }
    });
  }

  app.whenReady().then(createWindow);

  app.on('window-all-closed', () => {
    if (powerSaveBlockerId !== null && powerSaveBlocker.isStarted(powerSaveBlockerId)) {
      powerSaveBlocker.stop(powerSaveBlockerId);
    }
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
}

