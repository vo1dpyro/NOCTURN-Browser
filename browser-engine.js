const urlField = document.getElementById('url-field');
const tabStrip = document.getElementById('tab-strip');
const newTabButton = document.getElementById('new-tab-btn');
const backButton = document.getElementById('back-btn');
const forwardButton = document.getElementById('forward-btn');
const refreshButton = document.getElementById('refresh-btn');
const settingsButton = document.getElementById('settings-btn');
const settingsPage = document.getElementById('settings-page');
const settingsCloseButton = document.getElementById('settings-close-btn');
const themeOptions = document.getElementById('theme-options');
const urlForm = document.getElementById('url-form');
const content = document.getElementById('browser-content');
const statusMessage = document.getElementById('status-message');
const networkLoginForm = document.getElementById('network-login-form');

let activeTabId = null;
let tabs = [];
let statusTimeout;
let settingsOpen = false;

const themes = [
    { id: 'nocturn', name: 'NOCTURN', note: 'Black & violet' },
    { id: 'abyss', name: 'Abyss', note: 'Midnight blue' },
    { id: 'ocean', name: 'Ocean', note: 'Deep teal' },
    { id: 'forest', name: 'Forest', note: 'Evergreen' },
    { id: 'rose', name: 'Rose', note: 'Dark berry' },
    { id: 'light', name: 'Light', note: 'Soft daylight' }
];

function showMessage(message) {
    statusMessage.textContent = message;
    statusMessage.hidden = false;
    window.clearTimeout(statusTimeout);
    statusTimeout = window.setTimeout(() => {
        statusMessage.hidden = true;
    }, 3500);
}

function syncContentBounds() {
    const bounds = content.getBoundingClientRect();
    window.nocturn.setContentBounds({
        x: Math.round(bounds.left),
        y: Math.round(bounds.top),
        width: Math.round(bounds.width),
        height: Math.round(bounds.height)
    });
}

function renderTabs(state) {
    activeTabId = state.activeTabId;
    tabs = state.tabs;
    tabStrip.replaceChildren();

    for (const tab of tabs) {
        const element = document.createElement('div');
        element.className = `tab${tab.id === activeTabId ? ' active' : ''}`;
        element.dataset.tabId = tab.id;
        element.title = tab.title;

        const title = document.createElement('span');
        title.className = 'tab-title';
        title.textContent = tab.title;
        if (tab.isLoading) title.classList.add('loading');

        const close = document.createElement('button');
        close.className = 'close-tab-btn';
        close.type = 'button';
        close.setAttribute('aria-label', `Close ${tab.title}`);
        close.textContent = '×';
        close.addEventListener('click', (event) => {
            event.stopPropagation();
            setSettingsOpen(false);
            window.nocturn.closeTab(tab.id);
        });

        element.append(title, close);
        element.addEventListener('click', () => {
            setSettingsOpen(false);
            window.nocturn.activateTab(tab.id);
        });
        tabStrip.append(element);
    }

    tabStrip.append(newTabButton);
    const activeTab = tabs.find((tab) => tab.id === activeTabId);
    if (activeTab) {
        backButton.disabled = !activeTab.canGoBack;
        forwardButton.disabled = !activeTab.canGoForward;
        refreshButton.classList.toggle('is-loading', activeTab.isLoading);
    }
    if (settingsOpen) {
        urlField.value = 'NOCTURN://Settings';
    } else if (activeTab) {
        urlField.value = activeTab.displayUrl;
    }
}

function updateSelectedTheme(themeId) {
    for (const button of themeOptions.querySelectorAll('.theme-choice')) {
        const selected = button.dataset.theme === themeId;
        button.setAttribute('aria-checked', String(selected));
        button.tabIndex = selected ? 0 : -1;
    }
}

function chooseTheme(themeId) {
    const theme = themes.find((entry) => entry.id === themeId);
    if (!theme) return;
    document.documentElement.dataset.theme = theme.id;
    localStorage.setItem('nocturn-theme', theme.id);
    updateSelectedTheme(theme.id);
    window.nocturn.setTheme(theme.id);
}

