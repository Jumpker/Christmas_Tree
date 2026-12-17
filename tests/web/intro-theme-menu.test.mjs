import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createWebServer } from '../../scripts/serve-web.mjs';
import { launchEdgePage, waitFor, delay, savePng } from '../helpers/edge.mjs';
import { decodePng, brightnessStats } from '../helpers/png.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..', '..');

const ACCENTS = {
  silver: '#b0e2ff',
  champagne: '#ffe394',
  rose: '#ffa3ce',
  emerald: '#82f5c7',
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

test('T2: intro skips on touch, themes switch and persist, menu auto-hides and re-opens', { timeout: 240000 }, async () => {
  const server = createWebServer({ root: path.join(ROOT, 'web') });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const port = server.address().port;
  const url = `http://127.0.0.1:${port}/index.html`;
  const page = await launchEdgePage({ url, width: 393, height: 873, deviceScaleFactor: 2.75, mobile: true });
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

    // 2) 极简菜单雏形：默认收起、只包含主题选项；点右上角呼出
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
    assert.deepEqual(initial.themes, ['silver', 'champagne', 'rose', 'emerald']);
    assert.ok(!/照片|音乐|手势|翻转|画质|重播|重置/.test(initial.text), `menu exposes out-of-scope entries: ${initial.text}`);

    await tap(page.cdp, initial.btn.x, initial.btn.y);
    await waitFor(
      () => page.cdp.evaluate(`!document.getElementById('controlDock').classList.contains('ui-hidden')`),
      5000, 100, 'menu open from corner',
    );

    // 3) 四套主题均可切换，视觉变量与本地存储同步
    for (const theme of ['champagne', 'rose', 'emerald', 'silver', 'rose']) {
      await tapElement(page, `#themeGroup [data-theme="${theme}"]`);
      await waitFor(
        () => page.cdp.evaluate(`document.documentElement.dataset.theme === ${JSON.stringify(theme)}`),
        5000, 100, `theme ${theme} applied`,
      );
      const state = await page.cdp.evaluate(`(() => ({
        accent: getComputedStyle(document.documentElement).getPropertyValue('--accent').trim(),
        active: [...document.querySelectorAll('#themeGroup .pill.active')].map((b) => b.dataset.theme),
        stored: JSON.parse(localStorage.getItem('starlight.settings.v1') || 'null'),
      }))()`);
      assert.equal(state.accent, ACCENTS[theme], `accent for ${theme}`);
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
      () => page.cdp.evaluate(`document.documentElement.dataset.theme === 'rose'`),
      10000, 100, 'persisted theme applied after reload',
    );
    const restored = await page.cdp.evaluate(`(() => ({
      accent: getComputedStyle(document.documentElement).getPropertyValue('--accent').trim(),
      active: [...document.querySelectorAll('#themeGroup .pill.active')].map((b) => b.dataset.theme),
      hidden: document.getElementById('controlDock').classList.contains('ui-hidden'),
    }))()`);
    assert.equal(restored.accent, ACCENTS.rose);
    assert.deepEqual(restored.active, ['rose']);
    assert.equal(restored.hidden, true, 'menu should start hidden after reload');

    // 5) 菜单数秒无操作自动隐藏；操作会重置计时；点角落可再次呼出
    await tapElement(page, '#toggleUiBtn');
    await waitFor(
      () => page.cdp.evaluate(`!document.getElementById('controlDock').classList.contains('ui-hidden')`),
      5000, 100, 'menu open after reload',
    );
    await delay(2200);
    await tapElement(page, '.dock-title');
    assert.equal(
      await page.cdp.evaluate(`!document.getElementById('controlDock').classList.contains('ui-hidden')`),
      true,
      'interaction inside menu should reset auto-hide timer',
    );
    await delay(2500);
    assert.equal(
      await page.cdp.evaluate(`!document.getElementById('controlDock').classList.contains('ui-hidden')`),
      true,
      'menu should still be visible before idle timeout since last interaction',
    );
    await waitFor(
      () => page.cdp.evaluate(`document.getElementById('controlDock').classList.contains('ui-hidden')`),
      5000, 100, 'menu auto hidden',
    );
    await tapElement(page, '#toggleUiBtn');
    await waitFor(
      () => page.cdp.evaluate(`!document.getElementById('controlDock').classList.contains('ui-hidden')`),
      5000, 100, 'menu re-opened from corner',
    );

    assert.deepEqual(page.errors, [], `browser errors:\n${page.errors.join('\n')}`);
  } finally {
    await page.close();
    await new Promise((resolve) => server.close(resolve));
  }
});
