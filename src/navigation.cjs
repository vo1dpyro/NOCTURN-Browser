const { URL } = require('node:url');

const INTERNAL_PAGES = new Map([
    ['nocturn://homepage', 'home.html'],
    ['nocturn://newtab', 'newtab.html'],
    ['nocturn://about', 'about.html']
]);

function resolveInput(input) {
    const value = String(input ?? '').trim();
    if (!value) {
        return null;
    }

    const internalPage = INTERNAL_PAGES.get(value.toLowerCase());
    if (internalPage) {
        return { type: 'internal', page: internalPage, displayUrl: value };
    }

    let target = value;
    const bareHost = /^(localhost|[\w-]+(?:\.[\w-]+)+|\d{1,3}(?:\.\d{1,3}){3})(:\d+)?(\/.*)?$/i.test(target);
    if (bareHost || !/^[a-zA-Z][a-zA-Z\d+.-]*:/.test(target)) {
        target = /\s/.test(target) || !bareHost
            ? `https://www.google.com/search?q=${encodeURIComponent(target)}`
            : `https://${target}`;
    }

    let parsed;
    try {
        parsed = new URL(target);
    } catch {
        return null;
    }

    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:' && parsed.protocol !== 'file:') {
        return null;
    }

    return { type: 'url', url: parsed.href, displayUrl: parsed.href };
}

function getDisplayTitle(title, url) {
    const cleanTitle = String(title ?? '').trim();
    if (cleanTitle) {
        return cleanTitle;
    }

    if (url.startsWith('nocturn://')) {
        return url.slice('nocturn://'.length);
    }

    try {
        return new URL(url).hostname || 'New Tab';
    } catch {
        return 'New Tab';
    }
}

function isNocturnNetworkHome(input) {
    try {
        const url = new URL(input);
        return ['nocturnnetwork.dev', 'www.nocturnnetwork.dev'].includes(url.hostname)
            && ['/', '/index.html'].includes(url.pathname);
    } catch {
        return false;
    }
}

module.exports = { getDisplayTitle, isNocturnNetworkHome, resolveInput };
