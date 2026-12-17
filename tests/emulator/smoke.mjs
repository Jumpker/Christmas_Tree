#!/usr/bin/env node
// 模拟器冒烟测试（T1）：
//   adb install -> 飞行模式离线 -> 冷启动 -> 等待开场完成日志 -> 截图断言
//   -> 竖屏锁验证（尝试强制横屏）-> 沉浸/常亮窗口标志 -> 返回键退出
// 前置：已启动模拟器（默认 emulator-5554，可用 ANDROID_SERIAL 指定）且已构建 APK。
// 用法：node tests/emulator/smoke.mjs [--apk <path>]
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { decodePng, brightnessStats } from '../helpers/png.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const sdk = process.env.ANDROID_HOME || 'D:/Devtools/Android/AndroidSDK';
const adbExe =
  process.env.ADB ||
  path.join(sdk, 'platform-tools', process.platform === 'win32' ? 'adb.exe' : 'adb');
const serial = process.env.ANDROID_SERIAL || 'emulator-5554';
const PACKAGE = 'com.jumpker.christmastree';
const COMPONENT = `${PACKAGE}/.MainActivity`;
const apkArgIndex = process.argv.indexOf('--apk');
const apk =
  apkArgIndex >= 0
    ? path.resolve(process.argv[apkArgIndex + 1])
    : path.join(root, 'android', 'app', 'build', 'outputs', 'apk', 'release', 'app-release.apk');
const artifact = path.join(root, 'artifacts', 't1-emulator-smoke.png');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const adb = (args, options = {}) => {
  const result = spawnSync(adbExe, ['-s', serial, ...args], {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    ...options,
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`adb ${args.join(' ')} 失败（exit ${result.status}）：${String(result.stderr || '').trim()}`);
  }
  return String(result.stdout ?? '').replace(/\r/g, '');
};
const shell = (command) => adb(['shell', command]);

