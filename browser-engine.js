const authConfig = window.NOCTURN_AUTH_CONFIG;
let supabase;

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
const networkEmailInput = document.getElementById('network-email');
const networkPasswordInput = document.getElementById('network-password');
const networkProfilePanel = document.getElementById('network-profile');
const networkConnectionState = document.getElementById('network-connection-state');
const networkStatusDot = document.getElementById('network-status-dot');
const networkCardDescription = document.getElementById('network-card-description');
const networkAccountEmail = document.getElementById('network-account-email');
const networkHandleInput = document.getElementById('network-handle');
const networkThemeSelect = document.getElementById('network-theme');
const networkThemeScopeSelect = document.getElementById('network-theme-scope');
const networkScopeHint = document.getElementById('network-scope-hint');
const networkStatus = document.getElementById('network-status');
const networkSignInButton = document.getElementById('network-sign-in');
const networkSignUpButton = document.getElementById('network-sign-up');
const networkSaveButton = document.getElementById('network-save-profile');
const networkSignOutButton = document.getElementById('network-sign-out');

let activeTabId = null;
let tabs = [];
let statusTimeout;
let settingsOpen = false;
let networkUser = null;
let networkProfileTheme = 'void_purple';
let networkThemeScope = 'global';
let networkBusy = false;
let networkSyncGeneration = 0;
const themeScopeKey = `nocturn_theme_scope_${authConfig.appId}`;
const localThemeKey = `nocturn_local_theme_${authConfig.appId}`;

