# 吴哥窟中央寺院

[柬埔寨官方 Angkor Enterprise](https://www.angkorenterprise.gov.kh/en/explore/685a10149b66c0d6db9be5d3)、[APSARA文保研究](https://apsaraauthority.gov.kh/our-work/archeological-research-conservation/)及[NASA外观说明](https://science.nasa.gov/earth/earth-observatory/angkor-wat-5112/)核查上升台地、三重回廊和五塔梅花布局。原创高棉砂岩莲花形塔、窗柱、台梯及核心庭院；未重建完整162.6公顷景区、逐件宗教雕刻或考古测绘。

## 本地验证与质量边界

- 实际 Chrome for Testing 159.0.8154.112 / WebGL2，源码及压缩 GLB 在一致灯光与正交相机下实渲染：全景、正面、背面、侧面、局部；人工检查实际全景、局部、标识结构。
- 原始 / Draco / Draco 解码后二次 Khronos glTF Validator 皆为 **0 error / 0 warning**。两次独立压缩 SHA-256 完全一致；点位有限。
- 242,980 三角面，7 材质网格，476,276 顶点；raw 16,164,208 B → GLB 1,087,616 B (1.04 MiB)。所有颜色与表面几何内置，0 外链图片。
- 源码/压缩 GLB 同位视角图像 PSNR：全景 55.11 dB，局部 50.17 dB；显示包围盒最大轴差 0.0000128 单位。
- 视觉边界：为认知/观赏服务的建筑、景观原创外观近似，非照片扫描或实测精细文物。部分微小纹饰、材料裂缝、动态光照仅近似。未在 Safari、iOS 或用户实际电脑验收，未部署 GitHub Pages。
