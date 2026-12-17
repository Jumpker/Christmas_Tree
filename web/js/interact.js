// 星钻圣诞树 · 移动端交互：触摸跳过开场、主题/翻转持久化、极简自动收起菜单、
// 触摸拖拽旋转、聚拢/散开/银河雨/烟花按钮
import { createStarlightScene } from './scene.js';
import { loadSettings, saveSettings, normalizeSettings, DEFAULT_SETTINGS } from './settings.js';

const $ = (id) => document.getElementById(id);
const container = $('canvas-container');
const dock = $('controlDock');
const toggleBtn = $('toggleUiBtn');
const closeBtn = $('closeDockBtn');
const flipBtn = $('flipBtn');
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
let settings = loadSettings();
let menuOpen = false;
let menuIdleTimer = null;

function applyTheme(theme) {
  settings.theme = normalizeSettings({ ...settings, theme }).theme;
  app.setTheme(settings.theme);
  document.querySelectorAll('#themeGroup .pill').forEach((b) => {
    b.classList.toggle('active', b.dataset.theme === settings.theme);
  });
}

function applyFlip(flip) {
  settings.flip = Boolean(flip);
  app.setFlip(settings.flip);
  flipBtn.classList.toggle('active', settings.flip);
  flipBtn.setAttribute('aria-pressed', String(settings.flip));
  document.documentElement.dataset.flip = String(settings.flip);
}

applyTheme(settings.theme);
applyFlip(settings.flip);

// 开场播放期间任意触摸提前跳过（幂等），进入稳定树展示后不再触发
window.addEventListener('pointerdown', () => {
  if (container.dataset.starlightIntro !== 'done') app.skipIntro();
}, { capture: true });

// ---- 触摸拖拽旋转树：方向与俯仰约束由 scene.rotateBy → rotation.js 换算 ----
const drag = { pointerId: null, x: 0, y: 0 };

container.addEventListener('pointerdown', (e) => {
  if (drag.pointerId !== null) return;
  drag.pointerId = e.pointerId ?? 1;
  drag.x = e.clientX;
  drag.y = e.clientY;
  try { container.setPointerCapture(drag.pointerId); } catch { /* 合成事件无捕获 */ }
});

window.addEventListener('pointermove', (e) => {
  if (drag.pointerId === null || (e.pointerId ?? 1) !== drag.pointerId) return;
  const dx = e.clientX - drag.x;
  const dy = e.clientY - drag.y;
  drag.x = e.clientX;
  drag.y = e.clientY;
  if (dx !== 0 || dy !== 0) app.rotateBy(dx, dy);
});

function endDrag(e) {
  if (drag.pointerId === null) return;
  if (e && (e.pointerId ?? 1) !== drag.pointerId) return;
  drag.pointerId = null;
}
window.addEventListener('pointerup', endDrag);
window.addEventListener('pointercancel', endDrag);

// ---- 极简菜单：几秒无操作自动收起，点右上角呼出 ----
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

function runAction(logName, message, act) {
  act();
  console.info(`[starlight] action-${logName}`);
  showToast(message);
  scheduleMenuIdle();
}

$('themeGroup').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-theme]');
  if (!btn) return;
  applyTheme(btn.dataset.theme);
  saveSettings(settings);
  showToast(`已切换星海主题：${btn.textContent}`);
  scheduleMenuIdle();
});

flipBtn.addEventListener('click', () => {
  applyFlip(!settings.flip);
  saveSettings(settings);
  showToast(settings.flip ? '画面已翻转：树尖远离前摄' : '画面已恢复：树尖朝向前摄');
  scheduleMenuIdle();
});

$('replayBtn').addEventListener('click', () => runAction('replay', '银河缓缓绽开，领航星盘旋点亮圣诞树 ✦', () => {
  app.setShape('tree');
  app.replayIntro();
}));

$('resetBtn').addEventListener('click', () => runAction('reset', '已恢复默认设置', () => {
  const defaults = normalizeSettings(DEFAULT_SETTINGS);
  applyTheme(defaults.theme);
  applyFlip(defaults.flip);
  saveSettings(settings);
}));

$('gatherBtn').addEventListener('click', () => runAction('gather', '形态变换：星钻圣诞树', () => {
  app.setShape('tree');
}));

$('scatterBtn').addEventListener('click', () => runAction('scatter', '形态变换：散落星云', () => {
  app.setShape('nebula');
}));

$('rainBtn').addEventListener('click', () => runAction('rain', '天降钻石银河雨 ☄', () => {
  app.triggerDiamondRain();
}));

$('fireworkBtn').addEventListener('click', () => runAction('firework', '左右高空盛大五彩烟花绽放 ✺', () => {
  app.spawnFirework();
  setTimeout(() => app.spawnFirework(), 260);
  setTimeout(() => app.spawnFirework(), 540);
}));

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
