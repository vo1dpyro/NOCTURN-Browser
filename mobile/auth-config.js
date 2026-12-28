const authConfig = Object.freeze({
    supabaseUrl: 'https://hivhbojqgjojelwwzxvt.supabase.co',
    publishableKey: 'sb_publishable_l2Bs21oiTaqE0o4RjxLm7w_v65AVZqA',
    appId: 'nocturn_browser'
});

if (typeof globalThis !== 'undefined') {
    globalThis.NOCTURN_AUTH_CONFIG = authConfig;
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = authConfig;
}
