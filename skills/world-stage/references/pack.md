# WorldPack 1
UTF-8 JSON，version=1，id 是内容版本（素材、价格、提示词或权限改变须换版）。fps 正整数，frames 从 1 起计，time 为世界起始时刻，秒=(帧−1)/fps。empty、roles[].id、captures[].id 对应 Blender 相机名，+Z 向上、米、局部 −Z 看向前、+Y 向上、方形像素、水平适配、无偏轴。captures[].split 为 train 或 test，空景可进训练。演员集合 Cast，主空景与采集均禁用。角色眼位的自身遮挡物用以角色 ID 命名的子集合隔离。 
roles 每项含 id、name、age、job、anchor（空景归一化 x,y 左上原点）、seed、price（固定整数 900 美分）、hook（公开悬念）、sha256（预渲染文件摘要）、look 和 lines（[起帧,止帧,事件 ID,字幕]）。events 每项含 id、frame、to（* 或角色 ID 数组）、text。可信侧按 to 与帧先过滤后排序，旁观者不能推出他人记忆。收藏完整包只供本机导演审阅。多用户分发只导出一人的授权轨，避免 HTML、提示词和缓存泄漏。
媒体采用相对路径，media/empty.png、intro.mp4、角色ID.mp4，另存未加字导片、相机矩阵与渲染设置。声音、原文、译文、署名、许可和审核按资产清单保留。合并世界前检查事件先后、物体归属唯一性及各人能否实际看到、听到。机械检查仅能验证显式引用。

V3 顶层 currency=USD，unit=cent，testOnly=true。opening 独立使用 24fps、360 帧，skipFirst=false。角色轨仍为 12fps、360 帧。
