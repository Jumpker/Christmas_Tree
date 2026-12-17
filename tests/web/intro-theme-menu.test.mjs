import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { openAppPage, ROOT } from '../helpers/browser-app.mjs';
import { waitFor, delay, savePng } from '../helpers/edge.mjs';
import { decodePng, brightnessStats } from '../helpers/png.mjs';
import { THEMES } from '../../web/js/config.js';
import { THEME_KEYS, SETTINGS_KEY } from '../../web/js/settings.js';

const PERSISTED_THEME = THEME_KEYS[2];
const THEME_SWITCH_ORDER = [THEME_KEYS[1], THEME_KEYS[2], THEME_KEYS[3], THEME_KEYS[0], PERSISTED_THEME];
const THEME_CSS_VARS = {
  accent: '--accent',
  bgTop: '--bg-top',
  bgMid: '--bg-mid',
  bgBot: '--bg-bot',
  titleGlow: '--title-glow',
};

async function tap(cdp, x, y) {
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

async function tapElement(page, selector) {
  const p = await page.cdp.evaluate(`(() => {
    const el = document.querySelector(${JSON.stringify(selector)});
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  })()`);
  assert.ok(p, `element not found: ${selector}`);
  await tap(page.cdp, p.x, p.y);
}

// 在页面内同步派发 pointerdown（与真实触摸同一条监听路径），避免软件渲染卡顿下与计时器竞争
async function dispatchPointer(page, x, y, selector) {
  return page.cdp.evaluate(`(() => {
    const el = ${selector ? `document.querySelector(${JSON.stringify(selector)})` : `document.elementFromPoint(${x}, ${y}) || document.body`};
    if (!el) return false;
    el.dispatchEvent(new PointerEvent('pointerdown', {
      bubbles: true, cancelable: true, clientX: ${x}, clientY: ${y},
      pointerId: 1, pointerType: 'touch', isPrimary: true,
    }));
    return !document.getElementById('controlDock').classList.contains('ui-hidden');
  })()`);
}

test('T2: intro skips on touch, themes switch and persist, menu auto-hides and re-opens', { timeout: 240000 }, async () => {
  const { page, close } = await openAppPage();
  try {
    await waitFor(
      () => page.infos.some((l) => l.includes('[starlight] scene-ready')),
      30000, 200, 'scene-ready log',
    );

    // 1) 开场先处于播放中，触摸画面提前跳过，进入稳定树展示且不循环
    assert.equal(
      await page.cdp.evaluate(`document.getElementById('canvas-container').dataset.starlightIntro`),
      'playing',
      'intro should start in playing state',
    );
    await tap(page.cdp, 196, 480);
    await waitFor(
      () => page.cdp.evaluate(`document.getElementById('canvas-container').dataset.starlightIntro === 'done'`),
      10000, 100, 'intro skipped',
    );
    assert.ok(page.infos.some((l) => l.includes('[starlight] intro-skipped')), 'skip should be logged');

    await delay(1200);
    assert.equal(
      await page.cdp.evaluate(`document.getElementById('canvas-container').dataset.starlightIntro`),
      'done',
      'intro must not restart or loop after skip',
    );

    const shot = await page.cdp.send('Page.captureScreenshot', { format: 'png' });
    savePng(shot.data, path.join(ROOT, 'artifacts', 't2-browser-after-skip.png'));
    const png = decodePng(Buffer.from(shot.data, 'base64'));
    const tree = brightnessStats(png, { x0: 0.22, x1: 0.78, y0: 0.35, y1: 0.9 });
    assert.ok(tree.bright > 150, `tree should be visible right after skip: bright=${tree.bright}`);

    // 2) 极简菜单雏形：默认收起、只包含主题选项；点右上角按钮呼出
    const initial = await page.cdp.evaluate(`(() => {
      const dock = document.getElementById('controlDock');
      const btn = document.getElementById('toggleUiBtn').getBoundingClientRect();
      return {
        hidden: dock.classList.contains('ui-hidden'),
        btn: { x: btn.x + btn.width / 2, y: btn.y + btn.height / 2 },
        themes: [...document.querySelectorAll('#themeGroup [data-theme]')].map((b) => b.dataset.theme),
        text: dock.textContent,
      };
    })()`);
    assert.equal(initial.hidden, true, 'menu should start hidden');
    assert.deepEqual(initial.themes, THEME_KEYS);
    assert.ok(!/照片|音乐|手势|翻转|画质|重播|重置/.test(initial.text), `menu exposes out-of-scope entries: ${initial.text}`);

    await tap(page.cdp, initial.btn.x, initial.btn.y);
    await waitFor(
      () => page.cdp.evaluate(`!document.getElementById('controlDock').classList.contains('ui-hidden')`),
      5000, 100, 'menu open from corner button',
    );

    // 3) 四套主题均可切换，CSS 主题变量（与 scene.setTheme 写入的 THEMES 一致）与本地存储同步
    for (const theme of THEME_SWITCH_ORDER) {
      await tapElement(page, `#themeGroup [data-theme="${theme}"]`);
      await waitFor(
        () => page.cdp.evaluate(`document.documentElement.dataset.theme === ${JSON.stringify(theme)}`),
        5000, 100, `theme ${theme} applied`,
      );
      const state = await page.cdp.evaluate(`(() => {
        const s = getComputedStyle(document.documentElement);
        return {
          vars: Object.fromEntries(${JSON.stringify(Object.entries(THEME_CSS_VARS))}.map(([k, name]) => [k, s.getPropertyValue(name).trim()])),
          active: [...document.querySelectorAll('#themeGroup .pill.active')].map((b) => b.dataset.theme),
          stored: JSON.parse(localStorage.getItem(${JSON.stringify(SETTINGS_KEY)}) || 'null'),
        };
      })()`);
      for (const [field, name] of Object.entries(THEME_CSS_VARS)) {
        assert.equal(state.vars[field], THEMES[theme][field], `${name} for ${theme}`);
      }
      assert.deepEqual(state.active, [theme], `active pill for ${theme}`);
      assert.deepEqual(state.stored, { theme }, `persisted theme for ${theme}`);
    }

    // 4) 刷新后主题选择保留
    await page.cdp.send('Page.reload');
    await waitFor(
      () => page.infos.filter((l) => l.includes('[starlight] scene-ready')).length >= 2,
      30000, 200, 'scene-ready after reload',
    );
    await waitFor(
      () => page.cdp.evaluate(`document.documentElement.dataset.theme === ${JSON.stringify(PERSISTED_THEME)}`),
      10000, 100, 'persisted theme applied after reload',
    );
    const restored = await page.cdp.evaluate(`(() => {
      const s = getComputedStyle(document.documentElement);
      return {
        accent: s.getPropertyValue('--accent').trim(),
        active: [...document.querySelectorAll('#themeGroup .pill.active')].map((b) => b.dataset.theme),
        hidden: document.getElementById('controlDock').classList.contains('ui-hidden'),
      };
    })()`);
    assert.equal(restored.accent, THEMES[PERSISTED_THEME].accent);
    assert.deepEqual(restored.active, [PERSISTED_THEME]);
    assert.equal(restored.hidden, true, 'menu should start hidden after reload');

    // 5) 点屏幕右上角（按钮以外的角落）呼出菜单；菜单内操作重置计时；数秒无操作自动隐藏
    assert.equal(await dispatchPointer(page, 393 - 6, 6), true, 'corner tap should open menu');
    await delay(1000);
    assert.equal(await dispatchPointer(page, 0, 0, '.dock-title'), true, 'pointerdown inside menu should keep it open and reset timer');
    await delay(1000);
    assert.equal(
      await page.cdp.evaluate(`!document.getElementById('controlDock').classList.contains('ui-hidden')`),
      true,
      'menu should still be visible before idle timeout since last interaction',
    );
    await waitFor(
      () => page.cdp.evaluate(`document.getElementById('controlDock').classList.contains('ui-hidden')`),
      6000, 100, 'menu auto hidden',
    );

    await tapElement(page, '#toggleUiBtn');
    await waitFor(
      () => page.cdp.evaluate(`!document.getElementById('controlDock').classList.contains('ui-hidden')`),
      5000, 100, 'menu re-opened from corner button',
    );

    assert.deepEqual(page.errors, [], `browser errors:\n${page.errors.join('\n')}`);
  } finally {
    await close();
  }
});
