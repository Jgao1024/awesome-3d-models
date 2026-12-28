# 新加坡滨海湾金沙

[滨海湾金沙官方建筑介绍](https://www.marinabaysands.com/guides/exceptional-experiences/marina-bay-sands-architecture.html)确认三座57层酒店塔楼、约191米及顶部1.2公顷平台。原创收敛双翼塔体、幕墙层线和船形SkyPark、顶上绿色景观与泳池。轮廓、局部结构和平台陈设为视觉近似，不含室内、工程图或精确测绘。

## 本地验证与质量边界

- 实际 Chrome for Testing 159.0.8154.112 / WebGL2，源码及压缩 GLB 在一致灯光与正交相机下实渲染：全景、正面、背面、侧面、局部；人工检查实际全景、局部、标识结构。
- 原始 / Draco / Draco 解码后二次 Khronos glTF Validator 皆为 **0 error / 0 warning**。两次独立压缩 SHA-256 完全一致；点位有限。
- 125,380 三角面，7 材质网格，248,532 顶点；raw 8,428,456 B → GLB 561,904 B (0.54 MiB)。所有颜色与表面几何内置，0 外链图片。
- 源码/压缩 GLB 同位视角图像 PSNR：全景 52.42 dB，局部 51.10 dB；显示包围盒最大轴差 0.0000071 单位。
- 视觉边界：为认知/观赏服务的建筑、景观原创外观近似，非照片扫描或实测精细文物。部分微小纹饰、材料裂缝、动态光照仅近似。未在 Safari、iOS 或用户实际电脑验收，未部署 GitHub Pages。
