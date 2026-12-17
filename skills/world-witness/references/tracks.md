# 轨道格式
WorldPack 1 使用 UTF-8 JSON。id 为不可重复的内容版号，time 为 ISO 世界起点，fps、frames 为正整数。events 项有唯一 id、生效 frame、可见范围 to（星号或角色 id 数组）及 text。roles 项有唯一 id、name、lines。每句为闭区间 [首帧,末帧,事件 id,台词]，帧从 1 开始。详细机位与资产字段见 world-stage 的 references/pack.md。此导出器只做授权与时钟过滤，真实的遮挡、声源传播和记忆可信度由导演校验。公开发布时还要复核文本内容中是否夹带他人隐私。
