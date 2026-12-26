const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('nocturn', {
    getTabs: () => ipcRenderer.invoke('tabs:get'),
    newTab: (url) => ipcRenderer.invoke('tabs:new', url),
    activateTab: (id) => ipcRenderer.invoke('tabs:activate', id),
    closeTab: (id) => ipcRenderer.invoke('tabs:close', id),
    navigate: (id, input) => ipcRenderer.invoke('tabs:navigate', id, input),
    goBack: (id) => ipcRenderer.invoke('tabs:back', id),
    goForward: (id) => ipcRenderer.invoke('tabs:forward', id),
    reload: (id) => ipcRenderer.invoke('tabs:reload', id),
    setContentBounds: (bounds) => ipcRenderer.send('window:content-bounds', bounds),
    setTheme: (theme) => ipcRenderer.send('browser:set-theme', theme),
    setSettingsOpen: (isOpen) => ipcRenderer.send('browser:settings-open', isOpen),
    onTabsChanged: (callback) => {
        const listener = (_event, state) => callback(state);
        ipcRenderer.on('tabs:changed', listener);
        return () => ipcRenderer.removeListener('tabs:changed', listener);
    },
    onFocusAddress: (callback) => {
        const listener = () => callback();
        ipcRenderer.on('address:focus', listener);
        return () => ipcRenderer.removeListener('address:focus', listener);
    },
    onNavigationError: (callback) => {
        const listener = (_event, message) => callback(message);
        ipcRenderer.on('navigation:error', listener);
        return () => ipcRenderer.removeListener('navigation:error', listener);
    },
    onOpenRequest: (callback) => {
        const listener = (_event, url) => callback(url);
        ipcRenderer.on('tabs:open-request', listener);
        return () => ipcRenderer.removeListener('tabs:open-request', listener);
    }
});
