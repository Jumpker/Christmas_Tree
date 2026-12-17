// 浏览器层集成测试共用的触摸/菜单/截图辅助（依赖 Edge CDP page 对象）
import path from 'node:path';
import assert from 'node:assert/strict';
import { ROOT } from './browser-app.mjs';
import { waitFor, delay, savePng } from './edge.mjs';
import { decodePng } from './png.mjs';

export const OVERLAYS = '.top-header, .dock-tab, .dock, .toast';

export async function tap(cdp, x, y) {
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

export async function dragTouch(cdp, x0, y0, x1, y1, steps = 8) {
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y: y0, id: 1 }] });
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ x: x0 + (x1 - x0) * t, y: y0 + (y1 - y0) * t, id: 1 }],
    });
    await delay(25);
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

export async function elementCenter(page, selector) {
  const p = await page.cdp.evaluate(`(() => {
    const el = document.querySelector(${JSON.stringify(selector)});
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  })()`);
  assert.ok(p, `element not found: ${selector}`);
  return p;
}

export async function tapElement(page, selector) {
  const p = await elementCenter(page, selector);
  await tap(page.cdp, p.x, p.y);
}

// 在页面内同步派发 pointerdown（与真实触摸同一条监听路径），避免软件渲染卡顿下与计时器竞争
export async function dispatchPointer(page, x, y, selector) {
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

export async function menuHidden(page) {
  return page.cdp.evaluate(`document.getElementById('controlDock').classList.contains('ui-hidden')`);
}

export async function openMenu(page) {
  if (await menuHidden(page)) {
    await tapElement(page, '#toggleUiBtn');
    await waitFor(async () => !(await menuHidden(page)), 5000, 100, 'menu opened');
  }
  await waitFor(async () => !(await menuHidden(page)), 2000, 50, 'menu still open');
}

export async function skipIntro(page) {
  await tap(page.cdp, 196, 480);
  await waitFor(
    () => page.cdp.evaluate(`document.getElementById('canvas-container').dataset.starlightIntro === 'done'`),
    10000, 100, 'intro skipped',
  );
}

export async function cleanShot(page, name) {
  await page.cdp.evaluate(`(() => {
    for (const el of document.querySelectorAll(${JSON.stringify(OVERLAYS)})) el.style.visibility = 'hidden';
    return true;
  })()`);
  await delay(100);
  const shot = await page.cdp.send('Page.captureScreenshot', { format: 'png' });
  await page.cdp.evaluate(`(() => {
    for (const el of document.querySelectorAll(${JSON.stringify(OVERLAYS)})) el.style.visibility = '';
    return true;
  })()`);
  if (name) savePng(shot.data, path.join(ROOT, 'artifacts', name));
  return decodePng(Buffer.from(shot.data, 'base64'));
}
