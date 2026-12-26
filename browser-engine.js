const urlField = document.getElementById('url-field');
const tabStrip = document.getElementById('tab-strip');
const newTabButton = document.getElementById('new-tab-btn');
const backButton = document.getElementById('back-btn');
const forwardButton = document.getElementById('forward-btn');
const refreshButton = document.getElementById('refresh-btn');
const urlForm = document.getElementById('url-form');
const content = document.getElementById('browser-content');
const statusMessage = document.getElementById('status-message');

let activeTabId = null;
let tabs = [];
let statusTimeout;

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
            window.nocturn.closeTab(tab.id);
        });

        element.append(title, close);
        element.addEventListener('click', () => window.nocturn.activateTab(tab.id));
        tabStrip.append(element);
    }

    tabStrip.append(newTabButton);
    const activeTab = tabs.find((tab) => tab.id === activeTabId);
    if (activeTab) {
        urlField.value = activeTab.displayUrl;
        backButton.disabled = !activeTab.canGoBack;
        forwardButton.disabled = !activeTab.canGoForward;
        refreshButton.classList.toggle('is-loading', activeTab.isLoading);
    }
}

function navigateActiveTab() {
    if (!activeTabId) return;
    window.nocturn.navigate(activeTabId, urlField.value);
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

newTabButton.addEventListener('click', () => window.nocturn.newTab('nocturn://newtab'));
backButton.addEventListener('click', () => activeTabId && window.nocturn.goBack(activeTabId));
forwardButton.addEventListener('click', () => activeTabId && window.nocturn.goForward(activeTabId));
refreshButton.addEventListener('click', () => activeTabId && window.nocturn.reload(activeTabId));

window.addEventListener('resize', syncContentBounds);
window.nocturn.onTabsChanged(renderTabs);
window.nocturn.onFocusAddress(() => {
    urlField.focus();
    urlField.select();
});
window.nocturn.onNavigationError(showMessage);
window.nocturn.onOpenRequest((url) => window.nocturn.newTab(url));

window.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey) {
        if (event.key.toLowerCase() === 'l') {
            event.preventDefault();
            urlField.focus();
            urlField.select();
        } else if (event.key.toLowerCase() === 't') {
            event.preventDefault();
            window.nocturn.newTab('nocturn://newtab');
        } else if (event.key.toLowerCase() === 'w') {
            event.preventDefault();
            if (activeTabId) window.nocturn.closeTab(activeTabId);
        } else if (event.key.toLowerCase() === 'r') {
            event.preventDefault();
            if (activeTabId) window.nocturn.reload(activeTabId);
        }
    }
});

window.nocturn.getTabs().then(renderTabs).catch((error) => {
    console.error('Could not load browser tabs:', error);
    showMessage('Could not initialize browser tabs.');
});
requestAnimationFrame(syncContentBounds);
