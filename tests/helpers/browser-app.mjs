import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createWebServer } from '../../scripts/serve-web.mjs';
import { launchEdgePage } from './edge.mjs';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

// 启动本地静态服务并以手机竖屏视口打开 web/index.html；调用方负责 finally 中 await close()
export async function openAppPage() {
  const server = createWebServer({ root: path.join(ROOT, 'web') });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const url = `http://127.0.0.1:${server.address().port}/index.html`;
  const page = await launchEdgePage({ url, width: 393, height: 873, deviceScaleFactor: 2.75, mobile: true });
  return {
    page,
    url,
    async close() {
      await page.close();
      await new Promise((resolve) => server.close(resolve));
    },
  };
}
