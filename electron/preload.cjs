const { contextBridge, ipcRenderer, webFrame } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
    openFile: () => ipcRenderer.invoke('open-file-dialog'),
    printToPDF: (url) => ipcRenderer.invoke('print-to-pdf', url),
    savePDF: (buffer) => ipcRenderer.invoke('save-pdf', buffer),
    onMenuOpenFile: (callback) => ipcRenderer.on('menu-open-file', (_event, value) => callback(value)),
    onMenuExportPDF: (callback) => ipcRenderer.on('menu-export-pdf', (_event) => callback()),
    zoomIn: () => {
        const current = webFrame.getZoomLevel();
        webFrame.setZoomLevel(current + 0.5);
        return Math.round((current + 0.5) * 100) / 100;
    },
    zoomOut: () => {
        const current = webFrame.getZoomLevel();
        webFrame.setZoomLevel(current - 0.5);
        return Math.round((current - 0.5) * 100) / 100;
    },
    resetZoom: () => {
        webFrame.setZoomLevel(0);
        return 0;
    },
    getZoomLevel: () => webFrame.getZoomLevel(),
    toggleFullscreen: () => ipcRenderer.invoke('toggle-fullscreen'),
    openPDF: (filePath) => ipcRenderer.invoke('open-pdf', filePath)
});
