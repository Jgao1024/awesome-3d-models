# 苍松盆景

[Harvard Arnold Arboretum Bonsai & Penjing Collection](https://arboretum.harvard.edu/collections/bonsai-and-penjing-collection/)作为一般盆景树形、收藏传统的公开参考；原创松树枝干流线、条状老树皮、针叶簇、露根与陶盆，未复刻某特定收藏标本、照片或网格。

## 本地验证与质量边界

- 实际 Chrome for Testing 159.0.8154.112 / WebGL2，源码及压缩 GLB 在一致灯光与正交相机下实渲染：全景、正面、背面、侧面、局部；人工检查实际全景、局部、标识结构。
- 原始 / Draco / Draco 解码后二次 Khronos glTF Validator 皆为 **0 error / 0 warning**。两次独立压缩 SHA-256 完全一致；点位有限。
- 230,940 三角面，7 材质网格，276,974 顶点；raw 10,433,720 B → GLB 1,831,600 B (1.75 MiB)。所有颜色与表面几何内置，0 外链图片。
- 源码/压缩 GLB 同位视角图像 PSNR：全景 56.19 dB，局部 49.76 dB；显示包围盒最大轴差 0.0000089 单位。
- 视觉边界：为认知/观赏服务的建筑、景观原创外观近似，非照片扫描或实测精细文物。部分微小纹饰、材料裂缝、动态光照仅近似。未在 Safari、iOS 或用户实际电脑验收，未部署 GitHub Pages。
