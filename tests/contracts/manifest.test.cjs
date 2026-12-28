const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const rootDir = path.resolve(__dirname, '../..');
const srcDir = path.join(rootDir, 'src');
const distDir = path.join(rootDir, 'dist');
const manifest = JSON.parse(fs.readFileSync(path.join(distDir, 'manifest.json'), 'utf8'));
const locales = ['en', 'zh_CN', 'zh_TW'];

function assertDistResource(resource) {
    assert.equal(typeof resource, 'string');
    const relative = resource.replace(/^\/+/, '');
    assert.ok(relative.length > 0 && !relative.split('/').includes('..'), `Invalid resource: ${resource}`);
    assert.ok(fs.statSync(path.join(distDir, relative)).isFile(), `Missing dist resource: ${resource}`);
}

test('built manifest uses MV3 ES module worker, full-tab options, no sandbox, no web_accessible_resources', () => {
    assert.equal(manifest.manifest_version, 3);
    assert.equal(manifest.background.type, 'module');
    assert.equal(manifest.options_ui.open_in_tab, true);
    assert.equal(manifest.sandbox, undefined);
    assert.equal(manifest.web_accessible_resources, undefined);
});

test('all manifest entrypoints and extension HTML pages exist in dist/', () => {
    for (const resource of [
        manifest.background.service_worker,
        manifest.action.default_popup,
        manifest.options_ui.page,
        'bg/guide.html',
        'bg/update.html',
        'bg/legal.html',
        'bg/offscreen.html'
    ]) {
        assertDistResource(resource);
    }
});

test('content script is a single self-contained frontend bundle', () => {
    assert.equal(manifest.content_scripts.length, 1);
    assert.deepEqual(manifest.content_scripts[0].js, ['fg/js/frontend.js']);
    assert.equal(manifest.content_scripts[0].css, undefined);
    assertDistResource('fg/js/frontend.js');
});

test('manifest and action icons exist in dist/', () => {
    for (const resource of [
        ...Object.values(manifest.icons),
        ...Object.values(manifest.action.default_icon)
    ]) {
        assertDistResource(resource);
    }
});

test('legacy sandbox, classic JS libs, and eval dict scripts are absent from dist/', () => {
    for (const removed of [
        'bg/sandbox/sandbox.html',
        'bg/sandbox/sandbox.js',
        'lib/agent.js',
        'lib/envelope.js',
        'lib/message.js',
        'lib/jquery-3.0.0.min.js',
        'fg/js/range.js',
        'fg/js/text.js',
        'fg/js/frontend_api.js',
        'dict/envn_TraCau.js'
    ]) {
        assert.equal(fs.existsSync(path.join(distDir, removed)), false, `Legacy asset should be absent: ${removed}`);
    }
});

test('supported locales exist, are non-empty, cover manifest keys, and share identical key sets', () => {
    assert.equal(manifest.default_locale, 'en');
    const manifestKeys = [...JSON.stringify(manifest).matchAll(/__MSG_([A-Za-z0-9_]+)__/g)].map(m => m[1]);
    assert.ok(manifestKeys.length > 0);

    let baseline = null;
    for (const locale of locales) {
        const messages = JSON.parse(fs.readFileSync(path.join(srcDir, `_locales/${locale}/messages.json`), 'utf8'));
        const keys = Object.keys(messages).sort();
        assert.ok(keys.length > 0);
        for (const key of keys) {
            assert.equal(typeof messages[key].message, 'string', `${locale}: ${key}`);
            assert.ok(messages[key].message.trim().length > 0, `${locale}: ${key} is empty`);
        }
        for (const key of new Set(manifestKeys)) {
            assert.ok(Object.hasOwn(messages, key), `${locale}: missing ${key}`);
        }
        if (baseline === null) baseline = keys;
        else assert.deepEqual(keys, baseline, `${locale}: inconsistent message keys`);
    }
});
