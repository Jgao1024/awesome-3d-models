# 颐和园佛香阁

[北京市官方网站园林介绍及图片](https://english.beijing.gov.cn/specials/ticketing/parks/202407/t20240719_3753037.html)、[官方实景视图](https://english.beijing.gov.cn/foreignersinbeijing/beijingthroughforeignerslens/202212/t20221201_2869980.html)核查八面三层、黄瓦、朱红木构与高台。模型约略重现万寿山前层叠石平台、台阶及树木，独立三组八角屋檐瓦垄、柱桁和支撑斗拱；台地地形非测绘，不复制原图。

## 本地验证与质量边界

- 实际 Chrome for Testing 159.0.8154.112 / WebGL2，源码及压缩 GLB 在一致灯光与正交相机下实渲染：全景、正面、背面、侧面、局部；人工检查实际全景、局部、标识结构。
- 原始 / Draco / Draco 解码后二次 Khronos glTF Validator 皆为 **0 error / 0 warning**。两次独立压缩 SHA-256 完全一致；点位有限。
- 120,996 三角面，9 材质网格，157,775 顶点；raw 5,326,188 B → GLB 614,264 B (0.59 MiB)。所有颜色与表面几何内置，0 外链图片。
- 源码/压缩 GLB 同位视角图像 PSNR：全景 58.50 dB，局部 51.63 dB；显示包围盒最大轴差 0.0000079 单位。
- 视觉边界：为认知/观赏服务的建筑、景观原创外观近似，非照片扫描或实测精细文物。部分微小纹饰、材料裂缝、动态光照仅近似。未在 Safari、iOS 或用户实际电脑验收，未部署 GitHub Pages。
