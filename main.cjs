const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { randomUUID } = require('node:crypto');
const { app, BrowserWindow, WebContentsView, ipcMain, shell } = require('electron');
const { getDisplayTitle, isNocturnNetworkHome, resolveInput } = require('./src/navigation.cjs');

const tabs = new Map();
const discordApplicationId = '1586506258683265069';
const themeIds = new Set([
    'nocturn', 'abyss', 'ocean', 'forest', 'rose', 'light',
    'void_purple', 'cosmic_garou', 'gear5_luffy', 'zoro'
]);
let browserWindow;
let activeTabId = null;
let contentBounds = { x: 0, y: 112, width: 1280, height: 688 };
let currentTheme = 'nocturn';
let settingsOpen = false;
let discordClient;
let discordReady = false;

const internalRoutes = new Map([
    ['home.html', 'nocturn://homepage'],
    ['newtab.html', 'nocturn://newtab'],
    ['about.html', 'nocturn://about']
]);

function getTabState() {
    return {
        activeTabId,
        tabs: [...tabs.values()].map(({ id, title, displayUrl, isLoading, canGoBack, canGoForward }) => ({
            id, title, displayUrl, isLoading, canGoBack, canGoForward
        }))
    };
}

function publishTabs() {
    if (browserWindow && !browserWindow.isDestroyed()) {
        browserWindow.webContents.send('tabs:changed', getTabState());
    }
    updateDiscordPresence();
}

function getTab(id) {
    return tabs.get(id);
}

function updateViewVisibility() {
    for (const [id, tab] of tabs) {
        tab.view.setBounds(contentBounds);
        tab.view.setVisible(id === activeTabId && !settingsOpen);
    }
}

function activateTab(id) {
    if (!tabs.has(id)) return;
    activeTabId = id;
    updateViewVisibility();
    publishTabs();
}

function getInternalUrl(page) {
    return pathToFileURL(path.join(__dirname, page)).href;
}

function applyThemeToTab(tab) {
    if (!tab.displayUrl.startsWith('nocturn://') || tab.view.webContents.isDestroyed()) return;

    tab.view.webContents.executeJavaScript(
        `document.documentElement.dataset.theme = ${JSON.stringify(currentTheme)}`
    ).catch((error) => {
        if (!tab.view.webContents.isDestroyed()) {
            console.error('Could not apply browser theme to internal page:', error);
        }
    });
}

function showNetworkSearchForBrowser(tab) {
    const contents = tab.view.webContents;
    if (contents.isDestroyed()) return;
    if (!isNocturnNetworkHome(contents.getURL())) return;

    contents.executeJavaScript(`
        const searchLanding = document.getElementById('nocturn-browser-search');
        const networkHub = document.getElementById('network-hub');
        if (searchLanding && networkHub) {
            searchLanding.hidden = false;
            networkHub.hidden = true;
            document.body.classList.add('nocturn-browser-mode');
        }
    `).catch((error) => {
        if (!contents.isDestroyed()) {
            console.error('Could not show the NOCTURN Network browser search:', error);
        }
    });
}

function navigateTab(tab, input) {
    const destination = resolveInput(input);
    if (!destination) {
        browserWindow.webContents.send('navigation:error', 'Enter a valid web address or search term.');
        return;
    }

    tab.displayUrl = destination.displayUrl;
    tab.loadError = '';
    publishTabs();

    const load = destination.type === 'internal'
        ? tab.view.webContents.loadURL(getInternalUrl(destination.page))
        : tab.view.webContents.loadURL(destination.url);
    load.catch((error) => {
        if (!tab.view.webContents.isDestroyed()) {
            tab.loadError = error.message;
            publishTabs();
        }
    });
}

