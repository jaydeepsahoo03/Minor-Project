import { app, BrowserWindow, ipcMain, shell } from 'electron';
import path from 'path';
import http from 'http';
import { spawn, ChildProcess } from 'child_process';

let mainWindow: BrowserWindow | null = null;
let backendProcess: ChildProcess | null = null;

const isDev = process.env.NODE_ENV !== 'production' && !app.isPackaged;
const BACKEND_PORT = 4000;
const VITE_PORT = 5173;

function checkServer(url: string): Promise<boolean> {
  return new Promise((resolve) => {
    const req = http.get(url, (res) => {
      resolve(res.statusCode === 200);
    });
    req.on('error', () => resolve(false));
    req.setTimeout(1000, () => {
      req.destroy();
      resolve(false);
    });
  });
}

async function ensureBackendRunning(): Promise<void> {
  const isHealthy = await checkServer(`http://localhost:${BACKEND_PORT}/api/health`);
  if (isHealthy) {
    console.log('[Electron] Backend is already active on port 4000.');
    return;
  }

  if (isDev) {
    console.log('[Electron] Waiting for dev backend server to come online...');
    for (let i = 0; i < 20; i++) {
      await new Promise((r) => setTimeout(r, 500));
      const ok = await checkServer(`http://localhost:${BACKEND_PORT}/api/health`);
      if (ok) {
        console.log('[Electron] Dev backend server is active on port 4000.');
        return;
      }
    }
    console.warn('[Electron] Backend server not detected on port 4000.');
    return;
  }

  console.log('[Electron] Starting local backend server process...');
  const backendDir = path.resolve(__dirname, '../../backend');
  const serverScript = path.resolve(backendDir, 'dist/server.js');

  try {
    backendProcess = spawn('node', [serverScript], {
      cwd: backendDir,
      env: { ...process.env, PORT: String(BACKEND_PORT) },
      stdio: 'inherit'
    });

    backendProcess.on('error', (err) => {
      console.error('[Electron] Failed to start backend child process:', err);
    });

    // Wait up to 5 seconds for backend to become healthy
    for (let i = 0; i < 20; i++) {
      await new Promise((r) => setTimeout(r, 250));
      const ok = await checkServer(`http://localhost:${BACKEND_PORT}/api/health`);
      if (ok) {
        console.log('[Electron] Backend server started successfully.');
        return;
      }
    }
  } catch (err) {
    console.error('[Electron] Error spawning backend:', err);
  }
}

async function createWindow(): Promise<void> {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1200,
    minHeight: 750,
    backgroundColor: '#0f172a',
    title: 'InsightCart – Retail Sales Intelligence System',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: false
    }
  });

  // Remove default menu for clean app appearance
  mainWindow.setMenuBarVisibility(false);

  // Setup IPC Handlers
  ipcMain.handle('print-page', () => {
    mainWindow?.webContents.print({ silent: false, printBackground: true });
  });

  ipcMain.handle('get-version', () => app.getVersion());

  ipcMain.handle('open-external', (_event, url: string) => {
    shell.openExternal(url);
  });

  // Determine whether to load Vite dev server or built bundle
  const isViteUp = isDev && (await checkServer(`http://localhost:${VITE_PORT}`));

  if (isViteUp) {
    console.log('[Electron] Loading frontend from local Vite dev server...');
    await mainWindow.loadURL(`http://localhost:${VITE_PORT}`);
    mainWindow.webContents.openDevTools({ mode: 'detach' });
  } else {
    const prodIndex = path.resolve(__dirname, '../../frontend/dist/index.html');
    console.log('[Electron] Loading frontend from production build:', prodIndex);
    await mainWindow.loadFile(prodIndex);
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(async () => {
  await ensureBackendRunning();
  await createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (backendProcess) {
    console.log('[Electron] Terminating backend child process...');
    backendProcess.kill();
    backendProcess = null;
  }

  if (process.platform !== 'darwin') {
    app.quit();
  }
});
