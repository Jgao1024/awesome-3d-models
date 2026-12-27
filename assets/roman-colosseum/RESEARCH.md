# 罗马斗兽场（现存遗址）

- [罗马市官方旅游部门](https://turismoroma.it/en/places/flavian-amphitheatre-colosseum)：椭圆建筑189×156米、高约48米，原有三层拱券各80个、最上层方窗；这是宏观控制数据。
- [罗马斗兽场考古公园的中世纪考古说明](https://colosseo.it/en/opere/life-in-the-colosseum-in-the-middle-ages-1-domus-and-cryptae/) 记录外圈倒塌后北侧仅余33座拱。采用北弧33个实际通透拱券；外围高墙与南侧缺失墙、内层较低的现存砖拱环、19世纪端部斜加固体分别建模。
- 观测参考：[2021实际航拍](https://commons.wikimedia.org/wiki/File:Rom_Colosseum_Sept_2021_1.jpg)、[2024南侧](https://commons.wikimedia.org/wiki/File:Colosseum_from_the_south.jpg)、[2024内场与地下遗迹](https://commons.wikimedia.org/wiki/File:Arena_floor_and_hypogeum_of_the_Colosseum,_wide_view.jpg)、[2026内场阶梯和支撑肋](https://commons.wikimedia.org/wiki/File:Rome_-_Colosseum,_interior_overview.jpg)。仅观察照片中的形状与历史事实，照片没有作为纹理或资产使用。实拍表明北外层浅色石、残存南内圈红褐砖与不规则屋顶线、露出的径向看台支撑肋、地下通道和现代局部木地板。
- 模型基于今日遗址约2021–2025的形态，原始竞技场不是完整复原。竞技场内低层墙、部分木地板、80个扇区径向墙和残缺座阶采用独立程序化几何，内廊券洞真实穿透。拱脚、拱券分块、柱式（下塔司干/多立克，中爱奥尼，上科林斯近似）与层间檐口采用不同网格。材质以浅暖灰石、风化露砖为主，并增加石材色差、勾缝、夹孔和砖缝。
- [考古公园南侧新整理工程](https://colosseo.it/en/southern-ambulatories/) 在此基准以后仍有变化；本资产不声称实时再现工程、地下墙精确测绘、每道破损边线或展陈步道的逐厘米原貌。模型不含城市四周其他建筑、游客或道路，不包含古代战斗场景。
- Three.js 原创源码、GLB、索引与本地浏览器同源。按米建模，从根节点缩放至0.032用于图库。GLB使用标准 Draco 压缩；常规 `node tools/export.mjs roman-colosseum` 得未压缩版；可选用随目录的 `compress-glb.mjs` 和 gltf-transform 4.5.1 / draco3dgltf 1.5.9 重新压缩；运行 `node tools/index.mjs` 刷新当前项目索引。无需远程构建。

## 实测（最终）
- Khronos glTF Validator 2.0.0-dev.3.10：压缩及解压版本均零错误、零警告；压缩扩展的检验限制与未使用对象为信息项。
- Node 导出与 Chromium 实际图库原始源码均为 237,317 个三角面，43 个合并材质网格；GLB 图库也为同数值。压缩从 11,394,612 B 到 2,105,112 B，解压和原始几何双向最近点最大误差按 0.032 缩放折合约 5.17 毫米。检测无非法数字、退化面、坏法线。DRACO 解码可能变化顶点重复数；三角面与几何保留。
- 实际 Chromium/WebGL 渲染图见预览及 ZIP 四视图，非概念图或照片贴图；真实旋转查看可看到外壁后侧及地下遗迹。外形非实地激光扫描。
