# 上海南浦大桥 · 螺旋引桥

[上海市政府基础事实](https://www.shanghai.gov.cn/english2019/pdf/2018-ShanghaiBasicFacts.pdf#page=45)核对跨黄浦江背景，[Guinness官方纪录](https://www.guinnessworldrecords.com/world-records/113253-largest-spiral-access-to-a-bridge)确认423米主跨、约180米直径两转螺旋。原创两座门式桥塔、斜拉索、象征性螺旋引桥及河面，不精确重建交通路网、支座或结构。

## 本地验证与质量边界

- 实际 Chrome for Testing 159.0.8154.112 / WebGL2，源码及压缩 GLB 在一致灯光与正交相机下实渲染：全景、正面、背面、侧面、局部；人工检查实际全景、局部、标识结构。
- 原始 / Draco / Draco 解码后二次 Khronos glTF Validator 皆为 **0 error / 0 warning**。两次独立压缩 SHA-256 完全一致；点位有限。
- 19,800 三角面，6 材质网格，30,679 顶点；raw 985,200 B → GLB 85,104 B (0.08 MiB)。所有颜色与表面几何内置，0 外链图片。
- 源码/压缩 GLB 同位视角图像 PSNR：全景 58.72 dB，局部 52.88 dB；显示包围盒最大轴差 0.0000044 单位。
- 视觉边界：为认知/观赏服务的建筑、景观原创外观近似，非照片扫描或实测精细文物。部分微小纹饰、材料裂缝、动态光照仅近似。未在 Safari、iOS 或用户实际电脑验收，未部署 GitHub Pages。