function renderThemeOptions() {
    for (const theme of themes) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'theme-choice';
        button.dataset.theme = theme.id;
        button.setAttribute('role', 'radio');
        button.setAttribute('aria-checked', 'false');
        button.tabIndex = -1;

        const preview = document.createElement('span');
        preview.className = 'theme-preview';
        for (let index = 0; index < 4; index += 1) {
            preview.append(document.createElement('span'));
        }

        const name = document.createElement('span');
        name.className = 'theme-choice-name';
        name.textContent = theme.name;
        const note = document.createElement('span');
        note.className = 'theme-choice-note';
        note.textContent = theme.note;
        button.append(preview, name, note);
        button.addEventListener('click', () => chooseTheme(theme.id));
        themeOptions.append(button);
    }

    const storedTheme = localStorage.getItem('nocturn-theme');
    const selectedTheme = themes.some((theme) => theme.id === storedTheme) ? storedTheme : 'nocturn';
    chooseTheme(selectedTheme);
}

function setSettingsOpen(isOpen) {
    settingsOpen = isOpen;
    settingsPage.hidden = !isOpen;
    settingsButton.setAttribute('aria-pressed', String(isOpen));
    window.nocturn.setSettingsOpen(isOpen);
    if (isOpen) {
        urlField.value = 'NOCTURN://Settings';
    } else {
        const activeTab = tabs.find((tab) => tab.id === activeTabId);
        if (activeTab) {
            urlField.value = activeTab.displayUrl;
            backButton.disabled = !activeTab.canGoBack;
            forwardButton.disabled = !activeTab.canGoForward;
            refreshButton.classList.toggle('is-loading', activeTab.isLoading);
        }
    }
}

function navigateActiveTab() {
    if (!activeTabId) return;
    const input = urlField.value;
    if (input.trim().toLowerCase() === 'nocturn://settings') {
        setSettingsOpen(true);
        urlField.blur();
        return;
    }
    setSettingsOpen(false);
    window.nocturn.navigate(activeTabId, input);
    urlField.blur();
}

urlForm.addEventListener('submit', (event) => {
    event.preventDefault();
    navigateActiveTab();
});

urlField.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
        const activeTab = tabs.find((tab) => tab.id === activeTabId);
        if (activeTab) urlField.value = activeTab.displayUrl;
        urlField.blur();
    }
});

newTabButton.addEventListener('click', () => {
    setSettingsOpen(false);
    window.nocturn.newTab('nocturn://newtab');
});
backButton.addEventListener('click', () => {
    setSettingsOpen(false);
    if (activeTabId) window.nocturn.goBack(activeTabId);
});
forwardButton.addEventListener('click', () => {
    setSettingsOpen(false);
    if (activeTabId) window.nocturn.goForward(activeTabId);
});
refreshButton.addEventListener('click', () => {
    setSettingsOpen(false);
    if (activeTabId) window.nocturn.reload(activeTabId);
});
settingsButton.addEventListener('click', () => setSettingsOpen(!settingsOpen));
settingsCloseButton.addEventListener('click', () => setSettingsOpen(false));
for (const button of document.querySelectorAll('.settings-nav')) {
    button.addEventListener('click', () => {
        document.querySelectorAll('.settings-nav').forEach((item) => item.classList.toggle('active', item === button));
        document.querySelectorAll('.settings-section').forEach((section) => {
            section.classList.toggle('active', section.id === button.dataset.section);
        });
    });
}
networkLoginForm.addEventListener('submit', (event) => event.preventDefault());

window.addEventListener('resize', syncContentBounds);
window.nocturn.onTabsChanged(renderTabs);
window.nocturn.onFocusAddress(() => {
    setSettingsOpen(false);
    urlField.focus();
    urlField.select();
});
window.nocturn.onNavigationError(showMessage);
window.nocturn.onOpenRequest((url) => {
    setSettingsOpen(false);
    window.nocturn.newTab(url);
});

window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && settingsOpen) {
        setSettingsOpen(false);
        return;
    }

    if (event.ctrlKey || event.metaKey) {
        if (event.key.toLowerCase() === 'l') {
            event.preventDefault();
            urlField.focus();
            urlField.select();
        } else if (event.key.toLowerCase() === 't') {
            event.preventDefault();
            setSettingsOpen(false);
            window.nocturn.newTab('nocturn://newtab');
        } else if (event.key.toLowerCase() === 'w') {
            event.preventDefault();
            setSettingsOpen(false);
            if (activeTabId) window.nocturn.closeTab(activeTabId);
        } else if (event.key.toLowerCase() === 'r') {
            event.preventDefault();
            setSettingsOpen(false);
            if (activeTabId) window.nocturn.reload(activeTabId);
        }
    }
});

renderThemeOptions();
window.nocturn.getTabs().then(renderTabs).catch((error) => {
    console.error('Could not load browser tabs:', error);
    showMessage('Could not initialize browser tabs.');
});
requestAnimationFrame(syncContentBounds);
