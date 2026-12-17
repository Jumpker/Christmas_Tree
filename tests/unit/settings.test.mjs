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

test('settings default to silver with flip off when nothing is stored', () => {
  assert.deepEqual(DEFAULT_SETTINGS, { theme: 'silver', flip: false });
  assert.deepEqual(loadSettings(createStorage()), { theme: 'silver', flip: false });
});

test('settings round-trip every valid theme and flip state', () => {
  assert.deepEqual(THEME_KEYS, ['silver', 'champagne', 'rose', 'emerald']);
  for (const theme of THEME_KEYS) {
    for (const flip of [false, true]) {
      const storage = createStorage();
      saveSettings({ theme, flip }, storage);
      assert.deepEqual(JSON.parse(storage.getItem(SETTINGS_KEY)), { theme, flip });
      assert.deepEqual(loadSettings(storage), { theme, flip });
    }
  }
});

test('settings fall back to defaults for malformed JSON, unknown themes and non-boolean flip', () => {
  const malformed = createStorage({ [SETTINGS_KEY]: '{not json' });
  assert.deepEqual(loadSettings(malformed), { theme: 'silver', flip: false });

  const unknown = createStorage({ [SETTINGS_KEY]: JSON.stringify({ theme: 'neon', flip: true }) });
  assert.deepEqual(loadSettings(unknown), { theme: 'silver', flip: true });

  const missingTheme = createStorage({ [SETTINGS_KEY]: JSON.stringify({}) });
  assert.deepEqual(loadSettings(missingTheme), { theme: 'silver', flip: false });

  const badFlip = createStorage({ [SETTINGS_KEY]: JSON.stringify({ theme: 'rose', flip: 'yes' }) });
  assert.deepEqual(loadSettings(badFlip), { theme: 'rose', flip: false });
});

test('settings upgrade legacy theme-only payloads with flip off', () => {
  const legacy = createStorage({ [SETTINGS_KEY]: JSON.stringify({ theme: 'emerald' }) });
  assert.deepEqual(loadSettings(legacy), { theme: 'emerald', flip: false });
});

test('settings normalize and never throw when storage is unavailable', () => {
  assert.deepEqual(normalizeSettings({ theme: 'rose', flip: true }), { theme: 'rose', flip: true });
  assert.deepEqual(normalizeSettings({ theme: 'bad', flip: true }), { theme: 'silver', flip: true });
  assert.deepEqual(normalizeSettings(null), { theme: 'silver', flip: false });
  assert.deepEqual(loadSettings(brokenStorage()), { theme: 'silver', flip: false });
  assert.deepEqual(saveSettings({ theme: 'emerald', flip: true }, brokenStorage()), { theme: 'emerald', flip: true });
});
