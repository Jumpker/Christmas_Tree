#!/usr/bin/env node
// 一条命令构建 Release APK：
//   1. 把工作区 web/ 同步进 Android assets（唯一 Web 源码来源）
//   2. 调用 android/gradlew 离线构建 assembleRelease
//   3. 打印 APK 绝对路径
// 用法：
//   node scripts/build-apk.mjs                 # 默认 --offline（依赖需已在 Gradle 缓存中）
//   node scripts/build-apk.mjs --online        # 首次拉取依赖时使用
//   GRADLE_EXTRA_ARGS="-Dhttps.proxyHost=127.0.0.1 -Dhttps.proxyPort=7890" node scripts/build-apk.mjs --online
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const webDir = path.join(root, 'web');
const androidDir = path.join(root, 'android');
const assetsWebDir = path.join(androidDir, 'app', 'src', 'main', 'assets', 'web');

if (!existsSync(path.join(webDir, 'index.html'))) {
  console.error(`未找到 Web 资源目录：${webDir}`);
  process.exit(1);
}

// 1. 同步 web/ -> assets/web/（先清空，避免旧文件残留进 APK）
rmSync(assetsWebDir, { recursive: true, force: true });
mkdirSync(path.dirname(assetsWebDir), { recursive: true });
cpSync(webDir, assetsWebDir, { recursive: true });
console.log(`Synced ${webDir} -> ${assetsWebDir}`);

// 2. 环境兜底
const env = { ...process.env };
if (!env.JAVA_HOME && existsSync('D:/Devtools/Java/Java17')) env.JAVA_HOME = 'D:/Devtools/Java/Java17';
if (!env.ANDROID_HOME && existsSync('D:/Devtools/Android/AndroidSDK')) env.ANDROID_HOME = 'D:/Devtools/Android/AndroidSDK';
if (!env.JAVA_HOME || !env.ANDROID_HOME) {
  console.error('需要 JAVA_HOME（JDK 17）与 ANDROID_HOME（Android SDK）环境变量');
  process.exit(1);
}

const offline = !process.argv.includes('--online');
const extraArgs = (process.env.GRADLE_EXTRA_ARGS || '').split(/\s+/).filter(Boolean);
const isWin = process.platform === 'win32';
const gradlew = path.join(androidDir, isWin ? 'gradlew.bat' : 'gradlew');
if (!existsSync(gradlew)) {
  console.error(`未找到 Gradle wrapper：${gradlew}`);
  process.exit(1);
}
const args = ['--no-daemon', 'assembleRelease', ...(offline ? ['--offline'] : []), ...extraArgs, '--console=plain'];
console.log(`> ${gradlew} ${args.join(' ')}`);

// 3. 构建（Windows 上通过 shell 运行 .bat；当前工作区路径不含空格）
const result = spawnSync(gradlew, args, { cwd: androidDir, env, stdio: 'inherit', shell: isWin });
if (result.status !== 0) {
  console.error(`Gradle 构建失败（exit ${result.status ?? 'unknown'}）`);
  process.exit(result.status ?? 1);
}

// 4. 打印产物路径
const apkDir = path.join(androidDir, 'app', 'build', 'outputs', 'apk', 'release');
const apks = existsSync(apkDir)
  ? readdirSync(apkDir).filter((f) => f.endsWith('.apk')).map((f) => path.join(apkDir, f))
  : [];
if (apks.length === 0) {
  console.error(`未找到 APK：${apkDir}`);
  process.exit(1);
}
for (const apk of apks) console.log(`APK: ${apk}`);
