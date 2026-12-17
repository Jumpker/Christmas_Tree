import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createWebServer } from '../../scripts/serve-web.mjs';
import { launchEdgePage, waitFor, delay, savePng } from '../helpers/edge.mjs';
import { decodePng, brightnessStats } from '../helpers/png.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..', '..');

test('portrait phone viewport renders the starlight tree with no console errors', { timeout: 120000 }, async () => {
  const server = createWebServer({ root: path.join(ROOT, 'web') });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const port = server.address().port;
  const url = `http://127.0.0.1:${port}/index.html`;
  const page = await launchEdgePage({ url, width: 393, height: 873, deviceScaleFactor: 2.75, mobile: true });
  try {
    // 1) 页面进入场景初始化并打印 scene-ready 标记（证明 WebGL 场景已创建）
    await waitFor(
      () => page.infos.some((l) => l.includes('[starlight] scene-ready')),
      30000, 200, 'scene-ready log',
    );

    // 2) 等参考工程约 11 秒开场动画播完（领航星落定、树身长满）。
    // 软件渲染环境下帧率低，开场时间会按帧步进被拉长，所以等真实完成标记而不是固定睡眠。
    await waitFor(
      () => page.cdp.evaluate(`document.getElementById('canvas-container').dataset.starlightIntro === 'done'`),
      90000, 250, 'intro done marker',
    );
    await delay(350);

    const info = await page.cdp.evaluate(`(() => {
      const c = document.querySelector('#canvas-container canvas');
      const vw = window.innerWidth, vh = window.innerHeight;
      return {
        vw, vh, dpr: window.devicePixelRatio,
        title: document.title,
        lang: document.documentElement.lang,
        canvas: !!c,
        canvasW: c ? c.width : 0,
        canvasH: c ? c.height : 0,
        scrollW: document.documentElement.scrollWidth,
        scrollH: document.documentElement.scrollHeight,
        hasWebGL2: (() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } })(),
      };
    })()`);

    assert.equal(info.vw, 393);
    assert.equal(info.vh, 873);
    assert.equal(info.title, 'Merry Christmas · 星钻圣诞树');
    assert.ok(info.canvas, 'WebGL canvas should exist');
    assert.ok(info.canvasW >= 393 && info.canvasH >= 873, `canvas too small: ${info.canvasW}x${info.canvasH}`);
    assert.ok(info.scrollW <= info.vw + 1, `horizontal overflow: scrollW=${info.scrollW} vw=${info.vw}`);

    // 3) 截图并断言画面中央可见圣诞树（而不是黑屏/只有背景）
    const shot = await page.cdp.send('Page.captureScreenshot', { format: 'png' });
    const outPath = path.join(ROOT, 'artifacts', 't1-browser-portrait.png');
    savePng(shot.data, outPath);
    const png = decodePng(Buffer.from(shot.data, 'base64'));
    assert.ok(png.width >= 393 && png.height >= 873, `unexpected screenshot size ${png.width}x${png.height}`);
    const center = brightnessStats(png, { x0: 0.18, x1: 0.82, y0: 0.05, y1: 0.92 });
    assert.ok(center.bright > 500, `tree not visible enough: bright=${center.bright}, meanLuma=${center.meanLuma.toFixed(1)}`);

    // 竖屏约 84% 构图：树尖在标题下方（y≈0.085），树基在 y≈0.925 附近；
    // 树冠与树身都应清晰可见，且树尖区域位于画面上部而非被顶部裁掉。
    const crown = brightnessStats(png, { x0: 0.32, x1: 0.68, y0: 0.10, y1: 0.42 });
    assert.ok(crown.bright > 60, `upper tree crown too dark: ${crown.bright}`);
    const body = brightnessStats(png, { x0: 0.25, x1: 0.75, y0: 0.42, y1: 0.88 });
    assert.ok(body.bright > 300, `lower tree body too dark: ${body.bright}`);
    // 最顶部一条（标题之上）应是深色星空，证明场景没有顶到屏幕外
    const topStrip = brightnessStats(png, { x0: 0.3, x1: 0.7, y0: 0.0, y1: 0.025 });
    assert.ok(topStrip.brightRatio < 0.05, `top strip should stay dark, got ${topStrip.brightRatio}`);

    // 4) 无任何 console.error / 未捕获异常 / 资源加载错误
    assert.deepEqual(page.errors, [], `browser errors:\n${page.errors.join('\n')}`);
  } finally {
    await page.close();
    await new Promise((resolve) => server.close(resolve));
  }
});
