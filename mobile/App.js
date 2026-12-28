import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BackHandler,
  Keyboard,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions
} from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import {
  formatProfileError,
  LOCAL_THEME_KEY,
  normalizeHandle,
  PROFILE_THEMES,
  supabase,
  THEME_SCOPE_KEY
} from './network-auth';

const INTERNAL_ORIGIN = 'https://nocturn.invalid/';
const THEME_STORAGE_KEY = 'nocturn-mobile-theme';

const THEMES = {
  nocturn: {
    name: 'NOCTURN',
    subtitle: 'Black & violet',
    background: '#0b0b0e',
    header: '#111116',
    surface: '#17151d',
    field: '#1a1a22',
    border: '#302736',
    text: '#e2e8f0',
    muted: '#a4a4b3',
    accent: '#a855f7',
    accentSoft: '#352149',
    dark: true
  },
  abyss: {
    name: 'Abyss',
    subtitle: 'Midnight blue',
    background: '#05070b',
    header: '#090d15',
    surface: '#0d1420',
    field: '#0d1522',
    border: '#263a55',
    text: '#e5efff',
    muted: '#9eacc2',
    accent: '#63a8ff',
    accentSoft: '#142b48',
    dark: true
  },
  ocean: {
    name: 'Ocean',
    subtitle: 'Deep teal',
    background: '#071014',
    header: '#0d1b20',
    surface: '#102126',
    field: '#14282d',
    border: '#285056',
    text: '#e0f4f2',
    muted: '#9bb9b8',
    accent: '#53d6c6',
    accentSoft: '#153c3e',
    dark: true
  },
  forest: {
    name: 'Forest',
    subtitle: 'Evergreen',
    background: '#0a100c',
    header: '#111a13',
    surface: '#141f17',
    field: '#18251b',
    border: '#334b37',
    text: '#e7f2e7',
    muted: '#a8b8a8',
    accent: '#8bd17c',
    accentSoft: '#243b28',
    dark: true
  },
  rose: {
    name: 'Rose',
    subtitle: 'Dark berry',
    background: '#140c12',
    header: '#1b1119',
    surface: '#20151e',
    field: '#281a26',
    border: '#50364a',
    text: '#faeaf3',
    muted: '#c4a8b9',
    accent: '#ef82c1',
    accentSoft: '#482541',
    dark: true
  },
  light: {
    name: 'Light',
    subtitle: 'Soft daylight',
    background: '#f3f4f8',
    header: '#ffffff',
    surface: '#ffffff',
    field: '#f5f5f9',
    border: '#d5d6e0',
    text: '#20212b',
    muted: '#686a79',
    accent: '#7540c9',
    accentSoft: '#eee6fb',
    dark: false
  },
  void_purple: {
    name: 'Void Purple',
    subtitle: 'Network preset',
    background: '#05020a',
    header: '#0f0819',
    surface: '#160d22',
    field: '#10091a',
    border: '#49305f',
    text: '#e0e1dd',
    muted: '#aaa6b4',
    accent: '#7b2cbf',
    accentSoft: '#32194a',
    dark: true
  },
  cosmic_garou: {
    name: 'Cosmic Garou',
    subtitle: 'Network preset',
    background: '#050611',
    header: '#111633',
    surface: '#171c3a',
    field: '#0d1026',
    border: '#493b74',
    text: '#f1f5ff',
    muted: '#aaa9c4',
    accent: '#5bc0eb',
    accentSoft: '#2a315c',
    dark: true
  },
  gear5_luffy: {
    name: 'Gear 5 Luffy',
    subtitle: 'Network preset',
    background: '#121117',
    header: '#241e30',
    surface: '#2b2438',
    field: '#1b1723',
    border: '#65566e',
    text: '#fffdf7',
    muted: '#c4bfcb',
    accent: '#f4f1de',
    accentSoft: '#51485a',
    dark: true
  },
  zoro: {
    name: 'Zoro',
    subtitle: 'Network preset',
    background: '#040a07',
    header: '#0b1d14',
    surface: '#11271c',
    field: '#09150f',
    border: '#285146',
    text: '#e2f5ec',
    muted: '#9bb9ad',
    accent: '#2ec4b6',
    accentSoft: '#17433d',
    dark: true
  }
};

