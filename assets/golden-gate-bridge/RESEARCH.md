# 旧金山金门大桥 · 原创模型

## 资料与边界

[官方桥梁外观统计](https://www.goldengate.org/exhibits/facts-and-figures-about-the-bridge/)：主跨约1280米，悬索段约1966米，双塔高227米。[官方色彩及装饰艺术](https://www.goldengate.org/bridge/history-research/bridge-features/color-art-deco-styling/)核实International Orange及塔身线条。自建双塔、悬索曲线、垂直吊索、桥面桁架、路面和两端近似地景；不复制工程图或受保护照片、不作结构工程数据用途，不模拟任何事故/攻击或通行细节。

## 本地验证与质量边界

- 实际 Chrome for Testing 159.0.8154.112 / WebGL2，源码及压缩 GLB 在一致灯光与正交相机下实渲染：全景、正面、背面、侧面、局部；人工检查实际全景、局部、标识结构。
- 原始 / Draco / Draco 解码后二次 Khronos glTF Validator 皆为 **0 error / 0 warning**。两次独立压缩 SHA-256 完全一致；点位有限。
- 46,744 三角面，6 材质网格，72,273 顶点；raw 2,311,436 B → GLB 159,948 B (0.15 MiB)。所有颜色与表面几何内置，0 外链图片。
- 源码/压缩 GLB 同位视角图像 PSNR：全景 55.75 dB，局部 45.85 dB；显示包围盒最大轴差 0.0000112 单位。
- 视觉边界：为认知/观赏服务的建筑、景观原创外观近似，非照片扫描或实测精细文物。部分微小纹饰、材料裂缝、动态光照仅近似。未在 Safari、iOS 或用户实际电脑验收，未部署 GitHub Pages。