function handleBrowserShortcut(event, input) {
    if (input.type !== 'keyDown' || !input.key || !(input.control || input.meta)) return;

    switch (input.key.toLowerCase()) {
        case 'l':
            event.preventDefault();
            browserWindow.webContents.focus();
            browserWindow.webContents.send('address:focus');
            break;
        case 't':
            event.preventDefault();
            createTab('nocturn://newtab');
            break;
        case 'w':
            event.preventDefault();
            if (activeTabId) closeTab(activeTabId);
            break;
        case 'r':
            event.preventDefault();
            if (activeTabId) getTab(activeTabId)?.view.webContents.reload();
            break;
    }
}

function createTab(input = 'nocturn://newtab') {
    if (!browserWindow || browserWindow.isDestroyed()) return;
    if (!resolveInput(input)) {
        browserWindow.webContents.send('navigation:error', 'That address or URL scheme is not supported.');
        return;
    }

    const id = randomUUID();
    const view = new WebContentsView({
        webPreferences: {
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: true,
            webSecurity: true
        }
    });
    const tab = {
        id,
        view,
        title: 'New Tab',
        displayUrl: 'nocturn://newtab',
        isLoading: false,
        canGoBack: false,
        canGoForward: false,
        loadError: ''
    };

    tabs.set(id, tab);
    browserWindow.contentView.addChildView(view);
    view.setBounds(contentBounds);
    view.setVisible(false);

    const contents = view.webContents;
    contents.on('before-input-event', handleBrowserShortcut);
    contents.on('did-finish-load', () => {
        applyThemeToTab(tab);
        showNetworkSearchForBrowser(tab);
    });
    contents.setWindowOpenHandler(({ url }) => {
        browserWindow.webContents.send('tabs:open-request', url);
        return { action: 'deny' };
    });
    contents.on('will-navigate', (event, url) => {
        let protocol;
        try {
            protocol = new URL(url).protocol;
        } catch {
            event.preventDefault();
            return;
        }
        if (!['http:', 'https:', 'file:'].includes(protocol)) {
            event.preventDefault();
            if (protocol === 'mailto:') shell.openExternal(url);
        }
    });
    contents.on('did-start-loading', () => {
        tab.isLoading = true;
        publishTabs();
    });
    contents.on('did-stop-loading', () => {
        tab.isLoading = false;
        tab.canGoBack = contents.navigationHistory.canGoBack();
        tab.canGoForward = contents.navigationHistory.canGoForward();
        publishTabs();
    });
    contents.on('page-title-updated', (_event, title) => {
        tab.title = getDisplayTitle(title, tab.displayUrl);
        publishTabs();
    });
    contents.on('did-navigate', (_event, url) => {
        const internalPage = [...internalRoutes.keys()].find((page) => getInternalUrl(page) === url);
        if (internalPage) {
            tab.displayUrl = internalRoutes.get(internalPage);
        } else {
            tab.displayUrl = url;
        }
        tab.title = getDisplayTitle(contents.getTitle(), tab.displayUrl);
        tab.canGoBack = contents.navigationHistory.canGoBack();
        tab.canGoForward = contents.navigationHistory.canGoForward();
        publishTabs();
    });
    contents.on('did-navigate-in-page', (_event, url) => {
        tab.displayUrl = url;
        tab.canGoBack = contents.navigationHistory.canGoBack();
        tab.canGoForward = contents.navigationHistory.canGoForward();
        publishTabs();
    });
    contents.on('did-fail-load', (_event, code, description, _url, isMainFrame) => {
        if (isMainFrame && code !== -3) {
            tab.loadError = description;
            tab.isLoading = false;
            publishTabs();
            browserWindow.webContents.send('navigation:error', `Could not load page: ${description}`);
        }
    });

    activateTab(id);
    navigateTab(tab, input);
    return id;
}

function closeTab(id) {
    const tab = getTab(id);
    if (!tab) return;

    const wasActive = id === activeTabId;
    tabs.delete(id);
    browserWindow.contentView.removeChildView(tab.view);
    if (!tab.view.webContents.isDestroyed()) tab.view.webContents.close();

    if (wasActive) {
        activeTabId = [...tabs.keys()].at(-1) || null;
        if (activeTabId) {
            updateViewVisibility();
        } else {
            browserWindow.close();
        }
    }
    publishTabs();
}

