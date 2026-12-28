# 巴黎卢浮宫玻璃金字塔

[卢浮宫官方建筑介绍](https://musee.louvre.fr/en/explore/the-palace/a-pyramid-for-a-symbol)核查约21米高、35米底边、菱形/三角玻璃与钢铝构造；[卢浮官方商店建筑说明](https://boutique.louvre.fr/en/products/400748-the-louvre-pyramid/)给出21.65米。原创半透明低铁玻璃、交叉斜格及池面、小金字塔，未照搬精确玻璃片数，不建地下大厅或复制受保护照片、网格。

## 本地验证与质量边界

- 实际 Chrome for Testing 159.0.8154.112 / WebGL2，源码及压缩 GLB 在一致灯光与正交相机下实渲染：全景、正面、背面、侧面、局部；人工检查实际全景、局部、标识结构。
- 原始 / Draco / Draco 解码后二次 Khronos glTF Validator 皆为 **0 error / 0 warning**。两次独立压缩 SHA-256 完全一致；点位有限。
- 17,960 三角面，4 材质网格，32,372 顶点；raw 1,020,008 B → GLB 53,224 B (0.05 MiB)。所有颜色与表面几何内置，0 外链图片。
- 源码/压缩 GLB 同位视角图像 PSNR：全景 56.90 dB，局部 51.65 dB；显示包围盒最大轴差 0.0000144 单位。
- 视觉边界：为认知/观赏服务的建筑、景观原创外观近似，非照片扫描或实测精细文物。部分微小纹饰、材料裂缝、动态光照仅近似。未在 Safari、iOS 或用户实际电脑验收，未部署 GitHub Pages。
