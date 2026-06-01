// electron/main.js - النسخة المُصلحة

const { app, BrowserWindow } = require('electron');
const path = require('path');
const { spawn } = require('child_process');
const fs = require('fs');

const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged;

let mainWindow;
let backendProcess = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1200,
    minHeight: 700,
    title: "إدارة العلاقات العامة والأمن",
    backgroundColor: '#0a0f1c',
    icon: path.join(__dirname, '../assets/icon.ico'),
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      enableRemoteModule: false,
      spellcheck: false,
    },
    show: false,
  });

  // ❌ حذفنا: mainWindow.webContents.setVisualZoomLevelLimits(1, 1);
  // ده كان بيسبب مشكلة في الـ input focus

  if (isDev) {
    mainWindow.webContents.openDevTools();
    mainWindow.loadURL('http://192.168.1.172:3000');
  } else {
    const indexPath = path.join(__dirname, '../frontend/build/index.html');
    mainWindow.loadFile(indexPath).catch((err) => {
      console.error('❌ Failed to load index.html:', err.message);
    });
  }

  // ✅ الحل الأساسي: إظهار النافذة بعد التحميل الكامل
  mainWindow.webContents.on('did-finish-load', () => {
    mainWindow.show();

    // ✅ تأخير بسيط قبل الـ focus يمنع مشكلة تجميد الـ input
    setTimeout(() => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.focus();

        // ✅ هذا السطر هو المفتاح: يعيد تفعيل الـ input بعد ما الـ window تظهر
        mainWindow.webContents.executeJavaScript(`
          document.body.dispatchEvent(new MouseEvent('click', {
            bubbles: true,
            cancelable: true,
            view: window
          }));
          window.focus();
        `).catch(() => {});
      }
    }, 300);
  });

  // ✅ إضافي: لو المستخدم رجع للبرنامج من taskbar يعيد تفعيل الـ focus
  mainWindow.on('focus', () => {
    setTimeout(() => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.executeJavaScript(`window.focus();`).catch(() => {});
      }
    }, 100);
  });

  mainWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription, validatedURL) => {
    console.error('❌ did-fail-load:', errorDescription, '| URL:', validatedURL);
  });

  mainWindow.webContents.on('render-process-gone', (event, details) => {
    if (details.reason === 'crashed') {
      console.error('Renderer process crashed! Reloading...');
      // ✅ إعادة تحميل تلقائية لو الـ renderer انهار
      mainWindow.reload();
    }
  });
}

// ====================== Backend Server ======================
function startBackend() {
  let backendPath;
  let cwd;

  if (isDev) {
    backendPath = path.join(__dirname, '../backend/index.js');
    cwd = path.join(__dirname, '../backend');
  } else {
    const resourcesPath = process.resourcesPath || path.join(app.getAppPath(), '..');
    backendPath = path.join(resourcesPath, 'backend', 'index.js');
    cwd = path.join(resourcesPath, 'backend');
  }

  if (!fs.existsSync(backendPath)) {
    console.error('❌ Backend file not found:', backendPath);
    return;
  }

  backendProcess = spawn('node', [backendPath], {
    cwd: cwd,
    env: { ...process.env, PORT: '5000', NODE_ENV: 'production' },
    stdio: 'pipe'
  });

  backendProcess.stdout.on('data', (data) => console.log('[Backend]', data.toString().trim()));
  backendProcess.stderr.on('data', (data) => console.error('[Backend Error]', data.toString().trim()));
  backendProcess.on('error', (err) => console.error('❌ Backend Spawn Error:', err.message));
  backendProcess.on('exit', (code, signal) => console.log(`Backend exited: code=${code} signal=${signal}`));
}

function stopBackend() {
  if (backendProcess && !backendProcess.killed) {
    backendProcess.kill();
    backendProcess = null;
  }
}

// ====================== App Events ======================
app.whenReady().then(() => {
  startBackend();

  // ✅ زيادة وقت الانتظار قليلاً لضمان جاهزية الـ backend
  setTimeout(() => {
    createWindow();
  }, isDev ? 800 : 1500);
});

app.on('window-all-closed', () => {
  stopBackend();
  if (process.platform !== 'darwin') app.quit();
});

app.on('before-quit', () => stopBackend());
app.on('quit', () => stopBackend());