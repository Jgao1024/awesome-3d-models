# 重庆朝天门长江大桥

[重庆市政府官方桥梁介绍](https://english.cq.gov.cn/specials/explore/CapitalofBridges/202608/t20260812_15922756.html)核实钢桁拱造型与双用途桥，[建设方资料](https://en.ccccltd.cn/yw/djt/Bridge_Engineering/202108/t20210831_142017.html)确认552米主跨。原创红钢桁架外观、双层桥面与江面形象，未复制工程图或精确结构模型。

## 本地验证与质量边界

- 实际 Chrome for Testing 159.0.8154.112 / WebGL2，源码及压缩 GLB 在一致灯光与正交相机下实渲染：全景、正面、背面、侧面、局部；人工检查实际全景、局部、标识结构。
- 原始 / Draco / Draco 解码后二次 Khronos glTF Validator 皆为 **0 error / 0 warning**。两次独立压缩 SHA-256 完全一致；点位有限。
- 23,248 三角面，6 材质网格，39,855 顶点；raw 1,262,680 B → GLB 76,392 B (0.07 MiB)。所有颜色与表面几何内置，0 外链图片。
- 源码/压缩 GLB 同位视角图像 PSNR：全景 55.47 dB，局部 49.25 dB；显示包围盒最大轴差 0.0000125 单位。
- 视觉边界：为认知/观赏服务的建筑、景观原创外观近似，非照片扫描或实测精细文物。部分微小纹饰、材料裂缝、动态光照仅近似。未在 Safari、iOS 或用户实际电脑验收，未部署 GitHub Pages。
