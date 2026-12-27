# 上海外滩和平饭店北楼 / 沙逊大厦
- [上海市政府](https://www.shanghai.gov.cn/nw5827/20200905/0001-5827_632318.html) 确认1929年竣工、77米建筑高度及绿色铜质四坡屋顶。 [上海博物馆建筑条目](https://www.shanghaimuseum.net/mu/frontend/pg/article/id/I00000700) 说明A形平面、朝江立面十三层、19米绿铜尖顶。
- [修缮 / 上海建筑设计研究院](https://www.siadr.com/projectdetails/5d9f3632e4d1cc030e241f15/) 说明修缮对南京路三处遮阳雨篷和原建筑外观的恢复；模型采用修缮后状态。
- 参照 [2020年实际航拍](https://commons.wikimedia.org/wiki/File:和平饭店北楼·华懋饭店·上海.jpg) 及 [2025年侧面影像](https://commons.wikimedia.org/wiki/File:Peace_Hotel_-_Sassoon_House_20251127.jpg) 辨认狭面三拱、三组窗、竖向饰条、塔顶收分与长翼。外部花岗石独立色块、石材腰线与窗套、三拱门与铜窗栅、三雨篷、有实际中空内院与梯形A形斜侧翼、连续屋顶铜板立缝及阶梯塔顶为原创三维几何。
- 体量高度和铜顶控制取公开数据；建筑纵深、庭院尺寸和西楼变化、雕刻精确花纹、现场尺度缺乏测绘原图，均为图像观察的估算。没有复制照片作为纹理，亦无第三方模型、标志或内部客房细节；外观不是逐厘米测绘模型。
- GLB 695,052 B（源导出3,668,324 B），74,398面、38合并网格、132,696顶点；实际 Chromium 图库源码/GLB三角面、网格、主尺寸完全一致。Draco 解压双向最大位置误差折米约1.15毫米。Khronos 2.0.0-dev.3.10 压缩/解压0错误0警告、无退化面/坏法线/数字非法。预览为源码与实际GLB几何的真实 WebGL 渲染。
- 使用本项目原生 Three 工厂导出。可运行 node tools/export.mjs shanghai-peace-hotel-north，然后用随目录的 compress-glb.mjs（gltf-transform 4.5.1、draco3dgltf 1.5.9）生成可复现压缩版本；无需远程构建。
