# 吉隆坡石油双塔

[PETRONAS官方设计说明](https://www.petronastwintowers.com.my/the-towers/design-structure/)与[官方历史](https://www.petronastwintowers.com.my/the-towers/the-stories/)核对451.9米、88层、八角星柱面、尖顶及双层连接空桥。原创金属环、逐层玻璃窗、退台塔冠与天桥外观，精确结构系统不在范围，无复制扫描或照片。

## 本地验证与质量边界

- 实际 Chrome for Testing 159.0.8154.112 / WebGL2，源码及压缩 GLB 在一致灯光与正交相机下实渲染：全景、正面、背面、侧面、局部；人工检查实际全景、局部、标识结构。
- 原始 / Draco / Draco 解码后二次 Khronos glTF Validator 皆为 **0 error / 0 warning**。两次独立压缩 SHA-256 完全一致；点位有限。
- 127,968 三角面，6 材质网格，229,144 顶点；raw 7,839,600 B → GLB 412,488 B (0.39 MiB)。所有颜色与表面几何内置，0 外链图片。
- 源码/压缩 GLB 同位视角图像 PSNR：全景 53.52 dB，局部 53.53 dB；显示包围盒最大轴差 0.0000022 单位。
- 视觉边界：为认知/观赏服务的建筑、景观原创外观近似，非照片扫描或实测精细文物。部分微小纹饰、材料裂缝、动态光照仅近似。未在 Safari、iOS 或用户实际电脑验收，未部署 GitHub Pages。