const NEW_TAB_STYLE = `
  *{box-sizing:border-box}
  :root{color-scheme:dark;--bg:#0b0b0e;--text:#e2e8f0;--muted:#a7a3b1;--accent:#bd86ff;--panel:#17151d;--border:#2c2635;--mark:#39264e}
  :root[data-theme="abyss"]{--bg:#05070b;--text:#e5efff;--muted:#a1afc5;--accent:#77b5ff;--panel:#0d1420;--border:#263a55;--mark:#142b48}
  :root[data-theme="ocean"]{--bg:#071014;--text:#e0f4f2;--muted:#9bb9b8;--accent:#65e0d0;--panel:#102126;--border:#285056;--mark:#153c3e}
  :root[data-theme="forest"]{--bg:#0a100c;--text:#e7f2e7;--muted:#a8b8a8;--accent:#a0e492;--panel:#141f17;--border:#334b37;--mark:#243b28}
  :root[data-theme="rose"]{--bg:#140c12;--text:#faeaf3;--muted:#c4a8b9;--accent:#f49bcd;--panel:#20151e;--border:#50364a;--mark:#482541}
  :root[data-theme="light"]{color-scheme:light;--bg:#f3f4f8;--text:#20212b;--muted:#686a79;--accent:#7540c9;--panel:#fff;--border:#d5d6e0;--mark:#eee6fb}
  :root[data-theme="void_purple"]{--bg:#05020a;--text:#e0e1dd;--muted:#aaa6b4;--accent:#7b2cbf;--panel:#160d22;--border:#49305f;--mark:#32194a}
  :root[data-theme="cosmic_garou"]{--bg:#050611;--text:#f1f5ff;--muted:#aaa9c4;--accent:#5bc0eb;--panel:#171c3a;--border:#493b74;--mark:#2a315c}
  :root[data-theme="gear5_luffy"]{--bg:#121117;--text:#fffdf7;--muted:#c4bfcb;--accent:#f4f1de;--panel:#2b2438;--border:#65566e;--mark:#51485a}
  :root[data-theme="zoro"]{--bg:#040a07;--text:#e2f5ec;--muted:#9bb9ad;--accent:#2ec4b6;--panel:#11271c;--border:#285146;--mark:#17433d}
  html,body{min-height:100%;margin:0}
  body{display:grid;min-height:100vh;place-items:center;padding:24px;color:var(--text);background:radial-gradient(ellipse at 50% 40%,color-mix(in srgb,var(--accent) 15%,var(--bg)),var(--bg) 70%);font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
  main{width:min(600px,100%);text-align:center}
  .eyebrow{color:var(--accent);font-size:11px;font-weight:700;letter-spacing:3px}
  h1{margin:18px 0 10px;font-size:clamp(34px,8vw,54px);letter-spacing:-1.5px}
  h1 span{color:var(--accent)}
  p{margin:0;color:var(--muted);font-size:14px}
  nav{display:flex;justify-content:center;gap:10px;margin-top:32px}
  a{display:grid;justify-items:center;gap:8px;width:96px;padding:14px 8px;color:var(--text);background:var(--panel);border:1px solid var(--border);border-radius:13px;text-decoration:none;font-size:12px}
  a b{display:grid;place-items:center;width:32px;height:32px;color:var(--accent);background:var(--mark);border-radius:10px;font-size:14px}
  footer{margin-top:42px;color:var(--muted);font-size:10px}
  @media(max-width:350px){nav{gap:6px}a{width:88px;padding:12px 5px}}
`;

function internalPageSource(page) {
  const homepage = page === 'home';
  const title = homepage ? 'NOCTURN Home' : 'New Tab - NOCTURN';
  const heading = homepage ? 'Welcome to <span>NOCTURN.</span>' : 'Find your next <span>horizon.</span>';
  const message = homepage
    ? 'A quieter way through the web.'
    : 'Search the web or enter an address above.';

  return {
    html: `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title}</title><style>${NEW_TAB_STYLE}</style></head><body><main><div class="eyebrow">YOUR SPACE, YOUR PACE</div><h1>${heading}</h1><p>${message}</p><nav><a href="https://github.com"><b>GH</b>GitHub</a><a href="https://youtube.com"><b>▶</b>YouTube</a><a href="https://discord.com"><b>◉</b>Discord</a></nav><footer>NOCTURN &nbsp;•&nbsp; Browse in your own rhythm</footer></main></body></html>`,
    baseUrl: INTERNAL_ORIGIN
  };
}

function resolveAddress(input) {
  const value = String(input ?? '').trim();
  if (!value) return null;

  const route = value.toLowerCase();
  if (route === 'nocturn://homepage') {
    return { url: 'nocturn://homepage', title: 'NOCTURN Home', kind: 'home', source: internalPageSource('home') };
  }
  if (route === 'nocturn://newtab') {
    return { url: 'nocturn://newtab', title: 'New Tab', kind: 'newtab', source: internalPageSource('newtab') };
  }
  if (route === 'nocturn://settings') {
    return { kind: 'settings' };
  }
  if (/^(mailto|tel):/i.test(value)) {
    return { kind: 'external', url: value };
  }

  let target = value;
  const bareHost = /^(localhost|[\w-]+(?:\.[\w-]+)+|\d{1,3}(?:\.\d{1,3}){3})(:\d+)?(\/.*)?$/i.test(target);
  if (bareHost || !/^[a-zA-Z][a-zA-Z\d+.-]*:/.test(target)) {
    target = /\s/.test(target) || !bareHost
      ? `https://www.google.com/search?q=${encodeURIComponent(target)}`
      : `https://${target}`;
  }

  try {
    const url = new URL(target);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    return { url: url.href, title: url.hostname || 'Web page', kind: 'web', source: { uri: url.href } };
  } catch {
    return null;
  }
}

function createTab(destination) {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    url: destination.url,
    title: destination.title,
    kind: destination.kind,
    internalUrl: destination.kind === 'web' ? null : destination.url,
    internalKind: destination.kind === 'web' ? null : destination.kind,
    source: destination.source,
    canGoBack: false,
    canGoForward: false,
    loading: false
  };
}

