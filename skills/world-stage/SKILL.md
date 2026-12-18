---
name: world-stage
description: Build a WorldPack, synchronize Blender cameras and validate 3D Gaussian splats. 构造单一事件的多视角 WorldPack，从 Blender 锁定主场景、同步 POV 和空厅，验证 RGB-D 重建的真实三维高斯与留出误差。用于需要几何一致性的叙事预演或进场。
---
1. 先按 [WorldPack](references/pack.md) 区分公共变化、私有证词、展示位置与物理眼位。写好每人改变理解的那一瞬。执行 `python3 scripts/check.py pack.json`。泄漏、重复 ID 或错误时基须先修。
2. 在同一米制场景建完整可见围护、远景、交通线、材质变化和贴近人的接触细节。用物体或集合隔离演员，不随镜头重排。按 [审图](references/gate.md) 生成并亲自打开空景和各眼位。修源场景后再采集。
3. 以相同坐标、曝光和静态帧导出多机位观测。仅在留出结果支持的范围内做高斯入场，精确停在同机空景。按 [重建](references/splat.md) 操作。导片、渲染演示与生成回片分别标记。

从包根运行 `blender -b scene.blend --python-exit-code 1 -P 路径/layers.py -- pack.json --all` 可得到同步控制层，不带 --all 时只做起止帧和公共事件的变更前后。再运行 `python 路径/unpack.py` 输出 16 位毫米深度（65535 为无效）和 8 位可见 ID（0 场景，按角色顺序从 1 开始），需要与 sequence 的 RGB 帧对应。--compact 仅用于可重建的临时目录，将移除非保留帧 EXR。用 `python 路径/ply_check.py` 回读核对模型，`python 路径/verify.py 可选成片.mp4` 全解码、校验相机轨迹与衔接。工具按 960×540 控制层设计。其他画幅及帧号需一同调整。

潮线医院 V3 复用静态高斯和已完成表演，直接按重建文档的 movie 入口重渲。V3 验收用 src/media.py 替代旧序列工具 verify.py。首轮完整 15 秒，播放页按 ended 和实际播放范围放行角色。
