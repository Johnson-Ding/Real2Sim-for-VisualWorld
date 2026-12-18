---
name: open-world
description: Use Open World Harness to turn a script or Blender scene into an interactive multi-POV story with shared world memory, Gaussian splatting and video generation. 把剧本或已有 Blender 世界制作成可选人物视角的体验，串联史料、美术、表演、3D 高斯进场、Wan 和模拟订单。用于统筹新世界及复跑已有 WorldPack。
---
# Open World Harness

Work from a fresh project directory containing `pack.json` and the full `skills/` tree. If only this Skill is installed, get the [source kit](https://johnson-ding.github.io/Real2Sim-for-VisualWorld/world-harness.zip) or use the [repository](https://github.com/Johnson-Ding/Real2Sim-for-VisualWorld). Inspect the files before executing scripts. Preflight imports both world-stage and world-witness.

Run `python3 skills/open-world/scripts/preflight.py pack.json` on the bundled example. For a new story, preserve the example and create a separate pack. Map shared events and private observations with world-witness, design the set with world-art, then use world-stage and world-performance for synchronized shots. Validate the set before Gaussian capture. Use world-screen for playback. State which footage is pre-rendered and which work still needs Blender or a model backend.

从仓库根目录执行。先运行 python3 skills/open-world/scripts/preflight.py pack.json 确认脚本可用。新故事先另建目录并替换样例。各阶段只加载相应的 skills/名称/SKILL.md。
1. world-witness 将剧本拆成共享事件、谁能看到什么、每人独有的动机和改变判断的一刻。角色只获得自己的轨道。复核《见证巴黎》时另读 paris-audit，分清最终采用和试验。
2. world-art 在建模前留下实物来源、概念图和反打。world-stage 用米制统一场景生成 Cycles 审图。world-performance 在同一时钟排走位、转头、手势、重心和握持，核对每个角色的真实眼位及接触阴影。
3. 空场审图通过才采集 RGB-D、训练和留出测试。模型变化使旧采集失效。检查高斯进场末帧能否无跳切落到空场，字幕和声音不提前透露事件。
4. world-screen 从落点选人。示例首轮看满 15 秒，每视角模拟 USD 9。验证取消、并发、失败退款、回看。授权后才连接本地 Wan，分别记录导片、真实推理、预渲染、模拟结果和耗时。不得把生成目标时长当作实测。
5. 报告每项证据路径、来源、失效环节和复跑命令。仅交源代码时说明缺失资产和未验证环节。详见仓库 README.md。