function BrowserApp() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [themeId, setThemeId] = useState('nocturn');
  const [tabs, setTabs] = useState(() => [createTab(resolveAddress('nocturn://homepage'))]);
  const [activeTabId, setActiveTabId] = useState(() => tabs[0]?.id);
  const [address, setAddress] = useState('NOCTURN://HomePage');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [networkUser, setNetworkUser] = useState(null);
  const [networkEmail, setNetworkEmail] = useState('');
  const [networkPassword, setNetworkPassword] = useState('');
  const [networkHandle, setNetworkHandle] = useState('');
  const [profileTheme, setProfileTheme] = useState('void_purple');
  const [themeScope, setThemeScope] = useState('global');
  const [networkBusy, setNetworkBusy] = useState(false);
  const [networkStatus, setNetworkStatus] = useState('');
  const [networkStatusKind, setNetworkStatusKind] = useState('info');
  const webViews = useRef(new Map());
  const networkSyncGeneration = useRef(0);
  const activeTab = tabs.find((tab) => tab.id === activeTabId);
  const palette = THEMES[themeId] || THEMES.nocturn;
  const compact = width < 380;

  const closeTab = useCallback((id) => {
    const currentIndex = tabs.findIndex((tab) => tab.id === id);
    if (currentIndex < 0) return;
    const remaining = tabs.filter((tab) => tab.id !== id);
    webViews.current.delete(id);
    if (remaining.length === 0) {
      const tab = createTab(resolveAddress('nocturn://newtab'));
      setTabs([tab]);
      setActiveTabId(tab.id);
      setAddress(tab.url);
    } else {
      setTabs(remaining);
      if (id === activeTabId) {
        const nextTab = remaining[Math.min(currentIndex, remaining.length - 1)];
        setActiveTabId(nextTab.id);
        setAddress(nextTab.url);
      }
    }
  }, [activeTabId, tabs]);

  useEffect(() => {
    AsyncStorage.getItem(THEME_STORAGE_KEY).then((savedTheme) => {
      if (savedTheme && THEMES[savedTheme]) setThemeId(savedTheme);
    }).catch((error) => {
      console.error('Could not read the saved mobile theme:', error);
      setMessage('Could not load your saved theme.');
    });
  }, []);

  useEffect(() => {
    let active = true;

    async function syncNetworkSession(session) {
      if (!active) return;
      const syncGeneration = ++networkSyncGeneration.current;
      const user = session?.user || null;
      setNetworkUser(user);
      if (!user) {
        setNetworkHandle('');
        const savedTheme = await AsyncStorage.getItem(THEME_STORAGE_KEY).catch((error) => {
          console.error('Could not read the saved mobile theme:', error);
          return null;
        });
        if (active && syncGeneration === networkSyncGeneration.current && savedTheme && THEMES[savedTheme]) {
          setThemeId(savedTheme);
        }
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

        const [storedScope, storedLocalTheme] = await AsyncStorage.multiGet([
          THEME_SCOPE_KEY,
          LOCAL_THEME_KEY
        ]);
        const scope = storedScope[1] === 'app' ? 'app' : 'global';
        const globalTheme = PROFILE_THEMES.some((theme) => theme.id === profile.theme_preset)
          ? profile.theme_preset
          : 'void_purple';
        const localTheme = THEMES[storedLocalTheme[1]] ? storedLocalTheme[1] : null;

        if (!active || syncGeneration !== networkSyncGeneration.current) return;
        setThemeScope(scope);
        setProfileTheme(globalTheme);
        setNetworkHandle(profile.handle || '');
        setThemeId(scope === 'app' && localTheme ? localTheme : globalTheme);
      } catch (error) {
        console.error('Could not sync the NOCTURN Network profile:', error);
        if (active && syncGeneration === networkSyncGeneration.current) {
          setNetworkStatus('Could not load your NOCTURN Network profile.');
          setNetworkStatusKind('error');
        }
      }
    }

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setTimeout(() => {
        syncNetworkSession(session).catch((error) => {
          console.error('Could not update NOCTURN Network sign-in state:', error);
        });
      }, 0);
    });
    supabase.auth.getSession().then(({ data, error }) => {
      if (error) throw error;
      return syncNetworkSession(data.session);
    }).catch((error) => {
      console.error('Could not restore NOCTURN Network sign-in:', error);
      if (active) {
        setNetworkStatus('Could not restore your NOCTURN Network sign-in.');
        setNetworkStatusKind('error');
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!message) return undefined;
    const timeout = setTimeout(() => setMessage(''), 3500);
    return () => clearTimeout(timeout);
  }, [message]);

  useEffect(() => {
    if (Platform.OS !== 'android') return undefined;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (settingsOpen) {
        setSettingsOpen(false);
        if (activeTab) setAddress(activeTab.url);
        return true;
      }
      if (activeTab?.canGoBack) {
        webViews.current.get(activeTabId)?.goBack();
        return true;
      }
      if (tabs.length > 1) {
        closeTab(activeTabId);
        return true;
      }
      return false;
    });
    return () => subscription.remove();
  }, [activeTab, activeTabId, closeTab, settingsOpen, tabs]);

  useEffect(() => {
    for (const tab of tabs) {
      if (tab.kind !== 'web') {
        webViews.current.get(tab.id)?.injectJavaScript(
          `document.documentElement.dataset.theme=${JSON.stringify(themeId)};true;`
        );
      }
    }
  }, [themeId, tabs]);

  function updateTab(id, changes) {
    setTabs((current) => current.map((tab) => tab.id === id ? { ...tab, ...changes } : tab));
  }

  function selectTab(tab) {
    setActiveTabId(tab.id);
    setAddress(tab.url);
    setSettingsOpen(false);
    Keyboard.dismiss();
  }

  function closeSettings() {
    setSettingsOpen(false);
    if (activeTab) setAddress(activeTab.url);
  }

  function addTab(input = 'nocturn://newtab') {
    const destination = resolveAddress(input);
    if (!destination) {
      setMessage('Enter a valid HTTP or HTTPS address, or a search term.');
      return;
    }
    if (destination.kind === 'settings') {
      setSettingsOpen(true);
      return;
    }
    if (destination.kind === 'external') {
      Linking.openURL(destination.url).catch((error) => {
        console.error('Could not open external link:', error);
        setMessage('Could not open that link.');
      });
      return;
    }
    const tab = createTab(destination);
    setTabs((current) => [...current, tab]);
    setActiveTabId(tab.id);
    setAddress(tab.url);
    setSettingsOpen(false);
  }

  function navigate(input = address) {
    const destination = resolveAddress(input);
    if (!destination) {
      setMessage('Enter a valid HTTP or HTTPS address, or a search term.');
      return;
    }
    if (destination.kind === 'settings') {
      setSettingsOpen(true);
      setAddress('NOCTURN://Settings');
      Keyboard.dismiss();
      return;
    }
    if (destination.kind === 'external') {
      Linking.openURL(destination.url).catch((error) => {
        console.error('Could not open external link:', error);
        setMessage('Could not open that link.');
      });
      return;
    }

    updateTab(activeTabId, {
      url: destination.url,
      title: destination.title,
      kind: destination.kind,
      source: destination.source,
      canGoBack: false,
      canGoForward: false,
      ...(destination.kind === 'web'
        ? {}
        : { internalUrl: destination.url, internalKind: destination.kind })
    });
    setAddress(destination.url);
    setSettingsOpen(false);
    Keyboard.dismiss();
  }

  function onShouldStartLoad(url) {
    if (url === 'about:blank' || url.startsWith(INTERNAL_ORIGIN)) return true;
    let parsed;
    try {
      parsed = new URL(url);
    } catch {
      return false;
    }
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') return true;
    if (parsed.protocol === 'mailto:' || parsed.protocol === 'tel:') {
      Linking.openURL(url).catch((error) => {
        console.error('Could not open external link:', error);
        setMessage('Could not open that link.');
      });
    }
    return false;
  }

  function chooseTheme(nextTheme) {
    if (!THEMES[nextTheme]) return;
    setThemeId(nextTheme);
    AsyncStorage.setItem(THEME_STORAGE_KEY, nextTheme).catch((error) => {
      console.error('Could not save the mobile theme:', error);
      setMessage('Could not save your theme on this device.');
    });
    if (networkUser && themeScope === 'app') {
      AsyncStorage.setItem(LOCAL_THEME_KEY, nextTheme).catch((error) => {
        console.error('Could not save the NOCTURN Network app theme:', error);
        setNetworkStatus('Could not save your app-only theme.');
        setNetworkStatusKind('error');
      });
    }
    if (PROFILE_THEMES.some((theme) => theme.id === nextTheme)) {
      setProfileTheme(nextTheme);
    }
  }

  function chooseProfileTheme(nextTheme) {
    if (!PROFILE_THEMES.some((theme) => theme.id === nextTheme)) return;
    setProfileTheme(nextTheme);
    setThemeId(nextTheme);
  }

  async function authenticateNetwork(action) {
    if (!networkEmail.trim() || !networkPassword) {
      setNetworkStatus('Enter your email and password to continue.');
      setNetworkStatusKind('error');
      return;
    }

    setNetworkBusy(true);
    setNetworkStatus('');
    try {
      const result = action === 'sign-up'
        ? await supabase.auth.signUp({ email: networkEmail.trim(), password: networkPassword })
        : await supabase.auth.signInWithPassword({ email: networkEmail.trim(), password: networkPassword });
      if (result.error) {
        console.error(`NOCTURN Network ${action} failed:`, result.error);
        setNetworkStatus(action === 'sign-up'
          ? 'Could not create the account. Check the email and password requirements, then try again.'
          : 'Sign-in failed. Check your email and password, then try again.');
        setNetworkStatusKind('error');
      } else if (action === 'sign-up' && !result.data.session) {
        setNetworkPassword('');
        setNetworkStatus('Account created. Check your email to confirm the account, then sign in.');
        setNetworkStatusKind('success');
      } else {
        setNetworkPassword('');
        setNetworkStatus(action === 'sign-up' ? 'Account created and signed in.' : 'Signed in.');
        setNetworkStatusKind('success');
      }
    } catch (error) {
      console.error(`NOCTURN Network ${action} failed:`, error);
      setNetworkStatus('NOCTURN Network is unavailable right now. Try again shortly.');
      setNetworkStatusKind('error');
    } finally {
      setNetworkBusy(false);
    }
  }

  async function saveNetworkProfile() {
    if (!networkUser) return;
    const cleanHandle = normalizeHandle(networkHandle);
    setNetworkHandle(cleanHandle);
    setNetworkBusy(true);
    setNetworkStatus('Saving profile…');
    setNetworkStatusKind('info');

    const profile = {
      id: networkUser.id,
      handle: cleanHandle || null,
      updated_at: new Date().toISOString()
    };
    if (themeScope === 'global') profile.theme_preset = profileTheme;

    try {
      const { error } = await supabase.from('profiles').upsert(profile);
      if (error) {
        console.error('Could not save the NOCTURN Network profile:', error);
        setNetworkStatus(formatProfileError(error, cleanHandle));
        setNetworkStatusKind('error');
        return;
      }

      await AsyncStorage.setItem(THEME_SCOPE_KEY, themeScope);
      if (themeScope === 'app') {
        await AsyncStorage.setItem(LOCAL_THEME_KEY, profileTheme);
        setThemeId(profileTheme);
      } else {
        await AsyncStorage.removeItem(LOCAL_THEME_KEY);
        setThemeId(profileTheme);
      }
      setNetworkStatus(themeScope === 'app'
        ? `Saved @${cleanHandle || 'profile'} and kept ${profileTheme} on this app.`
        : `Saved @${cleanHandle || 'profile'} and synced ${profileTheme} across NOCTURN apps.`);
      setNetworkStatusKind('success');
    } catch (error) {
      console.error('Could not save NOCTURN Network preferences:', error);
      setNetworkStatus('Could not save your profile preferences on this device.');
      setNetworkStatusKind('error');
    } finally {
      setNetworkBusy(false);
    }
  }

  async function signOutNetwork() {
    setNetworkBusy(true);
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      setNetworkPassword('');
      setNetworkStatus('Signed out.');
      setNetworkStatusKind('info');
    } catch (error) {
      console.error('Could not sign out of NOCTURN Network:', error);
      setNetworkStatus('Could not sign out right now. Try again.');
      setNetworkStatusKind('error');
    } finally {
      setNetworkBusy(false);
    }
  }

  const themeStyles = {
    backgroundColor: palette.background,
    paddingTop: insets.top,
    paddingBottom: Math.max(insets.bottom, 8)
  };

  return (
    <View style={[styles.root, themeStyles]}>
      <StatusBar style={palette.dark ? 'light' : 'dark'} backgroundColor={palette.header} />
      <View style={[styles.header, { backgroundColor: palette.header, borderBottomColor: palette.border }]}>
        <View style={styles.brandRow}>
          <View style={[styles.logo, { backgroundColor: palette.accentSoft, borderColor: palette.border }]}>
            <Text style={[styles.logoText, { color: palette.accent }]}>N</Text>
          </View>
          <View style={styles.brandText}>
            <Text style={[styles.brandTitle, { color: palette.text }]}>NOCTURN</Text>
            <Text style={[styles.brandSubtitle, { color: palette.muted }]}>MOBILE BROWSER</Text>
          </View>
          <Pressable
            accessibilityLabel="Open settings"
            accessibilityRole="button"
            onPress={() => setSettingsOpen(true)}
            style={[styles.settingsButton, { backgroundColor: palette.surface }]}
          >
            <Text style={[styles.settingsGlyph, { color: palette.accent }]}>⚙</Text>
          </Pressable>
        </View>
        <View style={styles.tabsRow}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabList}>
            {tabs.map((tab) => (
              <Pressable
                key={tab.id}
                accessibilityRole="tab"
                accessibilityState={{ selected: tab.id === activeTabId }}
                onPress={() => selectTab(tab)}
                style={[
                  styles.tab,
                  {
                    backgroundColor: tab.id === activeTabId ? palette.accentSoft : palette.surface,
                    borderColor: tab.id === activeTabId ? palette.accent : palette.border
                  }
                ]}
              >
                <Text numberOfLines={1} style={[styles.tabTitle, { color: tab.id === activeTabId ? palette.text : palette.muted }]}>
                  {tab.loading ? '◌ ' : ''}{tab.title}
                </Text>
                <Pressable
                  accessibilityLabel={`Close ${tab.title}`}
                  accessibilityRole="button"
                  hitSlop={8}
                  onPress={() => closeTab(tab.id)}
                  style={styles.closeTab}
                >
                  <Text style={[styles.closeTabText, { color: palette.muted }]}>×</Text>
                </Pressable>
              </Pressable>
            ))}
          </ScrollView>
          <Pressable
            accessibilityLabel="New tab"
            accessibilityRole="button"
            onPress={() => addTab()}
            style={[styles.addTab, { backgroundColor: palette.surface, borderColor: palette.border }]}
          >
            <Text style={[styles.addTabText, { color: palette.accent }]}>+</Text>
          </Pressable>
        </View>
        <View style={styles.addressRow}>
          <Pressable
            accessibilityLabel="Go back"
            accessibilityRole="button"
            disabled={!activeTab?.canGoBack}
            onPress={() => webViews.current.get(activeTabId)?.goBack()}
            style={[styles.navButton, { backgroundColor: palette.surface, opacity: activeTab?.canGoBack ? 1 : 0.45 }]}
          >
            <Text style={[styles.navGlyph, { color: palette.text }]}>‹</Text>
          </Pressable>
          <Pressable
            accessibilityLabel="Go forward"
            accessibilityRole="button"
            disabled={!activeTab?.canGoForward}
            onPress={() => webViews.current.get(activeTabId)?.goForward()}
            style={[styles.navButton, { backgroundColor: palette.surface, opacity: activeTab?.canGoForward ? 1 : 0.45 }]}
          >
            <Text style={[styles.navGlyph, { color: palette.text }]}>›</Text>
          </Pressable>
          <TextInput
            accessibilityLabel="Search or enter an address"
            autoCapitalize="none"
            autoCorrect={false}
            blurOnSubmit
            keyboardType="url"
            onChangeText={setAddress}
            onSubmitEditing={(event) => navigate(event.nativeEvent.text)}
            placeholder="Search or enter address"
            placeholderTextColor={palette.muted}
            returnKeyType="go"
            selectTextOnFocus
            spellCheck={false}
            style={[styles.addressInput, { color: palette.text, backgroundColor: palette.field, borderColor: palette.border }, compact && styles.compactAddress]}
            value={address}
          />
          <Pressable
            accessibilityLabel="Reload page"
            accessibilityRole="button"
            onPress={() => webViews.current.get(activeTabId)?.reload()}
            style={[styles.navButton, { backgroundColor: palette.surface }]}
          >
            <Text style={[styles.reloadGlyph, { color: palette.text }]}>↻</Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.webArea}>
        {tabs.map((tab) => {
          const isActive = tab.id === activeTabId && !settingsOpen;
          return (
            <WebView
              key={tab.id}
              ref={(ref) => {
                if (ref) webViews.current.set(tab.id, ref);
                else webViews.current.delete(tab.id);
              }}
              source={tab.source}
              originWhitelist={['http://*', 'https://*']}
              javaScriptEnabled
              domStorageEnabled
              sharedCookiesEnabled
              thirdPartyCookiesEnabled
              allowsBackForwardNavigationGestures
              setSupportMultipleWindows
              onShouldStartLoadWithRequest={(request) => onShouldStartLoad(request.url)}
              onOpenWindow={(event) => addTab(event.nativeEvent.targetUrl)}
              onNavigationStateChange={(state) => {
                const isInternal = state.url.startsWith(INTERNAL_ORIGIN);
                const nextUrl = isInternal ? tab.internalUrl || 'nocturn://newtab' : state.url;
                const nextKind = isInternal ? tab.internalKind || 'newtab' : 'web';
                updateTab(tab.id, {
                  url: nextUrl,
                  title: isInternal ? (nextKind === 'home' ? 'NOCTURN Home' : 'New Tab') : state.title || state.url,
                  kind: nextKind,
                  canGoBack: state.canGoBack,
                  canGoForward: state.canGoForward
                });
                if (tab.id === activeTabId) setAddress(nextUrl);
              }}
              onLoadProgress={({ nativeEvent }) => updateTab(tab.id, { loading: nativeEvent.progress < 1 })}
              onLoadEnd={() => {
                updateTab(tab.id, { loading: false });
                if (tab.kind !== 'web') {
                  webViews.current.get(tab.id)?.injectJavaScript(
                    `document.documentElement.dataset.theme=${JSON.stringify(themeId)};true;`
                  );
                }
              }}
              onError={({ nativeEvent }) => {
                updateTab(tab.id, { loading: false });
                setMessage(nativeEvent.description || 'This page could not be loaded.');
              }}
              pointerEvents={isActive ? 'auto' : 'none'}
              style={[
                StyleSheet.absoluteFill,
                { opacity: isActive ? 1 : 0, zIndex: isActive ? 1 : 0, backgroundColor: palette.background }
              ]}
            />
          );
        })}
      </View>

      {message ? (
        <View style={[styles.message, { backgroundColor: palette.surface, borderColor: palette.accent }]}>
          <Text style={[styles.messageText, { color: palette.text }]}>{message}</Text>
        </View>
      ) : null}

      {settingsOpen ? (
        <SettingsPanel
          palette={palette}
          themeId={themeId}
          onBack={closeSettings}
          onChooseTheme={chooseTheme}
          networkUser={networkUser}
          networkEmail={networkEmail}
          networkPassword={networkPassword}
          networkHandle={networkHandle}
          profileTheme={profileTheme}
          themeScope={themeScope}
          networkBusy={networkBusy}
          networkStatus={networkStatus}
          networkStatusKind={networkStatusKind}
          onEmailChange={setNetworkEmail}
          onPasswordChange={setNetworkPassword}
          onHandleChange={setNetworkHandle}
          onProfileThemeChange={chooseProfileTheme}
          onThemeScopeChange={setThemeScope}
          onAuthenticate={authenticateNetwork}
          onSaveProfile={saveNetworkProfile}
          onSignOut={signOutNetwork}
          compact={compact}
        />
      ) : null}
    </View>
  );
}

