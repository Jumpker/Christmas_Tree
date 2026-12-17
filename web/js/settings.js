// 星钻圣诞树 · 本地设置持久化（纯逻辑，可在 Node 中单测）
import { THEMES } from './config.js';

export const THEME_KEYS = Object.keys(THEMES);
export const SETTINGS_KEY = 'starlight.settings.v1';
export const DEFAULT_SETTINGS = Object.freeze({ theme: 'silver' });

export function normalizeSettings(raw) {
  const theme = raw && typeof raw === 'object' && THEME_KEYS.includes(raw.theme)
    ? raw.theme
    : DEFAULT_SETTINGS.theme;
  return { theme };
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
