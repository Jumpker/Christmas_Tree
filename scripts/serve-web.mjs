// 桌面调试用本地静态服务器：npm run dev:web
// 手机 WebView 壳内由原生层拦截同源请求读取 APK 资源，不走本服务器。
import http from 'node:http';
import path from 'node:path';
import { createReadStream, statSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const DEFAULT_ROOT = path.resolve(path.dirname(__filename), '..', 'web');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.wasm': 'application/wasm',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.task': 'application/octet-stream',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
};

export function createWebServer({ root = DEFAULT_ROOT } = {}) {
  const rootDir = path.resolve(root);
  return http.createServer((req, res) => {
    try {
      const method = req.method || 'GET';
      if (method !== 'GET' && method !== 'HEAD') {
        res.writeHead(405, { Allow: 'GET, HEAD' });
        res.end();
        return;
      }
      const url = new URL(req.url || '/', 'http://127.0.0.1');
      let rel;
      try {
        rel = decodeURIComponent(url.pathname);
      } catch {
        res.writeHead(400);
        res.end('Bad Request');
        return;
      }
      if (rel.includes('\0')) {
        res.writeHead(400);
        res.end('Bad Request');
        return;
      }
      const filePath = path.resolve(rootDir, '.' + rel);
      if (filePath !== rootDir && !filePath.startsWith(rootDir + path.sep)) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }
      let target = filePath;
      if (!existsSync(target)) {
        res.writeHead(404);
        res.end('Not Found');
        return;
      }
      if (statSync(target).isDirectory()) target = path.join(target, 'index.html');
      if (!existsSync(target) || !statSync(target).isFile()) {
        res.writeHead(404);
        res.end('Not Found');
        return;
      }
      const stat = statSync(target);
      const type = MIME[path.extname(target).toLowerCase()] || 'application/octet-stream';
      res.writeHead(200, {
        'Content-Type': type,
        'Content-Length': stat.size,
        'Cache-Control': 'no-store',
      });
      if (method === 'HEAD') {
        res.end();
        return;
      }
      createReadStream(target).pipe(res);
    } catch (err) {
      res.writeHead(500);
      res.end('Internal Server Error');
    }
  });
}

function startCli() {
  const portArg = process.argv.find((a) => a.startsWith('--port='));
  const port = portArg ? Number(portArg.split('=')[1]) : Number(process.env.PORT || 8932);
  const server = createWebServer();
  server.listen(port, '127.0.0.1', () => {
    console.log(`Starlight web dev server: http://127.0.0.1:${port}/`);
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) startCli();
