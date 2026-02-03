import { app, BrowserWindow, dialog } from 'electron';

const DEV_URL = process.env.VITE_DEV_SERVER_URL || 'http://localhost:3000';
const API_PORT = Number(process.env.DESKTOP_API_PORT || 5000);

let backend;

async function createWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  // Set Content Security Policy for development
  if (!app.isPackaged) {
    win.webContents.session.webRequest.onHeadersReceived((details, callback) => {
      callback({
        responseHeaders: {
          ...details.responseHeaders,
          'Content-Security-Policy': [
            "default-src 'self'; " +
            "script-src 'self' 'unsafe-inline'; " +
            "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
            "font-src 'self' https://fonts.gstatic.com; " +
            "connect-src 'self' http://localhost:* https://gateway.tidbcloud.com; " +
            "img-src 'self' data:;"
          ]
        }
      });
    });
  }

  if (!app.isPackaged) {
    await win.loadURL(DEV_URL);
    win.webContents.openDevTools({ mode: 'detach' });
    return;
  }

  await win.loadURL(`http://localhost:${API_PORT}`);
}

app.whenReady().then(async () => {
  try {
    const { startServer } = await import('../server/start.js');

    backend = await startServer({
      port: API_PORT,
      serveFrontend: app.isPackaged,
    });

    await createWindow();

    app.on('activate', async () => {
      if (BrowserWindow.getAllWindows().length === 0) await createWindow();
    });
  } catch (error) {
    console.error('Failed to start application:', error);
    
    await dialog.showErrorBox(
      'Application Error',
      `Failed to start the application.\n\nError: ${error.message}\n\nPlease ensure no other instance is running and try again.`
    );
    
    app.quit();
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    if (backend?.server) {
      backend.server.close();
    }
    app.quit();
  }
});

app.on('before-quit', () => {
  if (backend?.server) {
    backend.server.close();
  }
});

