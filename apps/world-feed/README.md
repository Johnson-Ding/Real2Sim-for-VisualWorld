# World Feed · 分发世界

打开即播放。上下滑进入另一个世界，左右滑看同一地点的不同机位，点右侧 3D 图标自由探索。

[![四向滑动预览](docs/world-feed.gif)](https://raw.githubusercontent.com/Johnson-Ding/open-world-harness/main/apps/world-feed/docs/world-feed.mp4)

[下载四向滑动与 3D 实录](https://raw.githubusercontent.com/Johnson-Ding/open-world-harness/main/apps/world-feed/docs/world-feed.mp4) · [查看九段视频](public/video) · [创作端 Open World Harness](https://github.com/Johnson-Ding/open-world-harness)

## 快速体验

需要 Node.js 22.12+、npm 和 Python 3.10+。在项目根目录执行以下命令。

```sh
npm ci
npm run build
python3 -B harness/test.py
npm run preview
```

打开 http://127.0.0.1:5292/ 或在 Chrome 打开构建产物 Worlds.html。开发时可运行 npm run dev。使用 Chrome、FFmpeg 和 Playwright 复测手势可执行以下命令。

```sh
mkdir -p evidence
npx playwright install ffmpeg
node qa/flow.mjs offline 320
# 保持预览服务运行，再录制手机尺寸的视频
node qa/flow.mjs flow 390
```

## 两个应用如何配合

[创作端](https://github.com/Johnson-Ding/open-world-harness) 把共享事件投影成独立人物的可见轨道。本仓库在 harness/skills 中保留其三个 Python 脚本，构建时由 harness/build.py 验证地点和路线、导出 src/routes.json。视频另由 qa/render.mjs 渲染。示例提供天目里、博罗市场、泰晤士河岸三个艺术化场景，每个场景有三个预渲染机位。新增世界需同步修改路线、空间和媒体映射。

视频流播放本地 MP4，进入场景后由 Three.js 实时绘制。Muse 使用本地记录整理轨迹。照片建景为示意，评论、订单和购物仅作本地模拟。未连接线上交易、推荐或云端模型。手机尺寸测试使用浏览器模拟。

原创代码采用 [MIT](LICENSE)。第三方依赖遵循各自许可证。示例素材供演示，未授予第三方商标权。
