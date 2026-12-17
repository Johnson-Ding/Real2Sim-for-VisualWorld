# 见证巴黎 ｜ 版本判读与制作审计
2026-12-17，路径相对 paris。A 为交办方明确的定稿要求，B 为本次文件、流及画面复核，C 为项目说明或脚本，D 为外部目录比对。采纳限定在注明的范围内。弃用仅表示本次外发不选。实验保留为工程证据。不确定项没有从相邻版本外推。

|环节|判定与可复查依据|进入下一工程的约束|
|---|---|---|
|发行母版 AB|采纳 film/premiere/见证巴黎-十二句雨果-高清外发版.mp4，SHA256 6371e41d3bf0d47931f8d93b7aaa6cb504e81458469e25a5f97d8783b36d4430。H.264 1920×1080 24/1 2856 帧 119 s，AAC 48 kHz，双流等长。见证巴黎-三平台发布指南.md 指定此版。弃用旧对白版作外发，quotes-share 为轻量对照。平台实发与转码质量不确定。|按哈希锁版，保留字幕安全边，静音、耳机与手机全屏各查一遍，避免平台自动字幕二次覆盖。|
|叙事与证据 ABC|采纳从谁的眼睛见证的并置。零基帧 48 验点云开头，1176 双 POV，1195 马吕斯，1782 阿黛尔，2034 吕克，2460 双机位演示。49.5–87.5 秒共 912 帧，Paris-Temoin-quotes-sources.md 逐卡有法中、部卷章和区间，前七原著人物，后五为市民，画面有朗读及出处。全书逐句底本校勘不确定。|同一叙事时刻多种证词，原创者代读必须标明，避免角色误署。转场稳定为验收要求，未测全片主观舒适度。|
|历史与地图 BCD|采纳为位置参考。[巴黎博物馆六月版画](https://www.parismuseescollections.paris.fr/fr/musee-carnavalet/oeuvres/vive-la-garde-nationale-vive-la-ligne-juin-1832)属时代图像。[ALPAGE 1810–36](https://www.data.gouv.fr/datasets/vasserot-parcelles-1810-1836) 指产权边界。quartier/cad.py、plots.json、roofs.json 与 README 给出 EPSG:27561、中心 2.3456E 48.8531N、范围 112m、简化 0.44m。000-README.TXT 写明 ODbL 1.0、单项 DbCL、地图 CC BY-SA 2.0、© ALPAGE 加数据作者，项目记 A.-L. Bethe。|保留数据许可、作者及派生库，图件单独审权。于舍特街具体事件与楼形未证实。仅传方法。|
|衣食与街景 BCD|推定，未逐件考古。references/PH753、PH768、PH4027 为后世照片（后者文件名含 1910）。quartier 城市六机位，有摊、橱窗、石路和三间前厅，无完整后院。foule/v8、v12、v13 换旧门窗、篮桶、扫帚、湿地碎纸、晾布、灯，v13/get.py 校验资源。[Poly Haven](https://polyhaven.com/license) 资产 CC0。成片可见旧衬衫、马甲、围裙、钥匙与木玩具。[Met 1832–35](https://www.metmuseum.org/art/collection/search/82289) 给出宽袖、衬裙时代参照，不能证明工人穿着。|按阶层、职业、磨损与可得性列出处。照片权属、人体模型具体版次及生成片再发行权另查。|
|世界 BC|采纳设计方法。history.sqlite 只读统计 876 事件 6 快照。world/paris.py、agents.py、kernel.py、ledger.py、director.py、arcs.py 从九地邻接、信任、意图冲突到滤后排序。README 写明半小时事务、每 12 格快照、12 人 43 章。读信内容只给收件人，街声不含默读。src/city.js、viewer.js 是 WebGL 展示，匿名行人不决策。|离线全轨不提供保密，地名可见性无真实遮挡。早期缓存与后续固定动作片未证实实时联动，勿将合成剧照当事件证据。|
|表演 BC|实验演进 javert/Paris.blend → passage（七条 BVH、41 人）→ foule（500 人共用 CMU 动捕，Bruce Hahne 转 BVH，NSF EIA-0196217），shot.py 排除 350 人。visible.csv 720 帧 ≥100px 每帧 13–94 人，均值 66.35。Pose3D.npz 15 关节，camera.csv 3×4 c2w、Z 向上、米，Depth 为 53−52.9g/65535 米，Mask 含手，骨架投影未遮挡。|保留原灰度深度，Workbench 与 EEVEE 轮廓分查。动作复用、脚滑、衣袖穿插、外圈补景均须反打复核。|
|镜头与材质 BC|实验 v2–5 白模表演，v6 三人，v9 四路风场，v10 同 360 帧三路、181 帧横向 24 视点。v11 第 181 帧 34mm 对焦 5.12m f/3.2 Cycles Metal 112 spp 上限 0.026 OIDN。v12 横移 ±32cm。v13/paris.py、finish.py 最终分支 2880×1620 64 spp 0.032 六跳、主镜 31.5mm、曝光 +0.02，天空加街灯补光，近景 34mm。quartier 六套 2K 颜色、法线、粗糙度。|分开记录脚本设定和真实成片。film/duo/Paris-Sync.qc 为 30s 1920×720 24fps，film/sprint/clock.csv 为后续时基证据。|
|高斯 ABC|实验，21 轮后曾暂停，未获美术定稿。walk/capture.py、fuse.py、street.metal 从 181 帧 RGB、轴深、法线分块，24B 专用点，遮挡后加权归一，非训练 PLY。walk-v2/grab.py 9 spp，RESULTS.md 八个 960×540 留出角，0.25–135m 深度有效区。r0/r17/r21 点数 13419428/64352855/66912407，MAE 62.24/6.14/6.15，原空洞 10.540/0.005/0.006%，补洞后 8.852/0.000/0.000%，640×360 ±3mm 二阶差 1.243/1.036/1.034。r17 主街 MAE 12.0，街垒 10.4。|程序推荐 r17。误投仍可填满，微移含视差。成片有聚点表达，具体轮次不确定。未重跑。4DGT、SHARP 研究分支无定稿依据。|
|Wan BC|实验有实际回片。javert/happywan.py 只示例，film/wan/run.py 为 HappyWan edit-video，failure-receipt 后 recover/HappyWan.mp4 实测 717 帧 29.875 秒，不能默认满 720。recover 与 sprint 两路 request.json 均 720p、四图一音加引导片、audio=true、未给 seed。prompt.txt 约束视线主体、路径、余光、遮挡、台词和最后停步，flow.csv/red.csv 辅检。|锁导片、角色特征、节拍及光色，回片对齐和逐视角查错。不能把 TTS 随机种子或模型同一性当画面复现保证。具体外发帧的模型版本不确定。|
|声音与后期 AC|采纳多角色情绪和法语原文配中文。film/mix/CREDITS.md 记 CC0 街声脚步，premiere/temoin/cast_fr.py 分声区、语速与换气，score.py 自动包络和限幅，verify.py 用分段 ASR 验早版，三平台指南记录换卡保留轻量音轨。|不推断所有临时台词进入外发，不转移私人参考音。另测混音峰值、同步、字卡切点及主观声线。|

## 复核补记
- [法国联合目录所录巴黎市历史图书馆档案](https://ccfr.bnf.fr/portailccfr/ark%3A/16871/004a1947556)把 1832 年 6 月 5–6 日起事与拉马克将军送葬联系起来。地点粒度只用于巴黎时代背景。绝不据此认证具体人物同框或街角配置。
- 本次完整解码高清母版通过。独立读取 passage 和 foule 的 Pose3D.npz，xyz 分别为 720×41×15×3、720×500×15×3，world_to_camera 均为 720×4×4。换成 camera.csv 前先辨别逆矩阵方向。javert/README 的手套灰度层与骨架层用途不同，Clay 另作白模比例参考，角色材质为 Actor • plaster。
- film/premiere/temoin/flight.py 有 24fps、PCHIP 插值、σ=7 帧的一维平滑以及纵向单调性断言，edit.py 的合屏单窗为 944×531。它们证明制作时考虑了轨迹连续与同步，无法单凭脚本证明成片全程无抖动。
- walk-v2/NIGHT.md 记录 r2 后法线剔除与减雾试验、r4 天空同名覆盖修复、开放背面导致近棚误差由 4.93 增至 14.0 的否决依据。r3 以后暗部提升只进展示支路，不能把与探针曝光不同的观感拼进同一误差曲线。应保留遮挡压力位和局部误差，不用平均数单独决定交付。
- 原工程未改、未发片、未启动原训练或原队列。外部复核只用公共目录。项目内旧代码、关联照片、授权数据、个人录音与生成服务请求均未打入技能包。
