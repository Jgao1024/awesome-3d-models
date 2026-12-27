# 台北101 · 原创模型

## 资料与边界

[台北101建筑方](https://www.taipei-101.com.tw/en/concept)、[设计建筑师说明](https://www.onenessarchitects.com/project/Taipei-101?lang=en)、[CTBUH技术资料](https://global.ctbuh.org/resources/papers/download/1650-structural-design-of-taipei-101-the-worlds-tallest-building.pdf)核对508米高度、8组8层竹节外扩模块、下段收分、上部尖塔及商业裙楼。深青绿色玻璃逐格材质、独立银灰柱与分层带，顶部冠部及裙楼入口、代表性如意纹原创几何。室内阻尼器与施工结构未建；外部连接与层高为视觉近似，不作实测。

## 本地验证与质量边界

- 实际 Chrome for Testing 159.0.8154.112 / WebGL2，源码及压缩 GLB 在一致灯光与正交相机下实渲染：全景、正面、背面、侧面、局部；人工检查实际全景、局部、标识结构。
- 原始 / Draco / Draco 解码后二次 Khronos glTF Validator 皆为 **0 error / 0 warning**。两次独立压缩 SHA-256 完全一致；点位有限。
- 152,212 三角面，7 材质网格，266,906 顶点；raw 8,940,820 B → GLB 623,804 B (0.59 MiB)。所有颜色与表面几何内置，0 外链图片。
- 源码/压缩 GLB 同位视角图像 PSNR：全景 56.54 dB，局部 50.28 dB；显示包围盒最大轴差 0.0000056 单位。
- 视觉边界：为认知/观赏服务的建筑、景观原创外观近似，非照片扫描或实测精细文物。部分微小纹饰、材料裂缝、动态光照仅近似。未在 Safari、iOS 或用户实际电脑验收，未部署 GitHub Pages。
