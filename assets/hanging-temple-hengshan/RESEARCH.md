# 恒山悬空寺

[大同市政府官方悬空寺](https://www.dt.gov.cn/english/placestovisit/202501/462779d3cdef476785e094810e2b8b54.shtml)确认恒山翠屏峰绝壁外观、传统木构及四十余殿阁；[官方城市导览内实景图](https://www.dt.gov.cn/english/xhtml/other/num_1/files/basic-html/page22.html)观察层叠灰瓦、赭红栏杆、明黄色壁和悬崖颜色。原创 cliff 纹层、可见走廊和近似外观组群；不复原承重/锚固工程、室内神像或测绘。

## 本地验证与质量边界

- 实际 Chrome for Testing 159.0.8154.112 / WebGL2，源码及压缩 GLB 在一致灯光与正交相机下实渲染：全景、正面、背面、侧面、局部；人工检查实际全景、局部、标识结构。
- 原始 / Draco / Draco 解码后二次 Khronos glTF Validator 皆为 **0 error / 0 warning**。两次独立压缩 SHA-256 完全一致；点位有限。
- 159,860 三角面，8 材质网格，154,484 顶点；raw 5,977,436 B → GLB 633,996 B (0.60 MiB)。所有颜色与表面几何内置，0 外链图片。
- 源码/压缩 GLB 同位视角图像 PSNR：全景 58.20 dB，局部 53.68 dB；显示包围盒最大轴差 0.0000071 单位。
- 视觉边界：为认知/观赏服务的建筑、景观原创外观近似，非照片扫描或实测精细文物。部分微小纹饰、材料裂缝、动态光照仅近似。未在 Safari、iOS 或用户实际电脑验收，未部署 GitHub Pages。
