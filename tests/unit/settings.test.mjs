import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SETTINGS_KEY,
  THEME_KEYS,
  DEFAULT_SETTINGS,
  normalizeSettings,
  loadSettings,
  saveSettings,
} from '../../web/js/settings.js';

function createStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem(key) { return data.has(key) ? data.get(key) : null; },
    setItem(key, value) { data.set(key, String(value)); },
    removeItem(key) { data.delete(key); },
  };
}

function brokenStorage() {
  return {
    getItem() { throw new Error('storage unavailable'); },
    setItem() { throw new Error('storage unavailable'); },
  };
}

test('settings default to silver when nothing is stored', () => {
  assert.deepEqual(DEFAULT_SETTINGS, { theme: 'silver' });
  assert.deepEqual(loadSettings(createStorage()), { theme: 'silver' });
});

test('settings round-trip every valid theme', () => {
  assert.deepEqual(THEME_KEYS, ['silver', 'champagne', 'rose', 'emerald']);
  for (const theme of THEME_KEYS) {
    const storage = createStorage();
    saveSettings({ theme }, storage);
    assert.equal(JSON.parse(storage.getItem(SETTINGS_KEY)).theme, theme);
    assert.deepEqual(loadSettings(storage), { theme });
  }
});

test('settings fall back to silver for malformed JSON or unknown themes', () => {
  const malformed = createStorage({ [SETTINGS_KEY]: '{not json' });
  assert.deepEqual(loadSettings(malformed), { theme: 'silver' });

  const unknown = createStorage({ [SETTINGS_KEY]: JSON.stringify({ theme: 'neon' }) });
  assert.deepEqual(loadSettings(unknown), { theme: 'silver' });

  const missingTheme = createStorage({ [SETTINGS_KEY]: JSON.stringify({}) });
  assert.deepEqual(loadSettings(missingTheme), { theme: 'silver' });
});

test('settings normalize and never throw when storage is unavailable', () => {
  assert.deepEqual(normalizeSettings({ theme: 'rose' }), { theme: 'rose' });
  assert.deepEqual(normalizeSettings({ theme: 'bad' }), { theme: 'silver' });
  assert.deepEqual(normalizeSettings(null), { theme: 'silver' });
  assert.deepEqual(loadSettings(brokenStorage()), { theme: 'silver' });
  assert.deepEqual(saveSettings({ theme: 'emerald' }, brokenStorage()), { theme: 'emerald' });
});
