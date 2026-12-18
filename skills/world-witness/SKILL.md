---
name: world-witness
description: Project shared events into character-specific POV tracks and subtitles. 编排共享事件与有限认知的多线故事。检查史料、角色可知事实与引用归属，将 WorldPack 1 导出为授权视角轨和精确字幕。
---
把地点、事件和主观推断分开写。按 [证据与观察](references/decisions.md) 对地点、服装、道具、动作以及声音标明直接依据、推定和授权缺口。优先让一次公共变化迫使不同角色做不同的选择。逐人检查其视线和听觉，不借用观众的全知。
输入遵循 [轨道格式](references/tracks.md)。用 `python3 scripts/project.py pack.json role-id 输出目录` 导出一人时保留事件引用和适用台词。需要回放某帧时加 `--frame N`。在独立本地目录测试，检查越权引用被拒绝、字幕无交叠。叙述者引用他人原文时分开署名。只有明确授权的观察内容才随单轨交付。