function SettingsPanel({
  palette,
  themeId,
  onBack,
  onChooseTheme,
  networkUser,
  networkEmail,
  networkPassword,
  networkHandle,
  profileTheme,
  themeScope,
  networkBusy,
  networkStatus,
  networkStatusKind,
  onEmailChange,
  onPasswordChange,
  onHandleChange,
  onProfileThemeChange,
  onThemeScopeChange,
  onAuthenticate,
  onSaveProfile,
  onSignOut,
  compact
}) {
  return (
    <View style={[styles.settingsOverlay, { backgroundColor: palette.background }]}>
      <View style={[styles.settingsTopBar, { borderBottomColor: palette.border }]}>
        <View>
          <Text style={[styles.settingsEyebrow, { color: palette.accent }]}>NOCTURN</Text>
          <Text style={[styles.settingsTitle, { color: palette.text }]}>Settings</Text>
        </View>
        <Pressable onPress={onBack} style={[styles.backToBrowser, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <Text style={[styles.backToBrowserText, { color: palette.text }]}>Done</Text>
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={styles.settingsScroll} keyboardShouldPersistTaps="handled">
        <Text style={[styles.sectionTitle, { color: palette.text }]}>Appearance</Text>
        <Text style={[styles.sectionSubtitle, { color: palette.muted }]}>Pick a look for NOCTURN on this device.</Text>
        <View style={styles.themeGrid}>
          {Object.entries(THEMES).map(([id, theme]) => (
            <Pressable
              key={id}
              accessibilityRole="radio"
              accessibilityState={{ checked: id === themeId }}
              onPress={() => onChooseTheme(id)}
              style={[
                styles.themeCard,
                {
                  backgroundColor: theme.surface,
                  borderColor: id === themeId ? palette.accent : palette.border
                },
                compact && styles.compactThemeCard
              ]}
            >
              <View style={[styles.themeSwatch, { backgroundColor: theme.background, borderColor: theme.border }]}>
                <View style={[styles.swatchBar, { backgroundColor: theme.header }]} />
                <View style={[styles.swatchTab, { backgroundColor: theme.accentSoft }]} />
                <View style={[styles.swatchAccent, { backgroundColor: theme.accent }]} />
              </View>
              <Text style={[styles.themeName, { color: palette.text }]}>{theme.name}</Text>
              <Text style={[styles.themeSubtitle, { color: palette.muted }]}>{theme.subtitle}</Text>
            </Pressable>
          ))}
        </View>

        <View style={[styles.accountCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <View style={styles.accountStatus}>
            <View style={[styles.statusDot, networkUser && { backgroundColor: '#42c98b' }]} />
            <Text style={[styles.statusText, { color: palette.muted }]}>
              {networkUser ? 'CONNECTED' : 'NOT CONNECTED'}
            </Text>
          </View>
          <Text style={[styles.sectionTitle, { color: palette.text }]}>NOCTURN Network</Text>
          <Text style={[styles.sectionSubtitle, { color: palette.muted }]}>
            {networkUser
              ? `Signed in as ${networkUser.email || 'your NOCTURN account'}.`
              : 'Sign in or create a NOCTURN Network account to sync your handle and theme.'}
          </Text>
          {networkUser ? (
            <>
              <Text style={[styles.inputLabel, { color: palette.muted }]}>Handle</Text>
              <TextInput
                autoCapitalize="none"
                autoCorrect={false}
                maxLength={24}
                onChangeText={onHandleChange}
                placeholder="your_handle"
                placeholderTextColor={palette.muted}
                style={[styles.accountInput, { backgroundColor: palette.background, borderColor: palette.border, color: palette.text }]}
                value={networkHandle}
              />
              <Text style={[styles.inputLabel, { color: palette.muted }]}>Theme preset</Text>
              <View style={styles.profileThemeList}>
                {PROFILE_THEMES.map((theme) => (
                  <Pressable
                    key={theme.id}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: profileTheme === theme.id }}
                    onPress={() => onProfileThemeChange(theme.id)}
                    style={[
                      styles.profileThemeOption,
                      { borderColor: profileTheme === theme.id ? palette.accent : palette.border },
                      profileTheme === theme.id && { backgroundColor: palette.accentSoft }
                    ]}
                  >
                    <Text style={[styles.profileThemeText, { color: palette.text }]}>{theme.name}</Text>
                  </Pressable>
                ))}
              </View>
              <Text style={[styles.inputLabel, { color: palette.muted }]}>Theme scope</Text>
              <View style={styles.scopeRow}>
                {[
                  { id: 'global', label: 'Sync everywhere' },
                  { id: 'app', label: 'This app only' }
                ].map((scope) => (
                  <Pressable
                    key={scope.id}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: themeScope === scope.id }}
                    onPress={() => onThemeScopeChange(scope.id)}
                    style={[
                      styles.scopeOption,
                      { borderColor: themeScope === scope.id ? palette.accent : palette.border },
                      themeScope === scope.id && { backgroundColor: palette.accentSoft }
                    ]}
                  >
                    <Text style={[styles.profileThemeText, { color: palette.text }]}>{scope.label}</Text>
                  </Pressable>
                ))}
              </View>
              <Text style={[styles.sectionSubtitle, { color: palette.muted }]}>
                {themeScope === 'app'
                  ? 'Keeps this theme local to NOCTURN Browser without changing your shared profile.'
                  : 'Updates your theme across NOCTURN apps.'}
              </Text>
              <Pressable
                accessibilityRole="button"
                disabled={networkBusy}
                onPress={onSaveProfile}
                style={[styles.signInButton, { backgroundColor: palette.accentSoft, borderColor: palette.accent, opacity: networkBusy ? 0.6 : 1 }]}
              >
                <Text style={[styles.signInText, { color: palette.text }]}>{networkBusy ? 'Saving…' : 'Save profile'}</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={networkBusy}
                onPress={onSignOut}
                style={[styles.secondaryAccountButton, { borderColor: palette.border }]}
              >
                <Text style={[styles.signInText, { color: palette.text }]}>Sign out</Text>
              </Pressable>
            </>
          ) : (
            <>
              <Text style={[styles.inputLabel, { color: palette.muted }]}>Email</Text>
              <TextInput
                autoCapitalize="none"
                autoComplete="email"
                autoCorrect={false}
                keyboardType="email-address"
                onChangeText={onEmailChange}
                placeholder="you@example.com"
                placeholderTextColor={palette.muted}
                style={[styles.accountInput, { backgroundColor: palette.background, borderColor: palette.border, color: palette.text }]}
                value={networkEmail}
              />
              <Text style={[styles.inputLabel, { color: palette.muted }]}>Password</Text>
              <TextInput
                autoCapitalize="none"
                autoComplete="password"
                onChangeText={onPasswordChange}
                placeholder="Enter your password"
                placeholderTextColor={palette.muted}
                secureTextEntry
                style={[styles.accountInput, { backgroundColor: palette.background, borderColor: palette.border, color: palette.text }]}
                value={networkPassword}
              />
              <View style={styles.authActions}>
                <Pressable
                  accessibilityRole="button"
                  disabled={networkBusy}
                  onPress={() => onAuthenticate('sign-in')}
                  style={[styles.signInButton, { flex: 1, backgroundColor: palette.accentSoft, borderColor: palette.accent, opacity: networkBusy ? 0.6 : 1 }]}
                >
                  <Text style={[styles.signInText, { color: palette.text }]}>{networkBusy ? 'Please wait…' : 'Sign in'}</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  disabled={networkBusy}
                  onPress={() => onAuthenticate('sign-up')}
                  style={[styles.secondaryAccountButton, { flex: 1, borderColor: palette.border, opacity: networkBusy ? 0.6 : 1 }]}
                >
                  <Text style={[styles.signInText, { color: palette.text }]}>Sign up</Text>
                </Pressable>
              </View>
            </>
          )}
          {networkStatus ? (
            <Text
              accessibilityRole="alert"
              style={[
                styles.networkStatus,
                { color: networkStatusKind === 'error' ? '#ff7b8b' : networkStatusKind === 'success' ? '#42c98b' : palette.muted }
              ]}
            >
              {networkStatus}
            </Text>
          ) : null}
        </View>
        <Text style={[styles.localNote, { color: palette.muted }]}>Your NOCTURN Network session is saved on this device.</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { paddingHorizontal: 12, paddingBottom: 10, borderBottomWidth: StyleSheet.hairlineWidth },
  brandRow: { minHeight: 47, flexDirection: 'row', alignItems: 'center', gap: 10 },
  logo: { width: 31, height: 31, borderWidth: 1, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  logoText: { fontSize: 16, fontWeight: '800' },
  brandText: { flex: 1 },
  brandTitle: { fontSize: 12, fontWeight: '800', letterSpacing: 1.6 },
  brandSubtitle: { marginTop: 1, fontSize: 8, letterSpacing: 1.4 },
  settingsButton: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  settingsGlyph: { fontSize: 20 },
  tabsRow: { flexDirection: 'row', alignItems: 'center', marginTop: 8 },
  tabList: { alignItems: 'center', gap: 7, paddingRight: 7 },
  tab: { flexDirection: 'row', alignItems: 'center', width: 143, height: 36, paddingLeft: 10, paddingRight: 6, borderWidth: 1, borderRadius: 10, gap: 5 },
  tabTitle: { flex: 1, fontSize: 11, fontWeight: '600' },
  closeTab: { width: 23, height: 26, alignItems: 'center', justifyContent: 'center' },
  closeTabText: { fontSize: 19, lineHeight: 22 },
  addTab: { width: 34, height: 34, borderWidth: 1, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  addTabText: { fontSize: 22, lineHeight: 25 },
  addressRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 9 },
  navButton: { width: 31, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  navGlyph: { fontSize: 26, lineHeight: 30, marginTop: -3 },
  reloadGlyph: { fontSize: 20 },
  addressInput: { flex: 1, height: 37, minWidth: 60, paddingHorizontal: 10, borderWidth: 1, borderRadius: 11, fontSize: 12 },
  compactAddress: { paddingHorizontal: 7, fontSize: 11 },
  webArea: { flex: 1, overflow: 'hidden' },
  message: { position: 'absolute', left: 14, right: 14, bottom: 14, zIndex: 9, padding: 12, borderWidth: 1, borderRadius: 10 },
  messageText: { fontSize: 12, textAlign: 'center' },
  settingsOverlay: { ...StyleSheet.absoluteFillObject, zIndex: 5, elevation: 5 },
  settingsTopBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 13, borderBottomWidth: StyleSheet.hairlineWidth },
  settingsEyebrow: { fontSize: 9, fontWeight: '800', letterSpacing: 2 },
  settingsTitle: { marginTop: 3, fontSize: 21, fontWeight: '700' },
  backToBrowser: { paddingHorizontal: 14, paddingVertical: 9, borderWidth: 1, borderRadius: 10 },
  backToBrowserText: { fontSize: 12, fontWeight: '600' },
  settingsScroll: { paddingHorizontal: 18, paddingTop: 20, paddingBottom: 30 },
  sectionTitle: { fontSize: 16, fontWeight: '700' },
  sectionSubtitle: { marginTop: 5, fontSize: 12, lineHeight: 18 },
  themeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 16, marginBottom: 22 },
  themeCard: { width: '31%', minWidth: 94, flexGrow: 1, padding: 9, borderWidth: 1, borderRadius: 12 },
  compactThemeCard: { width: '47%', minWidth: 0 },
  themeSwatch: { height: 45, overflow: 'hidden', justifyContent: 'flex-end', padding: 6, borderWidth: 1, borderRadius: 7 },
  swatchBar: { position: 'absolute', top: 0, left: 0, right: 0, height: 10 },
  swatchTab: { position: 'absolute', left: 12, bottom: 0, width: 29, height: 18, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  swatchAccent: { width: 17, height: 4, alignSelf: 'flex-end', borderRadius: 4 },
  themeName: { marginTop: 7, fontSize: 11, fontWeight: '700' },
  themeSubtitle: { marginTop: 2, fontSize: 9 },
  accountCard: { padding: 15, borderWidth: 1, borderRadius: 13 },
  accountStatus: { flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 14 },
  statusDot: { width: 7, height: 7, backgroundColor: '#e0a64d', borderRadius: 4 },
  statusText: { fontSize: 9, fontWeight: '700', letterSpacing: 1.2 },
  inputLabel: { marginTop: 16, marginBottom: 6, fontSize: 11, fontWeight: '600' },
  accountInput: { height: 42, paddingHorizontal: 10, borderWidth: 1, borderRadius: 9, fontSize: 12 },
  signInButton: { height: 41, marginTop: 18, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderRadius: 9 },
  signInText: { fontSize: 12, fontWeight: '600' },
  authActions: { flexDirection: 'row', gap: 9, marginTop: 4 },
  secondaryAccountButton: { minHeight: 41, marginTop: 18, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderRadius: 9 },
  profileThemeList: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  profileThemeOption: { width: '48%', minHeight: 38, justifyContent: 'center', paddingHorizontal: 9, borderWidth: 1, borderRadius: 9 },
  profileThemeText: { fontSize: 10, fontWeight: '600', textAlign: 'center' },
  scopeRow: { flexDirection: 'row', gap: 8 },
  scopeOption: { flex: 1, minHeight: 38, justifyContent: 'center', paddingHorizontal: 6, borderWidth: 1, borderRadius: 9 },
  networkStatus: { marginTop: 12, fontSize: 11, lineHeight: 16 },
  localNote: { marginTop: 17, textAlign: 'center', fontSize: 10 }
});

export default function App() {
  return (
    <SafeAreaProvider>
      <BrowserApp />
    </SafeAreaProvider>
  );
}
