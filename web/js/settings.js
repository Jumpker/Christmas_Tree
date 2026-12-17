// 星钻圣诞树 · 本地设置持久化（纯逻辑，可在 Node 中单测）
import { THEMES } from './config.js';

export const THEME_KEYS = Object.keys(THEMES);
export const SETTINGS_KEY = 'starlight.settings.v1';
export const DEFAULT_SETTINGS = Object.freeze({ theme: 'silver', flip: false });

export function normalizeSettings(raw) {
  const source = raw && typeof raw === 'object' ? raw : {};
  const theme = THEME_KEYS.includes(source.theme) ? source.theme : DEFAULT_SETTINGS.theme;
  const flip = typeof source.flip === 'boolean' ? source.flip : DEFAULT_SETTINGS.flip;
  return { theme, flip };
}

export function loadSettings(storage = globalThis.localStorage) {
  try {
    const text = storage?.getItem(SETTINGS_KEY);
    if (!text) return normalizeSettings(null);
    return normalizeSettings(JSON.parse(text));
  } catch {
    return normalizeSettings(null);
  }
}

export function saveSettings(settings, storage = globalThis.localStorage) {
  const normalized = normalizeSettings(settings);
  try {
    storage?.setItem(SETTINGS_KEY, JSON.stringify(normalized));
  } catch {
    // 本地存储不可用时静默降级：本次会话仍生效，只是不持久化
  }
  return normalized;
}
