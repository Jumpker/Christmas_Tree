import test from 'node:test';
import assert from 'node:assert/strict';
import { openAppPage } from '../helpers/browser-app.mjs';
import { waitFor, delay } from '../helpers/edge.mjs';
import { brightCentroid, verticalProfile, pearson, frameDiff } from '../helpers/png.mjs';
import {
  tap, tapElement, dragTouch, openMenu, menuHidden, skipIntro, cleanShot,
} from '../helpers/ui.mjs';
import { SETTINGS_KEY, DEFAULT_SETTINGS } from '../../web/js/settings.js';

const TREE_REGION = { x0: 0.08, x1: 0.92, y0: 0.06, y1: 0.96 };

async function uiLayout(page) {
  return page.cdp.evaluate(`(() => {
    const rect = (sel) => {
      const r = document.querySelector(sel).getBoundingClientRect();
      return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) };
    };
    return { header: rect('.top-header'), toggle: rect('#toggleUiBtn') };
  })()`);
}

test('T3: flip rotates 3D scene only and persists, reset restores defaults, drag rotates, buttons act', { timeout: 420000 }, async () => {
  const { page, close } = await openAppPage();
  try {
    await waitFor(
      () => page.infos.some((l) => l.includes('[starlight] scene-ready')),
      30000, 200, 'scene-ready log',
    );
    await skipIntro(page);
    await delay(700);

    // 0) 菜单包含 T3 入口，且不含 T4/T5/照片/音乐入口
    await openMenu(page);
    const menu = await page.cdp.evaluate(`(() => ({
      ids: ['flipBtn', 'replayBtn', 'resetBtn', 'gatherBtn', 'scatterBtn', 'rainBtn', 'fireworkBtn']
        .filter((id) => document.getElementById(id)),
      text: document.getElementById('controlDock').textContent,
    }))()`);
    assert.equal(menu.ids.length, 7, `missing T3 menu buttons: ${menu.ids.join(',')}`);
    assert.ok(!/照片|音乐|手势|画质/.test(menu.text), `menu exposes later-ticket entries: ${menu.text}`);

    // 1) 翻转：3D 画面上下颠倒，UI 文字/按钮保持正向；翻转状态持久化
    // 先收起菜单再记录 UI 基线（菜单展开时右上角按钮会按设计平移 12px）
    await tapElement(page, '#closeDockBtn');
    await waitFor(async () => menuHidden(page), 5000, 100, 'menu closed before layout baseline');
    await delay(400);
    const upright = await cleanShot(page, 't3-upright.png');
    const upCentroid = brightCentroid(upright, TREE_REGION);
    const upProfile = verticalProfile(upright, TREE_REGION);
    const uiBefore = await uiLayout(page);
    assert.ok(uiBefore.header.y < 40, `header should stay top-aligned: ${JSON.stringify(uiBefore.header)}`);

    await openMenu(page);
    await tapElement(page, '#flipBtn');
    await waitFor(
      () => page.cdp.evaluate(`document.documentElement.dataset.flip === 'true'`),
      5000, 100, 'flip applied',
    );
    await delay(600);
    const flipState = await page.cdp.evaluate(`(() => ({
      pressed: document.getElementById('flipBtn').getAttribute('aria-pressed'),
      active: document.getElementById('flipBtn').classList.contains('active'),
      stored: JSON.parse(localStorage.getItem(${JSON.stringify(SETTINGS_KEY)}) || 'null'),
    }))()`);
    assert.equal(flipState.pressed, 'true');
    assert.equal(flipState.active, true);
    assert.deepEqual(flipState.stored, { theme: 'silver', flip: true });

    // 收起菜单后再比较 UI 位置（菜单展开时右上角按钮会按设计平移 12px；软件渲染下等 CSS 过渡完成）
    await tapElement(page, '#closeDockBtn');
    await waitFor(async () => menuHidden(page), 5000, 100, 'menu closed before layout check');
    await waitFor(
      async () => JSON.stringify(await uiLayout(page)) === JSON.stringify(uiBefore),
      5000, 100, 'UI layout restored after closing menu (must not rotate on flip)',
    );

    const flipped = await cleanShot(page, 't3-flipped.png');
    const flipCentroid = brightCentroid(flipped, TREE_REGION);
    const flipProfile = verticalProfile(flipped, TREE_REGION);
    const symmetry = pearson(flipProfile, [...upProfile].reverse());
    console.log('[t3] centroid upright=%s flipped=%s symmetry=%s', upCentroid.y.toFixed(3), flipCentroid.y.toFixed(3), symmetry.toFixed(3));
    assert.ok(upCentroid.y > 0.52, `upright tree mass should sit in the lower half, got ${upCentroid.y}`);
    assert.ok(Math.abs(flipCentroid.y - (1 - upCentroid.y)) < 0.07, `flipped centroid ${flipCentroid.y} should mirror ${1 - upCentroid.y}`);
    assert.ok(symmetry > 0.75, `flipped frame should mirror upright vertical profile, symmetry=${symmetry}`);

    // 2) 翻转跨刷新保留
    await page.cdp.send('Page.reload');
    await waitFor(
      () => page.infos.filter((l) => l.includes('[starlight] scene-ready')).length >= 2,
      30000, 200, 'scene-ready after reload',
    );
    await waitFor(
      () => page.cdp.evaluate(`document.documentElement.dataset.flip === 'true'`),
      5000, 100, 'flip restored after reload',
    );
    await skipIntro(page);
    await delay(600);
    const reloaded = await cleanShot(page, 't3-flipped-reloaded.png');
    const reloadCentroid = brightCentroid(reloaded, TREE_REGION);
    console.log('[t3] reloaded flipped centroid=%s', reloadCentroid.y.toFixed(3));
    assert.ok(reloadCentroid.y < 0.48, `flip should survive reload, centroid=${reloadCentroid.y}`);
    assert.equal(
      await page.cdp.evaluate(`document.getElementById('flipBtn').getAttribute('aria-pressed')`),
      'true',
      'flip button state should reflect persisted flip',
    );

    // 2b) 翻转状态下触摸拖拽仍能旋转树（方向补偿由 rotation.js 单测覆盖）
    const flipDragBefore = await cleanShot(page, 't3-flipped-before-drag.png');
    await dragTouch(page.cdp, 300, 480, 90, 480);
    await delay(1200);
    const flipDragAfter = await cleanShot(page, 't3-flipped-after-drag.png');
    const flipDragDiff = frameDiff(flipDragBefore, flipDragAfter, TREE_REGION);
    console.log('[t3] flipped drag diff mean=%s changed=%s', flipDragDiff.mean.toFixed(4), flipDragDiff.changedRatio.toFixed(3));
    assert.ok(flipDragDiff.changedRatio > 0.08, `drag while flipped should rotate the tree, changed=${flipDragDiff.changedRatio}`);

    // 3) 重置：恢复默认主题与未翻转，并持久化
    await openMenu(page);
    await tapElement(page, '#resetBtn');
    await waitFor(
      () => page.cdp.evaluate(`document.documentElement.dataset.flip === 'false' && document.documentElement.dataset.theme === 'silver'`),
      5000, 100, 'defaults applied',
    );
    assert.deepEqual(
      await page.cdp.evaluate(`JSON.parse(localStorage.getItem(${JSON.stringify(SETTINGS_KEY)}))`),
      DEFAULT_SETTINGS,
    );
    await delay(700);
    const resetPng = await cleanShot(page, 't3-reset.png');
    const resetCentroid = brightCentroid(resetPng, TREE_REGION);
    console.log('[t3] reset centroid=%s', resetCentroid.y.toFixed(3));
    assert.ok(resetCentroid.y > 0.52, `reset should restore upright tree, centroid=${resetCentroid.y}`);

    // 4) 触摸拖拽旋转树：画面相对拖拽前明显变化
    const beforeDrag = await cleanShot(page, 't3-before-drag.png');
    await dragTouch(page.cdp, 90, 500, 300, 500);
    await delay(1300);
    const afterDrag = await cleanShot(page, 't3-after-drag.png');
    const dragDiff = frameDiff(beforeDrag, afterDrag, TREE_REGION);
    console.log('[t3] drag diff mean=%s changed=%s', dragDiff.mean.toFixed(4), dragDiff.changedRatio.toFixed(3));
    assert.ok(dragDiff.changedRatio > 0.1, `drag should visibly rotate the tree, changed=${dragDiff.changedRatio}`);

    // 5) 重播开场：回到 playing，可再次触摸跳过并进入 done
    await openMenu(page);
    await tapElement(page, '#replayBtn');
    await waitFor(
      () => page.cdp.evaluate(`document.getElementById('canvas-container').dataset.starlightIntro === 'playing'`),
      5000, 100, 'replay sets intro playing',
    );
    await skipIntro(page);
    assert.ok(page.infos.filter((l) => l.includes('[starlight] intro-skipped')).length >= 2, 'replay then skip should log skipped again');

    // 6) 聚拢/散开：形态切换造成明显画面差异，聚拢后回落
    await openMenu(page);
    await tapElement(page, '#scatterBtn');
    await waitFor(() => page.infos.some((l) => l.includes('[starlight] action-scatter')), 5000, 100, 'scatter action');
    await delay(1500);
    const scattered = await cleanShot(page, 't3-scattered.png');
    const scatterDiff = frameDiff(beforeDrag, scattered, TREE_REGION);
    await openMenu(page);
    await tapElement(page, '#gatherBtn');
    await waitFor(() => page.infos.some((l) => l.includes('[starlight] action-gather')), 5000, 100, 'gather action');
    await delay(1500);
    const gathered = await cleanShot(page, 't3-gathered.png');
    const gatherVsScatter = frameDiff(scattered, gathered, TREE_REGION);
    console.log('[t3] scatter diff mean=%s changed=%s gatherVsScatter changed=%s',
      scatterDiff.mean.toFixed(4), scatterDiff.changedRatio.toFixed(3), gatherVsScatter.changedRatio.toFixed(3));
    assert.ok(scatterDiff.changedRatio > 0.08, `scatter should visibly change the scene, changed=${scatterDiff.changedRatio}`);
    assert.ok(gatherVsScatter.changedRatio > 0.08, `gather should visibly restore the tree, changed=${gatherVsScatter.changedRatio}`);

    // 7) 银河雨 / 烟花：按钮触发对应动作，并造成明显画面变化（不只是打日志）
    // 先截图再开菜单：cleanShot 在软件渲染下耗时较长，可能让菜单 4 秒无需操作自动收起
    const beforeRain = await cleanShot(page, 't3-before-rain.png');
    await openMenu(page);
    await tapElement(page, '#rainBtn');
    await waitFor(() => page.infos.some((l) => l.includes('[starlight] action-rain')), 5000, 100, 'rain action');
    await delay(700);
    const rainPng = await cleanShot(page, 't3-rain.png');
    const rainDiff = frameDiff(beforeRain, rainPng, TREE_REGION);
    console.log('[t3] rain diff mean=%s changed=%s', rainDiff.mean.toFixed(4), rainDiff.changedRatio.toFixed(3));
    assert.ok(rainDiff.changedRatio > 0.03, `rain should visibly change the scene, changed=${rainDiff.changedRatio}`);

    const beforeFirework = await cleanShot(page, 't3-before-firework.png');
    await openMenu(page);
    await tapElement(page, '#fireworkBtn');
    await waitFor(() => page.infos.some((l) => l.includes('[starlight] action-firework')), 5000, 100, 'firework action');
    await delay(700);
    const fireworkPng = await cleanShot(page, 't3-firework.png');
    const fireworkDiff = frameDiff(beforeFirework, fireworkPng, TREE_REGION);
    console.log('[t3] firework diff mean=%s changed=%s', fireworkDiff.mean.toFixed(4), fireworkDiff.changedRatio.toFixed(3));
    assert.ok(fireworkDiff.changedRatio > 0.03, `firework should visibly change the scene, changed=${fireworkDiff.changedRatio}`);

    // 8) 菜单自动收起仍然有效
    await openMenu(page);
    await waitFor(
      () => page.cdp.evaluate(`document.getElementById('controlDock').classList.contains('ui-hidden')`),
      7000, 100, 'menu auto hidden after idle',
    );

    assert.deepEqual(page.errors, [], `browser errors:\n${page.errors.join('\n')}`);
  } finally {
    await close();
  }
});
