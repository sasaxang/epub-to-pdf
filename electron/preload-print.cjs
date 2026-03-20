const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('printAPI', {
    sendReady: () => ipcRenderer.send('ready-to-print'),
    sendProgress: (percent, message) => ipcRenderer.send('print-progress', percent, message),
    sendError: (error) => ipcRenderer.send('print-error', error),
    getBookData: () => ipcRenderer.invoke('get-book-data')
});
