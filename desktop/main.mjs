import crypto from 'node:crypto';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { BrowserWindow, Menu, app, dialog, session, shell } from 'electron';

const SECRET_KEYS = ['SESSION_SECRET', 'APP_ENCRYPTION_KEY', 'PRINT_TOKEN_SECRET'];
let mainWindow = null;
let serverHandle = null;
let localOrigin = 'http://localhost:3000';

if (!app.requestSingleInstanceLock()) {
  app.quit();
  process.exit(0);
}

app.on('second-instance', () => {
  if (!mainWindow) return;
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.focus();
});

function ensureDesktopSecrets(userDataDir) {
  const secretsPath = path.join(userDataDir, 'secrets.json');
  let secrets = {};
  try {
    if (fs.existsSync(secretsPath)) {
      secrets = JSON.parse(fs.readFileSync(secretsPath, 'utf8'));
    }
  } catch {
    secrets = {};
  }
  let dirty = false;
  for (const key of SECRET_KEYS) {
    if (typeof secrets[key] !== 'string' || secrets[key].length < 32) {
      secrets[key] = crypto.randomBytes(32).toString('hex');
      dirty = true;
    }
  }
  if (dirty) {
    fs.mkdirSync(userDataDir, { recursive: true });
    fs.writeFileSync(secretsPath, JSON.stringify(secrets, null, 2), { mode: 0o600 });
  }
  return secrets;
}

function tryBindPort(port) {
  return new Promise((resolve) => {
    const tester = net.createServer();
    tester.once('error', () => resolve(0));
    tester.once('listening', () => {
      const address = tester.address();
      const resolvedPort = typeof address === 'object' && address ? address.port : port;
      tester.close(() => resolve(resolvedPort));
    });
    tester.listen(port, '127.0.0.1');
  });
}

async function pickAvailablePort(preferred = 3000) {
  const boundPreferred = await tryBindPort(preferred);
  if (boundPreferred > 0) return boundPreferred;
  const ephemeral = await tryBindPort(0);
  if (ephemeral > 0) return ephemeral;
  throw new Error('Unable to allocate a local loopback port for AtelierCV.');
}

function resolveBundleDir() {
  return app.isPackaged
    ? path.join(process.resourcesPath, 'app-bundle')
    : path.resolve(import.meta.dirname, 'app-bundle');
}

function isAllowedInternalUrl(rawUrl, port) {
  try {
    const parsed = new URL(rawUrl);
    return (
      parsed.protocol === 'http:' &&
      (parsed.hostname === '127.0.0.1' || parsed.hostname === 'localhost') &&
      Number(parsed.port || '80') === port
    );
  } catch {
    return false;
  }
}

let sharedPrintSession = null;
let allowedPrintOrigins = new Set();

function getSharedPrintSession() {
  if (!sharedPrintSession) {
    sharedPrintSession = session.fromPartition('atelier-print', { cache: false });
    sharedPrintSession.setPermissionRequestHandler((_wc, _perm, callback) => callback(false));
    sharedPrintSession.webRequest.onBeforeRequest((details, callback) => {
      const rawUrl = details.url || '';
      if (rawUrl.startsWith('data:') || rawUrl.startsWith('blob:')) {
        callback({ cancel: false });
        return;
      }
      try {
        if (allowedPrintOrigins.has(new URL(rawUrl).origin)) {
          callback({ cancel: false });
          return;
        }
      } catch {
        // Cancel malformed URLs
      }
      callback({ cancel: true });
    });
  }
  return sharedPrintSession;
}

function registerElectronPdfBridge() {
  globalThis.__atelierElectronPrintPdf = async ({ printPath, origins, widthMm, heightMm }) => {
    allowedPrintOrigins = new Set(
      origins
        .map((o) => {
          try {
            return new URL(o).origin;
          } catch {
            return '';
          }
        })
        .filter(Boolean),
    );
    const printSession = getSharedPrintSession();

    const win = new BrowserWindow({
      show: false,
      width: 1200,
      height: 1600,
      webPreferences: {
        session: printSession,
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
      },
    });
    try {
      let lastError = 'Unknown print error';
      for (const origin of origins) {
        try {
          const url = `${origin.replace(/\/$/, '')}${printPath}`;
          let navHttpStatus = 200;
          win.webContents.once('did-navigate', (_e, _u, httpResponseCode) => {
            if (typeof httpResponseCode === 'number' && httpResponseCode > 0) {
              navHttpStatus = httpResponseCode;
            }
          });
          await win.loadURL(url);
          if (navHttpStatus >= 400) {
            throw new Error(`Print route ${origin} returned HTTP ${navHttpStatus}`);
          }
          await win.webContents.executeJavaScript(`
            new Promise((resolve, reject) => {
              const started = Date.now();
              const check = () => {
                const errNode = document.querySelector('[data-print-error]');
                if (errNode) {
                  reject(new Error(errNode.getAttribute('data-print-error') || 'Print view failed.'));
                  return;
                }
                if (document.querySelector('[data-print-ready="true"]')) {
                  document.fonts.ready.then(() => resolve(true));
                  return;
                }
                if (Date.now() - started > 15000) {
                  reject(new Error('Timed out waiting for print sheet.'));
                  return;
                }
                setTimeout(check, 50);
              };
              check();
            })
          `);
          const pdfBytes = await win.webContents.printToPDF({
            printBackground: true,
            preferCSSPageSize: true,
            pageSize: {
              width: widthMm / 25.4,
              height: heightMm / 25.4,
            },
            margins: { top: 0, bottom: 0, left: 0, right: 0 },
          });
          return Buffer.from(pdfBytes);
        } catch (err) {
          lastError = err instanceof Error ? err.message : 'Electron printToPDF failed';
        }
      }
      throw new Error(`Electron PDF export failed: ${lastError}`);
    } finally {
      if (!win.isDestroyed()) {
        win.destroy();
      }
    }
  };
}

