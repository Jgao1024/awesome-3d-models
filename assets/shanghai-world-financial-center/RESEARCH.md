# 上海环球金融中心 · 外观模型

## 研究依据与设计

- [环球金融中心官方项目概况](https://www.swfc-shanghai.com/about_intro.php?l=en)：492 米、101 地上层，KPF 设计。
- [Mori Building · Shanghai World Financial Center](https://www.mori.co.jp/en/projects/swfc/)：建筑综合体地点、项目团队、与世纪大道及中央绿地的关系。
- [CTBUH 论文：Shanghai World Financial Center: Without Compromise](https://global.ctbuh.org/resources/papers/download/1324-shanghai-world-financial-center-without-compromise.pdf#page=3)：方柱基面边长 58 米，两个向上变窄的曲面切出六边形截面，最后渐收至对角线。模型据此以 58 m 正方形为基准，用连续渐变截面构造两侧切面。
- [由 KPF 上传的设计项目简介（建筑师方）](https://archinect.com/kohnpedersenfox/project/shanghai-world-financial-center)：方柱与对向弧切、顶端贯通的天窗形体。
- [2008 年项目方资料](https://www.swfc-shanghai.com/up_pdf/1321340644_23490.pdf#page=10) 和 [CTBUH 外观照片](https://www.skyscrapercenter.com/build/shanghai-world-financial-center/131)：建成版本为倒梯形贯通开口，不是最早圆洞方案。
- [KPF 项目介绍（含裙房）](https://www.archilovers.com/projects/11614/shanghai-world-financial-center.html)：低层方、圆及斜线关系，基座不同入口，采用近似的外部景观布局。
- [Skyscraper Museum 外部立面图](https://old.skyscraper.org/EXHIBITIONS/TEN_TOPS/swfcelevations.jpg) 及 [实景斜视](https://live.staticflickr.com/8327/29081698821_8641c19dc7_b.jpg)：幕墙斜界线、边缘光泽、顶端空洞。仅作为视觉资料，未使用其中像素或模型。

方柱保留对角轴，另一方向按平滑函数向屋顶收窄，所以从正面看见标志性的开洞，从正侧面则读出逐级变薄的楔形，而非用普通等截面高楼贴黑梯形。倒梯形开口的正、反面是分开构造的左右壁，独立建两侧洞壁、底槛和顶桥下表面。顶桥横向金属带、幕墙板块、钢边线、下层三维入口棚以及弧形/角度裙房均直接建模。

初版实渲光泽过于均匀，增加切面和四周玻璃的明暗差、连续幕墙底衬、低调收口与裙房底部支撑。存在公开资料无法确认的局部尺寸，以艺术近似处理；未建内部、平面图和实际设备。独立 Three.js 射线测试：24 条从正反两面穿过梯形窗口内部的射线均为零交点；10 条旁侧、上方或下方实体对照射线都有交点。显示网格高度含金属屋顶收边约 492.156 m（比例 1:200）。

所有几何和材质为原创程序生成；参考照片未进项目。

## 本地验收与性能

- 15 个合并网格、128,882 个三角面，原始 GLB 6,253,168 B → Draco GLB 546,092 B，面数完全保留。所有外表面材质用几何和标准 PBR/顶点颜色；没有外部纹理、在线模型或付费服务。
- 原 GLB、交付容器和实际 Draco 解码后的 GLB 均由 Khronos glTF Validator 检查：0 错误、0 警告。压缩扩展的验证器仅支持容器，因此另用真实 Draco 解码检查有限顶点、网格和面数。
- 固定位置 17 位、法线 13 位、颜色 8 位。独立重复编码 SHA-256 完全一致：`754f27610debfa5331a65df3e97fdc61e80acc6720a10961b5169b579aeb6186`。
- Chromium/Linux 实际绘制正面、侧面、斜面、背面、塔顶、底部入口和幕墙近景；相同机位的源模型与优化 GLB 对照，平均 RGB 通道差（0–255）：全景 0.026，塔顶 0.037。非手机实测帧率，也不代表照片级测量精度。
- 图库兼容 `src/model.js` 及可直接下载的 `model.glb`；没有改动公用渲染器，没有触发远程构建。

## 重建

仓库根目录用既有导出器：`node tools/export.mjs <slug>`，可得到未压缩的模型；若需要交付版体积，再安装该资产 `dev/package.json` 中的固定版本开发依赖（只在本地、无需付费），运行 `node assets/<slug>/dev/pack.mjs 未压缩.glb model.glb`。完成后 `node tools/index.mjs` 即可刷新自己的本地目录。不需要部署或调用 GitHub Actions。

