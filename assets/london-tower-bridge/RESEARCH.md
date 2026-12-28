# 伦敦塔桥

[塔桥官方：桥型](https://www.towerbridge.org.uk/stories/what-type-of-bridge-is-tower-bridge)与[高层走廊](https://www.towerbridge.org.uk/explore-inside)核实两侧悬吊构成、双塔及约70米高层连接走廊。原创石材哥特式双塔、角楼、双高廊和蓝色钢构；仅现有静态桥外观，未建机械运作、室内、精确工程图或受保护照片。

## 本地验证与质量边界

- 实际 Chrome for Testing 159.0.8154.112 / WebGL2，源码及压缩 GLB 在一致灯光与正交相机下实渲染：全景、正面、背面、侧面、局部；人工检查实际全景、局部、标识结构。
- 原始 / Draco / Draco 解码后二次 Khronos glTF Validator 皆为 **0 error / 0 warning**。两次独立压缩 SHA-256 完全一致；点位有限。
- 82,852 三角面，7 材质网格，139,035 顶点；raw 4,832,208 B → GLB 265,180 B (0.25 MiB)。所有颜色与表面几何内置，0 外链图片。
- 源码/压缩 GLB 同位视角图像 PSNR：全景 56.33 dB，局部 55.64 dB；显示包围盒最大轴差 0.0000165 单位。
- 视觉边界：为认知/观赏服务的建筑、景观原创外观近似，非照片扫描或实测精细文物。部分微小纹饰、材料裂缝、动态光照仅近似。未在 Safari、iOS 或用户实际电脑验收，未部署 GitHub Pages。
