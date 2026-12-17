// Edge headless + CDP 驱动（无第三方依赖）：用于手机竖屏视口下的真实 WebGL 冒烟。
import { spawn } from 'node:child_process';
import { mkdtempSync, existsSync, readFileSync, rmSync, mkdirSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const DEFAULT_EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';

function delay(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function waitFor(fn, timeoutMs, intervalMs = 100, label = 'condition') {
  const deadline = Date.now() + timeoutMs;
  let lastErr;
  while (Date.now() < deadline) {
    try {
      const v = await fn();
      if (v) return v;
    } catch (err) {
      lastErr = err;
    }
    await delay(intervalMs);
  }
  throw new Error(`timed out waiting for ${label}${lastErr ? `: ${lastErr.message}` : ''}`);
}

class CdpConnection {
  constructor(wsUrl) {
    this.nextId = 1;
    this.pending = new Map();
    this.listeners = [];
    this.closed = false;
    this.ws = new WebSocket(wsUrl);
    this.openPromise = new Promise((resolve, reject) => {
      this.ws.addEventListener('open', () => resolve());
      this.ws.addEventListener('error', (e) => reject(new Error('CDP websocket error')));
    });
    this.ws.addEventListener('message', (event) => {
      let msg;
      try {
        msg = JSON.parse(typeof event.data === 'string' ? event.data : String(event.data));
      } catch {
        return;
      }
      if (msg.id) {
        const p = this.pending.get(msg.id);
        if (p) {
          this.pending.delete(msg.id);
          if (msg.error) p.reject(new Error(`${msg.error.message || 'CDP error'} (${msg.error.code})`));
          else p.resolve(msg.result);
        }
        return;
      }
      if (msg.method) {
        for (const l of this.listeners) l(msg.method, msg.params || {});
      }
    });
  }

  async ready() {
    await this.openPromise;
    return this;
  }

  onEvent(fn) {
    this.listeners.push(fn);
    return () => {
      const i = this.listeners.indexOf(fn);
      if (i >= 0) this.listeners.splice(i, 1);
    };
  }

  send(method, params = {}, timeoutMs = 30000) {
    if (this.closed) return Promise.reject(new Error('CDP connection closed'));
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`CDP timeout: ${method}`));
      }, timeoutMs);
      this.pending.set(id, {
        resolve: (v) => {
          clearTimeout(timer);
          resolve(v);
        },
        reject: (e) => {
          clearTimeout(timer);
          reject(e);
        },
      });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async evaluate(expression) {
    const res = await this.send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (res.exceptionDetails) {
      throw new Error(`evaluate failed: ${res.exceptionDetails.text || JSON.stringify(res.exceptionDetails)}`);
    }
    return res.result?.value;
  }

  close() {
    this.closed = true;
    try {
      this.ws.close();
    } catch {}
  }
}

export async function launchEdgePage({
  url,
  width = 393,
  height = 873,
  deviceScaleFactor = 2.75,
  mobile = true,
  edgePath = process.env.MSEDGE_PATH || DEFAULT_EDGE,
  userDataDir = mkdtempSync(path.join(os.tmpdir(), 'starlight-edge-')),
  headless = true,
  extraArgs = [],
} = {}) {
  if (!existsSync(edgePath)) throw new Error(`Edge not found: ${edgePath}`);
  const args = [
    ...(headless ? ['--headless=new'] : []),
    '--remote-debugging-port=0',
    `--user-data-dir=${userDataDir}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-extensions',
    '--disable-background-networking',
    '--disable-component-update',
    '--mute-audio',
    '--autoplay-policy=no-user-gesture-required',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist',
    `--window-size=${width},${height}`,
    ...extraArgs,
    'about:blank',
  ];
  const child = spawn(edgePath, args, { stdio: 'ignore', windowsHide: true });

  const portFile = path.join(userDataDir, 'DevToolsActivePort');
  let port;
  try {
    const text = await waitFor(
      () => (existsSync(portFile) ? readFileSync(portFile, 'utf8') : ''),
      20000, 100, 'DevToolsActivePort',
    );
    port = Number(text.split(/\r?\n/)[0]);
    if (!port) throw new Error(`bad DevToolsActivePort: ${JSON.stringify(text)}`);
  } catch (err) {
    try { child.kill(); } catch {}
    throw err;
  }

  let pageTarget;
  try {
    pageTarget = await waitFor(
      async () => {
        const res = await fetch(`http://127.0.0.1:${port}/json/list`);
        const list = await res.json();
        return list.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
      },
      15000, 100, 'page target',
    );
  } catch (err) {
    try { child.kill(); } catch {}
    throw err;
  }

  const cdp = await new CdpConnection(pageTarget.webSocketDebuggerUrl).ready();
  const errors = [];
  const infos = [];
  cdp.onEvent((method, params) => {
    if (method === 'Runtime.exceptionThrown') {
      const d = params.exceptionDetails;
      errors.push(`exception: ${d.exception?.description || d.text || 'unknown'}`);
    } else if (method === 'Runtime.consoleAPICalled') {
      const text = (params.args || []).map((a) => a.value ?? a.description ?? '').join(' ');
      if (params.type === 'error') errors.push(`console.error: ${text}`);
      else infos.push(text);
    } else if (method === 'Log.entryAdded') {
      const e = params.entry || {};
      if (e.level === 'error') errors.push(`log.error: ${e.text}${e.url ? ` (${e.url})` : ''}`);
    }
  });

  await cdp.send('Runtime.enable');
  await cdp.send('Log.enable');
  await cdp.send('Page.enable');
  await cdp.send('Network.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width, height, deviceScaleFactor, mobile,
    screenWidth: width, screenHeight: height,
  });
  if (mobile) {
    await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  }
  await cdp.send('Page.navigate', { url });

  const close = async () => {
    cdp.close();
    if (process.platform === 'win32') {
      try {
        spawn('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true });
      } catch {}
    } else {
      try { child.kill('SIGKILL'); } catch {}
    }
    await delay(300);
    try { rmSync(userDataDir, { recursive: true, force: true }); } catch {}
  };

  return { cdp, child, errors, infos, close, port, userDataDir };
}

export function savePng(b64, filePath) {
  mkdirSync(path.dirname(filePath), { recursive: true });
  writeFileSync(filePath, Buffer.from(b64, 'base64'));
}

export { delay, waitFor };
