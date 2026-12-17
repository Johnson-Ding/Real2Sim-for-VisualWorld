# 本机生成接口

默认直接验证预渲染片。仅在已获授权并已准备好本机 ComfyUI、Wan 2.1 VACE 1.3B fp16、UMT5 XXL、VAE 和 FFmpeg 时，在包根运行 `WAN_LOCAL=1 COMFY_PORT=8188 python3 -B skills/world-screen/scripts/server.py --open`。使用独立 WORLD_STATE 目录可在保留已有订单时测试新流程。没有远程 URL、密钥、下载器或支付接口。

scripts/wan.py 只联系 127.0.0.1。核对 /object_info 后以 guide/角色.mp4 为控制片，补一帧至 361 帧，768×432、12fps，使用 prompts.json 和固定种子。按 /prompt、/history、/queue 的真实结果报告状态，完成后读取 /view 对应文件，裁成 30 秒，复用同角色预渲染片中的 AAC 音轨，验证 360 帧。生成结果没有烧录内心字幕。超时 1800 秒退测试款，本机队列仍可能运行。再次提交前检查本机队列。协议测试为隔离桩，实际推理、显存和节点兼容性需在受支持的机器上另验。
