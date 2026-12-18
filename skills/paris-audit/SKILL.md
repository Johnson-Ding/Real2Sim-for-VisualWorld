---
name: paris-audit
description: Audit provenance and shot evidence specifically for the Paris 1832 project. 核对巴黎 1832 项目的版本、授权、镜头与外发证据。只用于这份历史复盘或同源增量审计。
---
在有读取权限的副本上运行 `python3 scripts/probe.py PATH_TO_PARIS > /可写目录/evidence.json`（需 ffprobe）。不启动旧自动化。检查 [矩阵](references/evidence.md) 中的母版哈希与取帧点。新版本另起一行，区分业主决定、实际复测、制作方自述及待核项。对话确认可覆盖编号顺序，试片成功不能推出已外发。禁将原始请求、身份声线、数据库、签名链接随报告分发。