function attachNavigationGuard(contents, port) {
  contents.setWindowOpenHandler(({ url }) => {
    if (isAllowedInternalUrl(url, port)) {
      return { action: 'allow' };
    }
    if (url.startsWith('https://') || url.startsWith('http://')) {
      void shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  contents.on('will-navigate', (event, url) => {
    if (!isAllowedInternalUrl(url, port)) {
      event.preventDefault();
      if (url.startsWith('https://') || url.startsWith('http://')) {
        void shell.openExternal(url);
      }
    }
  });
}

function createMainWindow() {
  const iconPath = path.join(import.meta.dirname, 'resources', 'icon.png');
  mainWindow = new BrowserWindow({
    width: 1360,
    height: 880,
    minWidth: 960,
    minHeight: 640,
    title: 'AtelierCV',
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    backgroundColor: '#F4F2EE',
    autoHideMenuBar: process.platform !== 'darwin',
    webPreferences: {
      preload: path.join(import.meta.dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  void mainWindow.loadURL(localOrigin);
}

async function bootDesktopApp() {
  if (process.platform === 'linux') {
    app.setDesktopName?.('ateliercv.desktop');
  }
  const userDataDir = app.getPath('userData');
  const dataDir = path.join(userDataDir, 'data');
  fs.mkdirSync(path.join(dataDir, 'uploads'), { recursive: true });

  const secrets = ensureDesktopSecrets(userDataDir);
  const bundleDir = resolveBundleDir();
  const serverEntry = path.join(bundleDir, 'dist', 'server', 'index.mjs');
  const clientDistDir = path.join(bundleDir, 'dist', 'client');

  if (!fs.existsSync(serverEntry) || !fs.existsSync(clientDistDir)) {
    throw new Error(`Missing AtelierCV desktop bundle under ${bundleDir}. Run npm run prepare:bundle.`);
  }

  const port = await pickAvailablePort(3000);
  localOrigin = `http://localhost:${port}`;

  process.env.ATELIER_EMBEDDED_SERVER = 'true';
  process.env.NODE_ENV = 'production';
  process.env.AUTH_MODE = 'local';
  process.env.HOST = '127.0.0.1';
  process.env.PORT = String(port);
  process.env.APP_URL = localOrigin;
  process.env.INTERNAL_APP_URL = `http://127.0.0.1:${port}`;
  process.env.ATELIER_DATA_DIR = dataDir;
  process.env.ATELIER_DB_PATH = path.join(dataDir, 'atelier-cv.db');
  process.env.ATELIER_CLIENT_DIST_DIR = clientDistDir;
  process.env.SESSION_SECRET = secrets.SESSION_SECRET;
  process.env.APP_ENCRYPTION_KEY = secrets.APP_ENCRYPTION_KEY;
  process.env.PRINT_TOKEN_SECRET = secrets.PRINT_TOKEN_SECRET;

  registerElectronPdfBridge();

  app.on('web-contents-created', (_event, contents) => {
    if (contents.session === session.defaultSession) {
      attachNavigationGuard(contents, port);
    }
  });

  const { startServer } = await import(pathToFileURL(serverEntry).href);
  serverHandle = await startServer();

  session.defaultSession.setPermissionRequestHandler((_wc, _perm, callback) => callback(false));
  if (process.platform !== 'darwin') {
    Menu.setApplicationMenu(null);
  }
  createMainWindow();
}

app.whenReady().then(() => {
  bootDesktopApp().catch((err) => {
    dialog.showErrorBox(
      'AtelierCV failed to start',
      err instanceof Error ? err.message : 'Unknown startup error.',
    );
    app.quit();
  });
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0 && serverHandle) {
    createMainWindow();
  }
});

let isQuittingAfterClose = false;

app.on('before-quit', (event) => {
  if (serverHandle && !isQuittingAfterClose) {
    event.preventDefault();
    isQuittingAfterClose = true;
    const handle = serverHandle;
    serverHandle = null;
    void handle.close().finally(() => {
      app.quit();
    });
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