const themes = [
    { id: 'nocturn', name: 'NOCTURN', note: 'Black & violet' },
    { id: 'abyss', name: 'Abyss', note: 'Midnight blue' },
    { id: 'ocean', name: 'Ocean', note: 'Deep teal' },
    { id: 'forest', name: 'Forest', note: 'Evergreen' },
    { id: 'rose', name: 'Rose', note: 'Dark berry' },
    { id: 'light', name: 'Light', note: 'Soft daylight' },
    { id: 'void_purple', name: 'Void Purple', note: 'Network preset' },
    { id: 'cosmic_garou', name: 'Cosmic Garou', note: 'Network preset' },
    { id: 'gear5_luffy', name: 'Gear 5 Luffy', note: 'Network preset' },
    { id: 'zoro', name: 'Zoro', note: 'Network preset' }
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

function applyTheme(themeId, persistLocal = false) {
    const theme = themes.find((entry) => entry.id === themeId);
    if (!theme) return;
    document.documentElement.dataset.theme = theme.id;
    if (persistLocal) localStorage.setItem('nocturn-theme', theme.id);
    updateSelectedTheme(theme.id);
    window.nocturn.setTheme(theme.id);
}

function chooseTheme(themeId) {
    applyTheme(themeId, true);
    if (networkUser && networkThemeScope === 'app') {
        localStorage.setItem(localThemeKey, themeId);
    }
    if (['void_purple', 'cosmic_garou', 'gear5_luffy', 'zoro'].includes(themeId)) {
        networkProfileTheme = themeId;
        networkThemeSelect.value = themeId;
    }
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

function setNetworkStatus(message, kind = 'info') {
    networkStatus.textContent = message;
    networkStatus.dataset.kind = kind;
    networkStatus.hidden = !message;
}

function updateNetworkScopeHint(scope) {
    networkScopeHint.textContent = scope === 'app'
        ? 'Keeps this theme local to NOCTURN Browser without changing your shared profile.'
        : 'Updates your theme across NOCTURN apps.';
}

function setNetworkBusy(isBusy) {
    networkBusy = isBusy;
    for (const button of [networkSignInButton, networkSignUpButton, networkSaveButton, networkSignOutButton]) {
        button.disabled = isBusy;
    }
}

function normalizeNetworkHandle(raw) {
    return String(raw ?? '').trim().toLowerCase().replace(/^@+/, '').replace(/[^a-z0-9_]/g, '').slice(0, 24);
}

function formatNetworkProfileError(error, handle) {
    const message = (error?.message || '').toLowerCase();
    if (error?.code === '23505' || message.includes('duplicate key') || message.includes('profiles_handle_key')) {
        return handle ? `@${handle} is already claimed. Try another handle.` : 'That handle is already claimed. Try another one.';
    }
    if (error?.code === '22P02' || message.includes('invalid input')) {
        return 'Handle format is invalid. Use letters, numbers, or underscores.';
    }
    if (error?.code === '42501' || message.includes('row-level security')) {
        return 'Permission denied while updating your profile. Check the profile access policies.';
    }
    return "Couldn't save your profile right now. Please try again.";
}

async function syncNetworkSession(session) {
    const syncGeneration = ++networkSyncGeneration;
    const user = session?.user || null;
    networkUser = user;
    const signedIn = Boolean(user);
    networkLoginForm.hidden = signedIn;
    networkProfilePanel.hidden = !signedIn;
    networkConnectionState.textContent = signedIn ? 'CONNECTED' : 'NOT CONNECTED';
    networkStatusDot.style.backgroundColor = signedIn ? '#42c98b' : '';
    networkCardDescription.textContent = signedIn
        ? `Signed in as ${user.email || 'your NOCTURN account'}.`
        : 'Sign in or create a NOCTURN Network account to sync your handle and theme.';

    if (!networkUser) {
        const storedTheme = localStorage.getItem('nocturn-theme');
        const theme = themes.some((entry) => entry.id === storedTheme) ? storedTheme : 'nocturn';
        if (syncGeneration !== networkSyncGeneration) return;
        applyTheme(theme);
        return;
    }

    try {
        let { data: profile, error } = await supabase
            .from('profiles')
            .select('handle, theme_preset')
            .eq('id', user.id)
            .maybeSingle();
        if (error) throw error;

        if (!profile) {
            const result = await supabase
                .from('profiles')
                .upsert({ id: user.id, theme_preset: 'void_purple' })
                .select('handle, theme_preset')
                .single();
            if (result.error) throw result.error;
            profile = result.data;
        }

        const validProfileTheme = ['void_purple', 'cosmic_garou', 'gear5_luffy', 'zoro'].includes(profile.theme_preset)
            ? profile.theme_preset
            : 'void_purple';
        const scope = localStorage.getItem(themeScopeKey) === 'app' ? 'app' : 'global';
        const storedLocalTheme = localStorage.getItem(localThemeKey);
        const localTheme = themes.some((entry) => entry.id === storedLocalTheme) ? storedLocalTheme : null;

        if (syncGeneration !== networkSyncGeneration) return;
        networkProfileTheme = validProfileTheme;
        networkThemeScope = scope;
        networkHandleInput.value = profile.handle || '';
        networkAccountEmail.textContent = user.email || '';
        networkThemeSelect.value = validProfileTheme;
        networkThemeScopeSelect.value = scope;
        updateNetworkScopeHint(scope);
        applyTheme(scope === 'app' && localTheme ? localTheme : validProfileTheme);
    } catch (error) {
        console.error('Could not sync the NOCTURN Network profile:', error);
        if (syncGeneration === networkSyncGeneration) {
            setNetworkStatus('Could not load your NOCTURN Network profile.', 'error');
        }
    }
}

async function authenticateNetwork(action) {
    if (!supabase) {
        setNetworkStatus('NOCTURN Network is still connecting. Try again shortly.', 'info');
        return;
    }
    const email = networkEmailInput.value.trim();
    const password = networkPasswordInput.value;
    if (!email || !password) {
        setNetworkStatus('Enter your email and password to continue.', 'error');
        return;
    }

    setNetworkBusy(true);
    setNetworkStatus('');
    try {
        const result = action === 'sign-up'
            ? await supabase.auth.signUp({ email, password })
            : await supabase.auth.signInWithPassword({ email, password });
        if (result.error) {
            console.error(`NOCTURN Network ${action} failed:`, result.error);
            setNetworkStatus(action === 'sign-up'
                ? 'Could not create the account. Check the email and password requirements, then try again.'
                : 'Sign-in failed. Check your email and password, then try again.', 'error');
        } else if (action === 'sign-up' && !result.data.session) {
            networkPasswordInput.value = '';
            setNetworkStatus('Account created. Check your email to confirm the account, then sign in.', 'success');
        } else {
            networkPasswordInput.value = '';
            setNetworkStatus(action === 'sign-up' ? 'Account created and signed in.' : 'Signed in.', 'success');
        }
    } catch (error) {
        console.error(`NOCTURN Network ${action} failed:`, error);
        setNetworkStatus('NOCTURN Network is unavailable right now. Try again shortly.', 'error');
    } finally {
        setNetworkBusy(false);
    }
}

async function saveNetworkProfile() {
    if (!networkUser) return;
    const handle = normalizeNetworkHandle(networkHandleInput.value);
    networkHandleInput.value = handle;
    networkThemeScope = networkThemeScopeSelect.value === 'app' ? 'app' : 'global';
    networkProfileTheme = networkThemeSelect.value;
    updateNetworkScopeHint(networkThemeScope);
    setNetworkBusy(true);
    setNetworkStatus('Saving profile…');

    const profile = {
        id: networkUser.id,
        handle: handle || null,
        updated_at: new Date().toISOString()
    };
    if (networkThemeScope === 'global') profile.theme_preset = networkProfileTheme;

    try {
        const { error } = await supabase.from('profiles').upsert(profile);
        if (error) {
            console.error('Could not save the NOCTURN Network profile:', error);
            setNetworkStatus(formatNetworkProfileError(error, handle), 'error');
            return;
        }

        localStorage.setItem(themeScopeKey, networkThemeScope);
        if (networkThemeScope === 'app') {
            localStorage.setItem(localThemeKey, networkProfileTheme);
            applyTheme(networkProfileTheme, true);
        } else {
            localStorage.removeItem(localThemeKey);
            applyTheme(networkProfileTheme);
        }
        setNetworkStatus(networkThemeScope === 'app'
            ? `Saved @${handle || 'profile'} and kept ${networkProfileTheme} on this app.`
            : `Saved @${handle || 'profile'} and synced ${networkProfileTheme} across NOCTURN apps.`, 'success');
    } catch (error) {
        console.error('Could not save NOCTURN Network preferences:', error);
        setNetworkStatus('Could not save your profile preferences on this device.', 'error');
    } finally {
        setNetworkBusy(false);
    }
}

async function signOutNetwork() {
    if (!supabase) return;
    setNetworkBusy(true);
    try {
        const { error } = await supabase.auth.signOut();
        if (error) throw error;
        setNetworkStatus('Signed out.');
    } catch (error) {
        console.error('Could not sign out of NOCTURN Network:', error);
        setNetworkStatus('Could not sign out right now. Try again.', 'error');
    } finally {
        setNetworkBusy(false);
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
networkLoginForm.addEventListener('submit', (event) => {
    event.preventDefault();
    authenticateNetwork(event.submitter?.id === 'network-sign-up' ? 'sign-up' : 'sign-in');
});
networkThemeSelect.addEventListener('change', () => {
    networkProfileTheme = networkThemeSelect.value;
    applyTheme(networkProfileTheme);
});
networkThemeScopeSelect.addEventListener('change', () => {
    networkThemeScope = networkThemeScopeSelect.value === 'app' ? 'app' : 'global';
    updateNetworkScopeHint(networkThemeScope);
    if (networkThemeScope === 'app') {
        const storedLocalTheme = localStorage.getItem(localThemeKey);
        const localTheme = themes.some((entry) => entry.id === storedLocalTheme) ? storedLocalTheme : null;
        if (localTheme) applyTheme(localTheme);
    } else {
        applyTheme(networkProfileTheme);
    }
});
networkSaveButton.addEventListener('click', saveNetworkProfile);
networkSignOutButton.addEventListener('click', signOutNetwork);
updateNetworkScopeHint('global');
import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm').then(({ createClient }) => {
    supabase = createClient(authConfig.supabaseUrl, authConfig.publishableKey, {
        auth: { autoRefreshToken: true, persistSession: true, detectSessionInUrl: false }
    });
    supabase.auth.onAuthStateChange((_event, session) => {
        setTimeout(() => {
            syncNetworkSession(session).catch((error) => {
                console.error('Could not update NOCTURN Network sign-in state:', error);
            });
        }, 0);
    });
    return supabase.auth.getSession();
}).then(({ data, error }) => {
    if (error) throw error;
    return syncNetworkSession(data.session);
}).catch((error) => {
    console.error('Could not initialize NOCTURN Network sign-in:', error);
    setNetworkStatus('NOCTURN Network could not connect. Check your internet connection and try again.', 'error');
});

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
