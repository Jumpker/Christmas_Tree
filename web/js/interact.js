// 星钻圣诞树 · 移动端交互：触摸跳过开场、四套主题切换与持久化、极简自动收起菜单
import { createStarlightScene } from './scene.js';
import { loadSettings, saveSettings, normalizeSettings } from './settings.js';

const $ = (id) => document.getElementById(id);
const container = $('canvas-container');
const dock = $('controlDock');
const toggleBtn = $('toggleUiBtn');
const closeBtn = $('closeDockBtn');
const toastEl = $('toast');

const MENU_IDLE_MS = 4000;
const CORNER_ZONE_PX = 96;

let toastTimer = null;
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2300);
}

const app = createStarlightScene(container, () => {});
const settings = loadSettings();

let currentTheme = 'silver';
let menuOpen = false;
let menuIdleTimer = null;

function applyTheme(theme, persist = false) {
  const next = normalizeSettings({ theme });
  currentTheme = next.theme;
  app.setTheme(currentTheme);
  document.querySelectorAll('#themeGroup .pill').forEach((b) => {
    b.classList.toggle('active', b.dataset.theme === currentTheme);
  });
  if (persist) saveSettings({ theme: currentTheme });
}
applyTheme(settings.theme);

// 开场播放期间任意触摸提前跳过（幂等），进入稳定树展示后不再触发
window.addEventListener('pointerdown', () => {
  if (container.dataset.starlightIntro !== 'done') app.skipIntro();
}, { capture: true });

function clearMenuIdle() {
  if (menuIdleTimer !== null) {
    clearTimeout(menuIdleTimer);
    menuIdleTimer = null;
  }
}

function scheduleMenuIdle() {
  clearMenuIdle();
  if (!menuOpen) return;
  menuIdleTimer = setTimeout(() => {
    menuIdleTimer = null;
    setMenuOpen(false);
  }, MENU_IDLE_MS);
}

function setMenuOpen(open) {
  menuOpen = open;
  dock.classList.toggle('ui-hidden', !open);
  dock.setAttribute('aria-hidden', String(!open));
  toggleBtn.classList.toggle('hidden-tab', open);
  toggleBtn.setAttribute('aria-expanded', String(open));
  if (open) scheduleMenuIdle();
  else clearMenuIdle();
}

toggleBtn.addEventListener('click', () => setMenuOpen(true));
closeBtn.addEventListener('click', () => setMenuOpen(false));

$('themeGroup').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-theme]');
  if (!btn) return;
  applyTheme(btn.dataset.theme, true);
  showToast(`已切换星海主题：${btn.textContent}`);
  scheduleMenuIdle();
});

// 菜单内任意操作重置自动收起计时；点菜单外区域收起；菜单收起时点屏幕右上角可呼出
dock.addEventListener('pointerdown', scheduleMenuIdle);
dock.addEventListener('keydown', scheduleMenuIdle);
window.addEventListener('pointerdown', (e) => {
  if (menuOpen) {
    if (dock.contains(e.target) || toggleBtn.contains(e.target)) return;
    setMenuOpen(false);
    return;
  }
  const inCorner = e.clientX >= window.innerWidth - CORNER_ZONE_PX && e.clientY <= CORNER_ZONE_PX;
  if (inCorner) setMenuOpen(true);
}, { capture: true });
