# 罗马万神殿

[意大利文化部万神殿](https://direzionemuseiroma.cultura.gov.it/en/pantheon/)与[官方建筑史](https://direzionemuseiroma.cultura.gov.it/en/pantheon/historical-background/)确认圆厅43.30米直径及高度，圆形穹顶和天眼；[文化部档案](https://bncf.cultura.gov.it/wp-content/uploads/2023/05/Catalogo_Roma_ritrovata_compressed.pdf#page=63)确认八柱科林斯门廊。原创罗马砖筒壁、阶环穹顶、门廊与历史铭文象征几何；无完整室内壁画或工程复原。

## 本地验证与质量边界

- 实际 Chrome for Testing 159.0.8154.112 / WebGL2，源码及压缩 GLB 在一致灯光与正交相机下实渲染：全景、正面、背面、侧面、局部；人工检查实际全景、局部、标识结构。
- 原始 / Draco / Draco 解码后二次 Khronos glTF Validator 皆为 **0 error / 0 warning**。两次独立压缩 SHA-256 完全一致；点位有限。
- 75,466 三角面，6 材质网格，103,613 顶点；raw 3,561,764 B → GLB 310,404 B (0.30 MiB)。所有颜色与表面几何内置，0 外链图片。
- 源码/压缩 GLB 同位视角图像 PSNR：全景 63.85 dB，局部 58.85 dB；显示包围盒最大轴差 0.0000090 单位。
- 视觉边界：为认知/观赏服务的建筑、景观原创外观近似，非照片扫描或实测精细文物。部分微小纹饰、材料裂缝、动态光照仅近似。未在 Safari、iOS 或用户实际电脑验收，未部署 GitHub Pages。
