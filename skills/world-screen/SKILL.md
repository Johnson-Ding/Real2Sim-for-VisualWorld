---
name: world-screen
description: Build a viewpoint selector and test simulated purchases and video jobs for a WorldPack. 构建潮线医院 V3 中文三视角播放器，首轮播完 15 秒入场才选人，每视角模拟 US$9，支持单人回看、退款与本机异步生成。
---
从 WorldPack 根运行。先用 world-stage 校验时基、每人公开悬念、锚点与金额。按[订单](references/orders.md)绑定服务端版本。需要模板时在空 site 执行 `python3 skills/world-screen/scripts/scaffold.py pack.json`，补入 media 下的 intro.mp4、cover.jpg、empty.jpg 及三条以角色 ID 命名的 MP4。新世界同步更新应用存储前缀、版式和摘要。

首轮由观众点击开场，同步声音。真实播放完 360 帧后才显示可点位置。桌面标出人物、职业、悬念和 US$9 / 视角，手机同号大按钮。只确认一个人，说明模拟金额、取消、回看、其他人另购。不得公开其余角色片、正文、导片或单独免费试播。预渲染与[本机生成](references/wan.md)分清来源，不编造进度。

用 `python3 -B skills/world-screen/scripts/server.py --open` 运行本地服务。隔离数据测试未确认、错币种、金额类型、竞态、换角、余额不足、重启退款与重播。单文件通过包根 src/offline.py 内嵌素材，保存本地收据，只作演示。用 src/browser.py 在桌面、mobile、file、refund 组合验证实际播放。审查断点尺寸和 MIME 类型。
