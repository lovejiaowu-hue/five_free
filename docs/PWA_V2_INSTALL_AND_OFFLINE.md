# Five Free · PWA V2.0

## 目标

将 Five Free 从普通 GitHub Pages 网站升级为可安装的渐进式 Web 应用（PWA），保留原有 H5 页面、学习数据和视觉资产，不引入构建工具、第三方 SDK 或付费服务。

## 本轮交付

- Web App Manifest：名称、独立窗口、启动路由、主题色、192/512 图标及三个频道快捷入口。
- 桌面与移动端安装入口：Chrome / Edge 原生安装提示；iOS、Android、macOS、Windows 提供对应的手动安装指引。
- Service Worker：按 GitHub Pages 项目路径注册，预缓存应用核心页面、样式、脚本和图标；导航请求网络优先，离线回退到已缓存首页；静态资源缓存优先。
- 更新机制：新版本激活后清理旧缓存；已安装应用在控制器更新时自动刷新。
- 离线状态提示：断网与恢复联网时显示轻量提示。
- 视觉精修：统一安装按钮、安装说明面板、应用图标、半透明顶栏和轻量交互反馈。

## 安装与离线边界

- 访问地址必须使用 HTTPS；GitHub Pages 满足这一要求。
- Chromium 桌面浏览器可使用地址栏安装图标或菜单安装；Android 使用 Chrome 菜单安装。
- iPhone / iPad 使用 Safari 的「分享 → 添加到主屏幕」。
- macOS 可使用 Chrome / Edge 安装入口；支持的 Safari 版本也可通过「文件 → 添加到程序坞」。
- 首次联网成功打开后，应用核心页面与学习资源进入缓存。未访问过的经验文章或新发布内容，首次仍需联网加载。
- PWA 离线能力不等于后台同步；学习进度仍使用浏览器本地存储，清理浏览器站点数据会清除本机进度。

## 验收标准

1. manifest.webmanifest 可正常读取，启动路径和 scope 均限定在 /five_free/ 项目目录。
2. 浏览器识别 192×192 与 512×512 PNG 图标；iOS 使用独立 180×180 Apple Touch Icon。
3. Windows / macOS / Android 出现浏览器原生安装入口；iOS 可按指引添加到主屏幕。
4. 安装后以独立窗口启动，图标与名称显示为 Five Free。
5. 首次联网加载后，断网仍可重新打开首页、GitHub 手册和 210 张词汇卡；已访问过的文章可从缓存打开。
6. 新版本部署后旧缓存被清理，页面自动切换到新版本。
7. 原有首页导航、章节、经验频道、抽卡、语音发音和学习进度均不回归。
8. GitHub Pages 构建白名单包含 manifest、service worker 与 PWA 图标，不发布仓库内部治理文件。

## 维护约定

修改离线应用核心文件后，更新 service-worker.js 中的 CACHE_NAME 版本号。新增核心资源时同步加入 APP_SHELL 与 PWA 测试脚本。