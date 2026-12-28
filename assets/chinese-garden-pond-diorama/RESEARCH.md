# 江南中式园林微景观

[大都会艺术博物馆中式园林教学](https://www.metmuseum.org/ko/learn/educators/lesson-plans/the-chinese-garden-court)和[园林研究](https://resources.metmuseum.org/resources/metpublications/pdf/A_Chinese_Garden_Court.pdf#page=15)作为虚实、山石、小池、白墙瓦檐等一般传统参考。原创江南微景观，月洞门、小石桥、亭、竹、荷花和太湖石意象，不仿某特定园林设计或复制图片。

## 本地验证与质量边界

- 实际 Chrome for Testing 159.0.8154.112 / WebGL2，源码及压缩 GLB 在一致灯光与正交相机下实渲染：全景、正面、背面、侧面、局部；人工检查实际全景、局部、标识结构。
- 原始 / Draco / Draco 解码后二次 Khronos glTF Validator 皆为 **0 error / 0 warning**。两次独立压缩 SHA-256 完全一致；点位有限。
- 50,084 三角面，9 材质网格，85,517 顶点；raw 2,717,900 B → GLB 428,692 B (0.41 MiB)。所有颜色与表面几何内置，0 外链图片。
- 源码/压缩 GLB 同位视角图像 PSNR：全景 61.04 dB，局部 57.64 dB；显示包围盒最大轴差 0.0000130 单位。
- 视觉边界：为认知/观赏服务的建筑、景观原创外观近似，非照片扫描或实测精细文物。部分微小纹饰、材料裂缝、动态光照仅近似。未在 Safari、iOS 或用户实际电脑验收，未部署 GitHub Pages。
