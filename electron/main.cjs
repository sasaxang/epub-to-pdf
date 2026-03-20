const { app, BrowserWindow, ipcMain, dialog, Menu, shell } = require('electron');
const path = require('path');
const fs = require('fs');

const createMenu = (win) => {
  const template = [
    {
      label: 'File',
      submenu: [
        {
          label: 'Open Book...',
          click: async () => {
            const { canceled, filePaths } = await dialog.showOpenDialog({
              properties: ['openFile'],
              filters: [{ name: 'EPUB Books', extensions: ['epub'] }]
            });
            if (!canceled && filePaths.length > 0) {
              win.webContents.send('menu-open-file', filePaths[0]);
            }
          }
        },
        {
          label: 'Export to PDF...',
          click: () => {
            win.webContents.send('menu-export-pdf');
          }
        },
        { type: 'separator' },
        { role: 'quit' }
      ]
    },
    {
      label: 'View',
      submenu: [
        { role: 'resetZoom', label: 'Actual Size' },
        { role: 'zoomIn', label: 'Zoom In' },
        { role: 'zoomOut', label: 'Zoom Out' },
        { type: 'separator' },
        { role: 'togglefullscreen' }
      ]
    }
  ];
  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
};

function createWindow() {
  const mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      nodeIntegration: false,
      contextIsolation: true,
      webSecurity: false // Often needed for local file access in dev, strictly should be true in prod but for EPUBs sometimes needed
    },
  });

  createMenu(mainWindow);

  // In production, load the local index.html. In dev, load the vite server.
  // Note: Windows `set VAR=value &&` adds trailing space to env var, so we trim.
  const devUrl = (process.env.ELECTRON_START_URL || '').trim();
  const startUrl = devUrl || `file://${path.join(__dirname, '../dist/index.html')}`;

  mainWindow.loadURL(startUrl);
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', function () {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', function () {
  if (process.platform !== 'darwin') app.quit();
});

// --- IPC Handlers ---

// Toggle fullscreen
ipcMain.handle('toggle-fullscreen', async () => {
  const win = BrowserWindow.getFocusedWindow();
  if (win) {
    win.setFullScreen(!win.isFullScreen());
    return win.isFullScreen();
  }
  return false;
});

// Handle File Selection
ipcMain.handle('open-file-dialog', async () => {
  const { canceled, filePaths } = await dialog.showOpenDialog({
    properties: ['openFile'],
    filters: [{ name: 'EPUB Books', extensions: ['epub'] }]
  });
  if (canceled) {
    return null;
  } else {
    return filePaths[0];
  }
});

// Handle PDF Conversion
let currentPrintBookPath = null; // Store the book path for the print window to request

ipcMain.handle('get-book-data', async () => {
  if (!currentPrintBookPath) return null;
  try {
    // Convert file:/// URL to local path
    let filePath = currentPrintBookPath;
    if (filePath.startsWith('file:///')) {
      filePath = filePath.replace('file:///', '');
      filePath = decodeURIComponent(filePath);
    }
    console.log('Reading book file:', filePath);
    const buffer = fs.readFileSync(filePath);
    console.log('Book file read, size:', buffer.length, 'bytes');
    // Return as base64 string for reliable IPC transfer
    return { base64: buffer.toString('base64'), size: buffer.length };
  } catch (err) {
    console.error('Failed to read book file:', err);
    return null;
  }
});

ipcMain.handle('print-to-pdf', async (event, bookUrl) => {
  currentPrintBookPath = bookUrl;

  const printWin = new BrowserWindow({
    show: true,
    width: 800,
    height: 600,
    title: 'Exporting PDF...',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload-print.cjs'),
      nodeIntegration: false,
      contextIsolation: true,
      webSecurity: false
    }
  });

  // Remove menu from export window
  printWin.setMenu(null);

  // Load print.html from filesystem
  const printHtmlPath = path.join(__dirname, 'print.html');
  const printUrl = `file://${printHtmlPath}`;

  console.log("Loading print window:", printUrl);
  printWin.loadURL(printUrl);

  return new Promise((resolve, reject) => {
    // 15 minute timeout for rendering phase
    const timeout = setTimeout(() => {
      cleanup();
      reject(new Error("PDF rendering timed out after 15 minutes"));
    }, 900000);

    const progressHandler = (evt, percent, message) => {
      console.log(`PDF Progress: ${percent}% - ${message}`);
    };

    const errorHandler = (evt, errorMsg) => {
      clearTimeout(timeout);
      cleanup();
      reject(new Error(errorMsg));
    };

    const readyHandler = async () => {
      clearTimeout(timeout);
      console.log('Rendering complete, generating PDF...');
      try {
        const data = await printWin.webContents.printToPDF({
          printBackground: true,
          pageSize: 'A4',
          margins: { top: 0.4, bottom: 0.6, left: 0.4, right: 0.4 },
          displayHeaderFooter: true,
          headerTemplate: '<span></span>',
          footerTemplate: '<div style="width: 100%; text-align: center; font-size: 9px; font-family: Arial, sans-serif; color: #555;">— <span class="pageNumber"></span> / <span class="totalPages"></span> —</div>'
        });
        console.log('PDF generated, size:', data.length, 'bytes');
        resolve(data);
      } catch (error) {
        reject(error);
      } finally {
        cleanup();
      }
    };

    const cleanup = () => {
      currentPrintBookPath = null;
      ipcMain.removeListener('print-progress', progressHandler);
      ipcMain.removeListener('print-error', errorHandler);
      ipcMain.removeListener('ready-to-print', readyHandler);
      if (!printWin.isDestroyed()) printWin.close();
    };

    ipcMain.once('ready-to-print', readyHandler);
    ipcMain.on('print-progress', progressHandler);
    ipcMain.once('print-error', errorHandler);
  });
});

// Handle Saving PDF
ipcMain.handle('save-pdf', async (event, buffer) => {
  const { canceled, filePath } = await dialog.showSaveDialog({
    filters: [{ name: 'PDF Document', extensions: ['pdf'] }]
  });
  if (canceled) return null;

  try {
    fs.writeFileSync(filePath, buffer);
    return filePath;
  } catch (e) {
    console.error(e);
    return null;
  }
});

// Open a file with the system default application
ipcMain.handle('open-pdf', async (event, filePath) => {
  shell.openPath(filePath);
});
