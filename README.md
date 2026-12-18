# Real2Sim for Visual World · Open World Harness & World Feed

[进入官网](https://johnson-ding.github.io/Real2Sim-for-VisualWorld/)　·　[直接体验 World Feed](https://johnson-ding.github.io/Real2Sim-for-VisualWorld/app/)　·　[创作工具](skills/open-world/SKILL.md)

## Build with your agent

[Download World Harness ZIP](https://johnson-ding.github.io/Real2Sim-for-VisualWorld/world-harness.zip) · [Copy instructions on the website](https://johnson-ding.github.io/Real2Sim-for-VisualWorld/#harness) · [Browse all seven Agent Skills](https://github.com/Johnson-Ding/Real2Sim-for-VisualWorld/tree/main/skills)

Give your agent the extracted folder and this prompt.

> Use Open World Harness. Read skills/open-world/SKILL.md and inspect the example pack. Run the preflight check, then turn my story into three viewpoints on one timeline. Preserve the example and show me what each character knows before rendering.

To discover the Skills with the Skills CLI, run

```sh
npx skills add Johnson-Ding/Real2Sim-for-VisualWorld --list
```

The source kit includes the seven Skills, their scripts, Blender scene builders, tests and a sample WorldPack. Keep them together. Installing just the entry Skill omits dependencies. The kit excludes the Feed app, footage, model weights and external tools. The full repository includes World Feed.

下载解压后，把文件夹交给 Agent，指定读取 `skills/open-world/SKILL.md`。如未提供剧本，可先用随包的《十七号》验证三视角轨道。预检无需 GPU。

**一段历史，可以有多少种看法？** 在街垒上听见枪声的人，和屋顶上看见人群散开的人，经历的是同一刻。我们想让创作者只编排一次事件，让观众自己决定站在哪里。

**Open World Harness · 创作世界**　七个 Skills 把剧本拆成可见事件、空间和表演。用 Blender 固定场景，用高斯重建完成进场，再从同一条时间线导出每个人物的所见所闻。

**World Feed · 分发世界**　打开就看，上下滑换世界，左右滑换视角。进入三维地点时随机选一个初始机位。想再看一眼，点「生成」让浏览器在场景里计算一条新镜头路径，还可以保存视频。

本版包含九个可进入的三维世界和四组插画攻略。下方是三个演示，点击预览打开完整 MP4。

<table>
<tr>
<td align="center" ><a href="https://raw.githubusercontent.com/Johnson-Ding/Real2Sim-for-VisualWorld/main/docs/paris.mp4"><img src="docs/paris.gif" width="560" alt="见证巴黎 动态预览"><br><strong>▶ 见证巴黎</strong>　01:59</a></td>
<td align="center" rowspan="2"><a href="https://raw.githubusercontent.com/Johnson-Ding/Real2Sim-for-VisualWorld/main/apps/world-feed/docs/world-feed.mp4"><img src="apps/world-feed/docs/world-feed.gif" width="300" alt="世界视频流 动态预览"><br><strong>▶ 世界视频流</strong>　00:22</a></td>
</tr>
<tr>
<td align="center" ><a href="https://raw.githubusercontent.com/Johnson-Ding/Real2Sim-for-VisualWorld/main/docs/seventeen.mp4"><img src="docs/seventeen.gif" width="560" alt="十七号 动态预览"><br><strong>▶ 十七号</strong>　00:22.5</a></td>
</tr>
</table>

《见证巴黎》呈现街垒上的多条人物线。《十七号》展示高斯进场、选人和模拟付费。世界视频流展示上下换世界、左右换机位以及进入 3D。演示视频仅供观看，代码许可不涵盖影片及音轨。

把共享事件写入 WorldPack，按人物的视线与知识分发不同的故事。用 Blender 固定空间、表演和时间，再按观看需求选择渲染方式。本版以原创《潮线医院·十七号》为可执行样例。当前世界按预编排时间轴播放，未实现自治人物实时推演。

## 两个应用场景

- **创作世界**。本仓库将同一事件编排成三条人物视角，用 Blender 和静态高斯生成开场，再接入模拟选人付费。
- **分发世界**。[World Feed](apps/world-feed) 复用 WorldPack 轨道校验，在全屏视频中上下换世界、左右换机位，并可进入 Three.js 场景。[下载交互实录](https://raw.githubusercontent.com/Johnson-Ding/Real2Sim-for-VisualWorld/main/apps/world-feed/docs/world-feed.mp4)

两个样例分别演示人物叙事和地点探索。当前共享数据验证逻辑，视频需各自构建。原创代码采用 [MIT](LICENSE)，第三方依赖和外部素材各自遵循原许可。

## 从这里开始

在仓库根目录让 Agent 读取 [open-world](skills/open-world/SKILL.md)。例如「先读 open-world，把这份剧本拆成三个人物各自能见证的事件。先给我来源和主视图，再做 Blender」。所有脚本使用可信本地输入。Python 3.12，无需 GPU 即可运行以下检查。不要开启 Python 优化模式。

```sh
python3 -m unittest -v
python3 skills/open-world/scripts/preflight.py pack.json --out tracks
python3 skills/world-screen/scripts/scaffold.py pack.json
```

在新目录运行一次，已存在的轨道或网站不会覆盖。tracks 含三人私有信息，分发时每人只取自己的 JSON 和 SRT。网站此时为无媒体模板。

## 技术框架

| 步骤 | 输入与实现 | 通过条件 |
| --- | --- | --- |
| 采纳与叙事 | [巴黎审计](skills/paris-audit/SKILL.md) → [有限视角](skills/world-witness/SKILL.md) | 史料和推定分列。公共事件统一，每个角色只能引用当时已知事实 |
| 美术先导 | [概念与实物](skills/world-art/SKILL.md) · [医院设计记录](art/notes.md) | 主视图、反打、道具、服装和光向转成可核查的镜头表 |
| 几何与表演 | [场景](skills/world-stage/SKILL.md) · [表演](skills/world-performance/SKILL.md) | 相机共用一个空间。审查眼位、手脚接触、遮挡与同步，返工后重审 |
| 高斯进场 | RGB-D → 协方差与颜色优化 → 留出角 → [镜头](src/intro.py) | 仅限静态近机位。15 秒 24 fps，空牌落地 |
| 点选及生成 | [播放器](skills/world-screen/SKILL.md) · [Wan 接口](skills/world-screen/references/wan.md) | 三选一、模拟每视角 9 美元、失败退款和已购回看。角色片独立计时，12 fps 第 121 帧叫号 |

## 单独复跑空厅和开场

本例使用 macOS、Metal、Blender 5.3、系统 DIN Alternate Bold 与 Arial Unicode 字体、C++17、FFmpeg。其他平台需要调整 src/set.py 字体和 src/render.py 设备。使用独立工作副本，以下渲染命令会重建同名输出。

```sh
python3.12 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
mkdir -p logs qa review frames
bash stage.sh 960 12 empty:90,131 reverse:90 register:90 seats:90 sign:121
```

对照 qa 中空牌、翻牌及反打。审图合格后亲自将镜头、版本、偏差与结论写入 review/approved.txt，再运行 `bash intro.sh`。检查 splat/metrics.json 和 review/*-vs.png，若合格再运行 `python skills/world-stage/scripts/splat.py pack.json movie`。输出 site/media/intro.mp4。建站脚本须在填入媒体前执行。

## 角色及播放边界

角色脚本另需本地授权 MakeHuman 资产放入 assets/，骨架、贴图、服装要求见 src/cast.py 和 src/play.py。用 `bash build.sh 768 8 wide:120,121 lin:121 xu:121 qiao:121` 生成 Tide4.blend。部分 Skill 附带旧版项目命令，当前样例以这里的路径为准。角色片需另行渲染、混音、加字幕，放入 site/media/{lin,xu,qiao}.mp4。运行 `python3 src/config.py` 更新样例哈希，再用 `python3 -B skills/world-screen/scripts/server.py --open` 本机预览。更换故事时同步修改样例配置、相机、锚点、表演和模板文案。

仓库不分发素材、参考图、角色资产、视频、权重或订单。示例哈希不能证明本地已有视频。仅提供本地模拟支付和可选 ComfyUI 适配器。无真实扣款、生产鉴权或生成耗时保证。切勿公开托管本地服务。

## 官网开发

[官网源码](website) 与 [App 源码](apps/world-feed) 分开维护。运行 `sh build-site.sh` 将两者组装到 GitHub Pages 的 main /docs 目录。
