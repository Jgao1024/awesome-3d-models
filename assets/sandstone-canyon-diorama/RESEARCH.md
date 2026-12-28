# 砂岩峡谷与河流微景观

[美国国家公园地质资料](https://www.nps.gov/grca/learn/nature/geologicformations.htm)与[沉积岩层说明](https://www.nps.gov/articles/000/grcatime-layered-paleozoic-rock.htm)核实多层砂岩、侵蚀形成绝壁与坡面的一般规律。原创弯曲河流、分层峡壁、碎石滩和台地稀疏植被，非真实峡谷测绘或准确地层学复原。

## 本地验证与质量边界

- 实际 Chrome for Testing 159.0.8154.112 / WebGL2，源码及压缩 GLB 在一致灯光与正交相机下实渲染：全景、正面、背面、侧面、局部；人工检查实际全景、局部、标识结构。
- 原始 / Draco / Draco 解码后二次 Khronos glTF Validator 皆为 **0 error / 0 warning**。两次独立压缩 SHA-256 完全一致；点位有限。
- 71,874 三角面，5 材质网格，125,071 顶点；raw 4,267,908 B → GLB 540,272 B (0.52 MiB)。所有颜色与表面几何内置，0 外链图片。
- 源码/压缩 GLB 同位视角图像 PSNR：全景 57.17 dB，局部 55.45 dB；显示包围盒最大轴差 0.0000133 单位。
- 视觉边界：为认知/观赏服务的建筑、景观原创外观近似，非照片扫描或实测精细文物。部分微小纹饰、材料裂缝、动态光照仅近似。未在 Safari、iOS 或用户实际电脑验收，未部署 GitHub Pages。