async function waitFor(check, timeoutMs, label) {
  const startedAt = Date.now();
  for (;;) {
    if (await check()) return;
    if (Date.now() - startedAt > timeoutMs) throw new Error(`等待「${label}」超时（${timeoutMs}ms）`);
    await sleep(1000);
  }
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function findAapt() {
  const buildTools = path.join(sdk, 'build-tools');
  if (!existsSync(buildTools)) return null;
  for (const version of readdirSync(buildTools).sort().reverse()) {
    const candidate = path.join(buildTools, version, process.platform === 'win32' ? 'aapt.exe' : 'aapt');
    if (existsSync(candidate)) return candidate;
  }
  return null;
}

async function main() {
  assert(existsSync(apk), `未找到 APK：${apk}（先运行 npm run build:apk）`);

  // 先以忽略管道的方式拉起 adb server，避免 daemon 继承 stdio 导致命令挂起
  spawnSync(adbExe, ['start-server'], { stdio: 'ignore', timeout: 30000 });

  await waitFor(
    () => spawnSync(adbExe, ['devices'], { encoding: 'utf8' }).stdout?.includes(`${serial}\tdevice`),
    60000,
    `模拟器 ${serial} 在线`,
  );
  console.log(`✓ 模拟器在线：${serial}`);

  // 1) APK 本身不含 INTERNET 权限
  const aapt = findAapt();
  if (aapt) {
    const permissions = spawnSync(aapt, ['dump', 'permissions', apk], { encoding: 'utf8' }).stdout || '';
    assert(!/uses-permission:\s*name='android\.permission\.INTERNET'/.test(permissions), 'APK 声明了 INTERNET 权限');
    console.log('✓ APK 未声明 INTERNET 权限');
  } else {
    console.log('· 未找到 aapt，跳过 APK 权限检查');
  }

  const install = spawnSync(adbExe, ['-s', serial, 'install', '-r', apk], {
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
  });
  assert(install.status === 0 && /Success/.test(install.stdout || ''), `安装 APK 失败：${install.stdout}${install.stderr}`);
  console.log('✓ APK 安装成功');

  // 2) 飞行模式 + 关闭 Wi-Fi/数据，证明完全离线可启动
  shell('cmd connectivity airplane-mode enable');
  shell('svc wifi disable');
  shell('svc data disable');
  await sleep(1500);
  assert((shell('settings get global airplane_mode_on').trim() === '1'), '飞行模式未开启');
  console.log('✓ 已开启飞行模式（Wi-Fi/数据关闭）');

  // 3) 冷启动并等待 WebView 内场景开场完成日志
  adb(['logcat', '-c']);
  shell(`am force-stop ${PACKAGE}`);
  await sleep(500);
  adb(['shell', 'am', 'start', '-W', '-n', COMPONENT]);

  const readConsole = () => adb(['logcat', '-d', '-s', 'StarlightWeb:*']);
  await waitFor(() => readConsole().includes('[starlight] intro-complete'), 180000, 'WebView 场景开场完成');
  const logs = readConsole();
  assert(logs.includes('[starlight] scene-ready'), '未看到 scene-ready 日志');
  const errorLines = logs
    .split('\n')
    .filter((line) => line.includes('StarlightWeb') && /console\.ERROR|Uncaught/i.test(line));
  assert(errorLines.length === 0, `页面存在 console 错误：\n${errorLines.slice(0, 5).join('\n')}`);
  console.log('✓ WebView 离线加载完成，场景渲染无 console 错误');

  // 4) 窗口标志：常亮 + 全屏，且应用在前台
  const windowFocus = shell('dumpsys window');
  assert(/mCurrentFocus=Window\{[^}]*com\.jumpker\.christmastree\/com\.jumpker\.christmastree\.MainActivity\}/.test(windowFocus), '应用未在前台');
  const windows = shell('dumpsys window windows');
  const anchor = windows.indexOf(`${PACKAGE}/${PACKAGE}.MainActivity}`);
  assert(anchor >= 0, 'dumpsys 中未找到应用窗口');
  const appWindowBlock = windows.slice(Math.max(0, anchor - 300), anchor + 2500);
  assert(appWindowBlock.includes('KEEP_SCREEN_ON'), '窗口缺少 FLAG_KEEP_SCREEN_ON');
  assert(appWindowBlock.includes('FULLSCREEN') && appWindowBlock.includes('LAYOUT_IN_SCREEN'), '窗口不是全屏布局');
  console.log('✓ 窗口标志含 KEEP_SCREEN_ON / FULLSCREEN / LAYOUT_IN_SCREEN');

  // 5) 竖屏锁：强制系统 user_rotation=1（横屏朝向），应用仍保持 ROTATION_0 + PORTRAIT
  shell('settings put system accelerometer_rotation 0');
  shell('settings put system user_rotation 1');
  await sleep(2500);
  const displays = shell('dumpsys window displays');
  assert(displays.includes('mCurrentRotation=ROTATION_0'), '强制横屏后显示旋转未保持 ROTATION_0');
  const activities = shell('dumpsys activity activities');
  assert(activities.includes('requestedOrientation=SCREEN_ORIENTATION_PORTRAIT'), 'Activity 未请求竖屏');
  assert(/mCurrentFocus=Window\{[^}]*com\.jumpker\.christmastree/.test(shell('dumpsys window')), '旋转测试后应用不在前台');
  shell('settings put system user_rotation 0');
  shell('settings put system accelerometer_rotation 1');
  await sleep(1000);
  console.log('✓ 强制横屏后应用仍锁定竖屏（ROTATION_0 / SCREEN_ORIENTATION_PORTRAIT）');

  // 6) 截图并做画面断言（顶部无状态栏、树体在竖屏中央完整可见）
  const shot = spawnSync(adbExe, ['-s', serial, 'exec-out', 'screencap', '-p'], {
    encoding: 'buffer',
    maxBuffer: 64 * 1024 * 1024,
  });
  assert(shot.status === 0 && shot.stdout && shot.stdout.length > 1000, '截图失败');
  mkdirSync(path.dirname(artifact), { recursive: true });
  writeFileSync(artifact, shot.stdout);
  const png = decodePng(shot.stdout);
  assert(png.width < png.height, `截图不是竖屏：${png.width}x${png.height}`);
  const stats = {
    center: brightnessStats(png, { x0: 0.18, x1: 0.82, y0: 0.08, y1: 0.9 }),
    crown: brightnessStats(png, { x0: 0.3, x1: 0.7, y0: 0.1, y1: 0.42 }),
    body: brightnessStats(png, { x0: 0.25, x1: 0.75, y0: 0.45, y1: 0.9 }),
    topStrip: brightnessStats(png, { x0: 0, x1: 1, y0: 0, y1: 0.02 }),
  };
  assert(stats.center.bright > 150000, `中央区域亮像素不足：${stats.center.bright}`);
  assert(stats.crown.bright > 30000, `树冠亮像素不足：${stats.crown.bright}`);
  assert(stats.body.bright > 80000, `树身亮像素不足：${stats.body.bright}`);
  assert(stats.topStrip.brightRatio < 0.015, `顶部状态栏区域未隐藏（亮像素占比 ${stats.topStrip.brightRatio.toFixed(4)}）`);
  console.log(`✓ 截图 ${png.width}x${png.height}：树体可见、顶部无状态栏（topStrip=${stats.topStrip.brightRatio.toFixed(4)}）-> ${artifact}`);

  // 7) 返回键退出（WebView 没有可返回历史时结束 Activity）
  shell('input keyevent 4');
  await sleep(1500);
  const afterBack = shell('dumpsys window');
  assert(!/mCurrentFocus=Window\{[^}]*com\.jumpker\.christmastree/.test(afterBack), '按返回键后应用未退出');
  console.log('✓ 按返回键退出到桌面');

  console.log('\n模拟器冒烟测试全部通过。');
}

try {
  await main();
} catch (error) {
  console.error(`✗ 冒烟测试失败：${error.message}`);
  process.exitCode = 1;
} finally {
  try {
    shell('settings put system user_rotation 0');
    shell('settings put system accelerometer_rotation 1');
    shell('cmd connectivity airplane-mode disable');
    shell('svc wifi enable');
  } catch {}
}
