---
name: world-performance
description: Check character animation, contact and camera continuity in the Tideline Blender example. 在潮线医院 V2 中复跑 Blender 多人骨骼表演，校验多机位道具和门的坐标、接触期间的脚滑、叫号帧及直渲解码。用于改动时间轴、人体、布景、机位或剪辑后的回归。
---
从 V2 根目录运行。先在独立副本中保留已有片和哈希。用装有 NumPy、Pillow 的 Python 和 PATH 中的 Blender 5.3、FFmpeg。依赖项目中的米制场景、命名和 12 fps 时基。

1. 编辑 src/action.py 中 paths 的步点和各角色 val 表。每步先定着地目标，再由 IK 求膝肘。手指方向、握持、眼位和道具要在同一帧更新。调整演员体型后重新对齐手腕、键盘、纸号和把手。多人视角都保留自己的模型。以 wide 固定机检查表演。
2. 在空构建目录运行 `blender -b --python-exit-code 1 -P src/build.py -P src/finish.py` 和 `blender -b Tide2.blend --python-exit-code 1 -P src/ward.py`，将 Ward.blend 作为最终 Tide2.blend。已有成品可直接从下一步审查。
3. `blender -b Tide2.blend --python-exit-code 1 -P skills/world-performance/scripts/timeline.py -P skills/world-performance/scripts/check.py` 导出 qa/path.json、measures.json 和 contact.json。鞋底阈值 0.25 mm，按脚权重分组。检查最大位移，排查碰撞列表和过快的头转。手把和纸号是最近顶点近似。碰撞只查指定物体对和样帧。改摆位或改名后更新检查集合。
4. `blender -b Tide2.blend -P src/render.py -- 768 8 lin:120,121 xu:120,121 qiao:120,121 wide:30,100,170,267,291,350`。检查动作前后、手指、前景裁切、影子、遮挡、眼神方向和移动中间帧。通过后记录 scene SHA、观察、未解决问题。清空副本的 frames 目录再运行 bash render.sh。此机分批 80 帧避免 Metal 累积占用。
5. 运行 `bash post.sh lin xu qiao wide sync` 和 `../.venv/bin/python skills/world-performance/scripts/decode.py`。程序重新解码四路并按投影读暖色变化，结果在 qa/clock.json。目视确认可读数字、门缝、推车和走位，静音复看同步片。亮号时钟或位置变化时同步修改 pack、投影搜索窗、声轨和字幕。
