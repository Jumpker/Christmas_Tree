# 星钻圣诞树 · Christmas Tree

面向小米 14（20:9 竖屏）的伪全息星钻圣诞树 Android 应用：一个极简 Android WebView 壳承载本地打包的 Three.js + GLSL 场景（参考并改造自 [diamond-starlight-tree](https://github.com/Caleb-Freya/diamond-starlight-tree)），完全离线运行，APK 不申请任何权限。

- 硬件与光路设计：[docs/design.md](docs/design.md)
- 物料清单：[docs/bom.md](docs/bom.md)
- 调研笔记：[docs/research/](docs/research/)
- 规格与实施票（GitHub Issues）：规格 [#13](https://github.com/Jumpker/Christmas_Tree/issues/13)，实施票 [#14](https://github.com/Jumpker/Christmas_Tree/issues/14) ~ [#19](https://github.com/Jumpker/Christmas_Tree/issues/19)

## 目录结构

| 路径 | 说明 |
| --- | --- |
| `web/` | 手机端 Web 场景（参考工程的改造版，APK 的唯一 Web 源码） |
| `third_party/diamond-starlight-tree/` | 参考工程原始副本（保留 MIT 许可与素材） |
| `android/` | Android WebView 壳（Java）+ Gradle 工程 + 固定签名密钥 |
| `scripts/` | `serve-web.mjs`（本地调试服务）、`build-apk.mjs`（一键构建 APK）、`generate-icons.ps1`（生成启动图标） |
| `tests/` | 单测（构图/设置/方向映射纯函数）、浏览器无头测试（Edge + CDP）、模拟器冒烟测试（adb） |
| `artifacts/` | 测试截图等产物（已 gitignore） |

## 开发与构建

环境：Node.js（≥ 22）、JDK 17（`JAVA_HOME`）、Android SDK（`ANDROID_HOME`，compileSdk 36 / build-tools 36.0.0）。首次解析依赖需要访问 Maven/Gradle（或本机已有 `~/.gradle` 缓存）。

```bash
# 1) 在桌面浏览器调试 Web 场景（静态服务 web/，默认 http://127.0.0.1:8932/）
npm run dev:web

# 2) 构建 release APK（默认离线；脚本会先把 web/ 同步到 android/app/src/main/assets/web/）
npm run build:apk
# 输出：android/app/build/outputs/apk/release/app-release.apk
```

- 依赖未缓存时先在线解析一次：`node scripts/build-apk.mjs --online`
- 本机网络需要代理时：`GRADLE_OPTS="-Dhttps.proxyHost=127.0.0.1 -Dhttps.proxyPort=7890 -Dhttp.proxyHost=127.0.0.1 -Dhttp.proxyPort=7890" node scripts/build-apk.mjs --online`
- `JAVA_HOME` / `ANDROID_HOME` 未设置时脚本会按本机开发环境路径兜底，也可自行设置环境变量。
- 固定签名：`android/keystore/christmastree-release.jks`（别名/口令见 `android/keystore.properties`）。签名证书 SHA-256：`6b2389eceb2bf3c4ab91e2c8b6f3f19939421d2ad1cda9d7a0b79a9a2bfc5478`。后续版本必须使用同一密钥才能覆盖安装。

## 测试

```bash
npm run test:unit      # 构图/设置持久化/方向映射纯函数单测（node --test）
npm run test:browser   # headless Edge 集成测试：竖屏渲染、开场跳过、主题/翻转持久化、重置、触摸拖拽旋转、聚拢/散开/银河雨/烟花按钮、菜单自动收起（软件渲染约 2~3 分钟）
npm run test:emulator  # 模拟器冒烟（需先构建 APK 并启动模拟器，默认 emulator-5554，可用 ANDROID_SERIAL 指定）
```

- 浏览器测试需要 headless Edge 能正常启动（若在受限沙箱中运行，需放行浏览器进程权限）。
- 模拟器冒烟流程：安装 APK → 飞行模式 + 关闭 Wi-Fi/数据 → 冷启动 → 检查 WebView 无 console 错误并等待开场完成日志 → 校验常亮/全屏窗口标志 → 强制横屏仍锁定竖屏 → 截图断言（顶部无状态栏、树体可见）→ 按返回键退出。截图输出到 `artifacts/t1-emulator-smoke.png`。

## 安装到真机

把 `android/app/build/outputs/apk/release/app-release.apk` 拷贝到手机（小米 14 目标机 / 荣耀 80GT 测试机）点击安装，按系统提示允许「安装未知来源应用」。安装包无任何 Android 权限（包括网络权限），所有资源内置在 APK 中。

## 当前进度（规格 #13）

- [x] T1 #14 最小可安装竖屏树 APK：Android WebView 壳 + 竖屏自适应构图 + 构建脚本 + 浏览器/模拟器验收（已通过单测、Edge 竖屏渲染测试、Pixel 8a 模拟器离线冒烟）
- [x] T2 #15 开场动画与主题切换（含持久化）：11 秒开场（触摸跳过、不循环）+ 四主题切换（`localStorage` 持久化）+ 极简自动收起菜单（4s 无操作收起，右上角呼出）
- [x] T3 #16 极简菜单完善、画面翻转与触摸兜底：翻转仅旋转 3D 画面 180°（UI 保持正向）并持久化；重播开场/重置设置；触摸拖拽旋转（翻转后方向映射一致）；聚拢/散开/银河雨/烟花按钮（已通过单测、Edge 浏览器集成测试）
- [ ] T4 #17 前摄手势识别、限流、权限与动作映射
- [ ] T5 #18 画质档位与自适应性能
- [ ] T6 #19 荣耀 80GT 真机验收与最终交付

## 许可

本项目以 **GNU GPL v3.0** 发布，见 [LICENSE](LICENSE)。第三方组件（diamond-starlight-tree、Three.js、MediaPipe 等）的许可与全文见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。
