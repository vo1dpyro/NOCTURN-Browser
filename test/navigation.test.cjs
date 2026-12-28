const test = require('node:test');
const assert = require('node:assert/strict');
const { isNocturnNetworkHome, resolveInput } = require('../src/navigation.cjs');

test('resolves built-in NOCTURN pages without case sensitivity', () => {
    assert.deepEqual(resolveInput('NOCTURN://HOMEPAGE'), {
        type: 'internal',
        page: 'home.html',
        displayUrl: 'NOCTURN://HOMEPAGE'
    });
    assert.equal(resolveInput('nocturn://newtab').page, 'newtab.html');
});

test('adds HTTPS to a bare domain', () => {
    assert.equal(resolveInput('example.com').url, 'https://example.com/');
    assert.equal(resolveInput('localhost:3000').url, 'https://localhost:3000/');
});

test('identifies only the NOCTURN Network home page for browser search mode', () => {
    assert.equal(isNocturnNetworkHome('https://nocturnnetwork.dev/'), true);
    assert.equal(isNocturnNetworkHome('https://www.nocturnnetwork.dev/index.html'), true);
    assert.equal(isNocturnNetworkHome('https://nocturnnetwork.dev/settings.html'), false);
    assert.equal(isNocturnNetworkHome('https://example.com/'), false);
    assert.equal(isNocturnNetworkHome('not a url'), false);
});

test('turns search terms into an encoded search URL', () => {
    assert.equal(resolveInput('purple browser tabs').url, 'https://www.google.com/search?q=purple%20browser%20tabs');
});

test('allows explicit HTTP, HTTPS, and local file URLs only', () => {
    assert.equal(resolveInput('http://example.com').url, 'http://example.com/');
    assert.equal(resolveInput('file:///tmp/example.html').type, 'url');
    assert.equal(resolveInput('javascript:alert(1)'), null);
    assert.equal(resolveInput('data:text/html,hi'), null);
});

test('rejects empty or malformed input', () => {
    assert.equal(resolveInput('   '), null);
    assert.equal(resolveInput('https://'), null);
});
