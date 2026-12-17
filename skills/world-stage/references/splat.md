# 从 Cycles RGB-D 到各向异性高斯
自审过图后将角度、参数、接受风险写入 review/approved.txt。用 render.py 的 capture 1280 24 模式得到分层 EXR 和同帧显示色 PNG，确保 Depth.Z 为轴向深度（看平地同一行），避免射线长度当轴深。采集视点与 test 需物理分离，test 不参与选点、拟合、调图。将 full 高质量空景存 site/media/empty.png。
在包根用 Python 3.12、numpy、scipy、OpenEXR、Pillow、C++17 和 FFmpeg 运行
```
python 路径/splat.py pack.json
python 路径/splat.py pack.json movie
```
代码读取主视点并在重投影不一致处补入侧向样本，深度微分估计切面与各向异性尺度。C++ 对三轴协方差做透视雅可比投影，按深度从前向后 alpha 累积。固定中心、尺度、旋转和透明度，四轮多视角残差反传更新 DC 色。输出 little-endian clinic.ply（SH0、logit opacity、log scale、四元数 wxyz）和本地 model.npy。PNG 为显示色，颜色误差也在此空间计算。测试报告为整图 MAE、PSNR、alpha<0.5 占比。打开 review/*-vs.png，看左参考、中重建、右四倍差异。检查细栏杆、灯、遮挡边和地面反射。若欠佳先修场景或加训练视点，换新的独立测试集。该法只保证邻近机位，勿宣称全向漫游或动态重建。
V3 的 movie 入口调用包根 src/intro.py、src/score.py 和 src/encode.sh。复用已核验的模型时直接运行第二条命令，无需重训。先准备 logs、mix、site/media，保留 capture/empty.json 和 empty.png。新镜头按 24fps 逐帧移动高斯中心，使用随相机变化的协方差、深度排序和透明度。旋涡向门框聚拢、标识和两侧依次落位，最后 0.65 秒移动渐停，混合同机空景。用 FFmpeg 导出第 0 和 359 帧作为 cover.jpg、empty.jpg。执行 src/media.py 并逐秒检查运动、音频和衔接。不可将抽帧图或旧开场作为镜头输入。
