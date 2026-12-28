# 悉尼海港大桥

[Transport for NSW文物管理官方报告](https://www.transport.nsw.gov.au/system/files/media/documents/2023/sydney-harbour-bridge-conservation-management-plan_0.pdf#page=133)核实主拱503米、拱顶高134米及两端花岗岩塔柱。原创灰色钢桁拱外观、吊杆、桥面与概念岸线；非工程用模型，未复制设计图/受保护照片，无通行或内部数据。

## 本地验证与质量边界

- 实际 Chrome for Testing 159.0.8154.112 / WebGL2，源码及压缩 GLB 在一致灯光与正交相机下实渲染：全景、正面、背面、侧面、局部；人工检查实际全景、局部、标识结构。
- 原始 / Draco / Draco 解码后二次 Khronos glTF Validator 皆为 **0 error / 0 warning**。两次独立压缩 SHA-256 完全一致；点位有限。
- 17,800 三角面，6 材质网格，30,207 顶点；raw 959,776 B → GLB 65,084 B (0.06 MiB)。所有颜色与表面几何内置，0 外链图片。
- 源码/压缩 GLB 同位视角图像 PSNR：全景 59.14 dB，局部 50.80 dB；显示包围盒最大轴差 0.0000034 单位。
- 视觉边界：为认知/观赏服务的建筑、景观原创外观近似，非照片扫描或实测精细文物。部分微小纹饰、材料裂缝、动态光照仅近似。未在 Safari、iOS 或用户实际电脑验收，未部署 GitHub Pages。
