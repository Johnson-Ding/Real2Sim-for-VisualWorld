# World Feed · 分发世界

打开即播放。上下滑进入另一个世界，左右滑看同一地点的不同机位，点右侧 3D 图标自由探索。

[![四向滑动预览](docs/world-feed.gif)](https://raw.githubusercontent.com/Johnson-Ding/Real2Sim-for-VisualWorld/main/apps/world-feed/docs/world-feed.mp4)

[下载四向滑动与 3D 实录](https://raw.githubusercontent.com/Johnson-Ding/Real2Sim-for-VisualWorld/main/apps/world-feed/docs/world-feed.mp4) · [查看九段视频](public/video) · [创作端 Open World Harness](https://github.com/Johnson-Ding/Real2Sim-for-VisualWorld)

## 快速体验

需要 Node.js 22.12+、npm 和 Python 3.10+。在项目根目录执行以下命令。

```sh
npm ci
npm run build
python3 -B harness/test.py
npm run preview
```

打开 http://127.0.0.1:5292/ 。另运行 `npm run offline` 可在 Chrome 打开构建产物 Worlds.html。开发时可运行 npm run dev。使用 Chrome、FFmpeg 和 Playwright 复测手势可执行以下命令。

```sh
mkdir -p evidence
npx playwright install ffmpeg
node qa/flow.mjs offline 320
# 保持预览服务运行，再录制手机尺寸的视频
node qa/flow.mjs flow 390
```

## 两个应用如何配合

[创作端](https://github.com/Johnson-Ding/Real2Sim-for-VisualWorld) 把共享事件投影成独立人物的可见轨道。本仓库在 harness/skills 中保留其三个 Python 脚本，构建时由 harness/build.py 验证地点和路线、导出 src/routes.json。

## 观看与生成

[在线体验](https://johnson-ding.github.io/Real2Sim-for-VisualWorld/app/)。九个 Blender 场景包括杭州天目里、伦敦博罗市场和泰晤士河岸、里约海滩、瓦迪拉姆、内罗毕、清迈博桑、苏尔船坞和桌山。另有西湖、南岸、巴黎和浅草四组插画攻略。三十九段预渲染视频随代码提供。

进入视频流和纵向换世界时随机选择初始机位。横向滑动循环切换同一世界的三个机位。九个三维场景右侧的「生成」会让 Three.js 在当前场景中随机改变相机的横移、升降和运动相位，实时渲染约六秒。点击「再生成一次」可继续生成。支持 MediaRecorder 与 captureStream 的浏览器可以保存 MP4 或 WebM。实际帧率取决于设备。插画只提供观看与攻略。没有调用云端视频模型。

Muse 按本地记录检索。拍照建景是视差示意，评论和交易仅作本地模拟。页面不上传个人记录。studio 目录的制作脚本需要 Blender 和独立审图环境，运行网页无需安装 Blender。

## 验证

运行 `mkdir -p evidence` 后，在另一个终端执行 `npm run preview -- --port 5341`，然后运行 `node qa/demo.mjs`。它使用 Chrome 逐个进入九个场景并验证镜头生成、下载、返回与攻略。旧版录屏和脚本仅供历史对照。网页构建使用 Node.js 和 Python，离线构建命令适用于 macOS 和 Linux。

原创代码采用仓库根目录的 MIT 许可证，第三方依赖和素材适用各自许可。