function validBounds(bounds) {
    return bounds && ['x', 'y', 'width', 'height'].every((key) =>
        Number.isFinite(bounds[key]) && bounds[key] >= 0
    );
}

function registerIpcHandlers() {
    ipcMain.handle('tabs:get', () => getTabState());
    ipcMain.handle('tabs:new', (_event, input) => createTab(input || 'nocturn://newtab'));
    ipcMain.handle('tabs:activate', (_event, id) => activateTab(id));
    ipcMain.handle('tabs:close', (_event, id) => closeTab(id));
    ipcMain.handle('tabs:navigate', (_event, id, input) => {
        const tab = getTab(id);
        if (tab) navigateTab(tab, input);
    });
    ipcMain.handle('tabs:back', (_event, id) => {
        const contents = getTab(id)?.view.webContents;
        if (contents?.canGoBack()) contents.goBack();
    });
    ipcMain.handle('tabs:forward', (_event, id) => {
        const contents = getTab(id)?.view.webContents;
        if (contents?.canGoForward()) contents.goForward();
    });
    ipcMain.handle('tabs:reload', (_event, id) => getTab(id)?.view.webContents.reload());
    ipcMain.on('window:content-bounds', (_event, bounds) => {
        if (!validBounds(bounds)) return;
        contentBounds = bounds;
        updateViewVisibility();
    });
    ipcMain.on('browser:set-theme', (event, theme) => {
        if (event.sender !== browserWindow?.webContents || !themeIds.has(theme)) return;
        currentTheme = theme;
        for (const tab of tabs.values()) applyThemeToTab(tab);
    });
    ipcMain.on('browser:settings-open', (event, isOpen) => {
        if (event.sender !== browserWindow?.webContents || typeof isOpen !== 'boolean') return;
        settingsOpen = isOpen;
        updateViewVisibility();
    });
}

function updateDiscordPresence() {
    if (!discordReady || !discordClient) return;
    const count = tabs.size;
    discordClient.setActivity({
        details: 'Browsing with NOCTURN',
        state: `${count} open tab${count === 1 ? '' : 's'}`,
        instance: false
    }).catch((error) => console.error('Discord Rich Presence update failed:', error));
}

async function initializeDiscordPresence() {
    const clientId = process.env.NOCTURN_DISCORD_CLIENT_ID || discordApplicationId;

    try {
        const DiscordRPC = require('discord-rpc');
        DiscordRPC.register(clientId);
        discordClient = new DiscordRPC.Client({ transport: 'ipc' });
        discordClient.on('ready', () => {
            discordReady = true;
            updateDiscordPresence();
        });
        discordClient.on('error', (error) => {
            console.error('Discord Rich Presence error:', error);
        });
        await discordClient.login({ clientId });
    } catch (error) {
        console.error('Could not connect Discord Rich Presence:', error);
    }
}

function createWindow() {
    browserWindow = new BrowserWindow({
        width: 1280,
        height: 800,
        minWidth: 320,
        minHeight: 320,
        backgroundColor: '#0b0b0e',
        title: 'NOCTURN Browser',
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: true
        }
    });

    browserWindow.loadFile(path.join(__dirname, 'index.html'));
    browserWindow.on('resize', () => {
        if (browserWindow && !browserWindow.isDestroyed()) {
            browserWindow.webContents.send('window:resized');
        }
    });
    browserWindow.on('closed', () => {
        for (const tab of tabs.values()) {
            if (!tab.view.webContents.isDestroyed()) tab.view.webContents.close();
        }
        tabs.clear();
        activeTabId = null;
        settingsOpen = false;
        browserWindow = null;
        updateDiscordPresence();
    });

    createTab('nocturn://homepage');
}

app.whenReady().then(() => {
    registerIpcHandlers();
    createWindow();
    initializeDiscordPresence();
    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
});

app.on('before-quit', () => {
    if (discordClient) {
        discordClient.clearActivity().catch((error) => console.error('Could not clear Discord activity:', error));
        discordClient.destroy();
    }
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
});
