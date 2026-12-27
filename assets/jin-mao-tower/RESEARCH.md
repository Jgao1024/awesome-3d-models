# 上海金茂大厦 · 外观模型

## 研究依据与设计

- [SOM · Jinmao Tower](https://www.som.com/projects/jin-mao-tower/)：421 m（四舍五入）、88 层。建筑呈逐渐收分的塔身、宝塔冠和金属/玻璃幕墙。
- [SOM · 20th anniversary](https://www.som.com/news/jin-mao-tower-chinas-first-supertall-celebrates-20th-anniversary/)：八角核心与八的韵律。
- [金茂幕墙供应商 Permasteelisa](https://www.permasteelisagroup.com/historic-project/jin-mao-tower/)：420.5 m，铝合金翼片、钢条和独立幕墙板块。本作以 420.5 m 为塔顶高度。
- [建筑师关于收分楼层的公开 CTBUH 论文](https://global.ctbuh.org/paper/1012#page=3)：低段按 16、14、12、10 层，上段按 8 到 1 层递进。取该数学比例，模型采用近似层高并从公开照片核对塔身比例。
- [上海城市旅游官方介绍](https://www.meet-in-shanghai.net/en/tourist-attraction/jin-mao-tower-observation-deck-on-the-88th-floor-384945/)：金茂大厦及观光层。
- [入口实景](https://www.pn-gc.cn/images/0loupantu/r1.jpg) 与 [塔冠高位实景](https://ik.imagekit.io/tvlk/blog/2023/10/thap-kim-mau-2-823x1024.jpg)：拱形玻璃雨棚、圆形金属入门框，塔冠层叠收进与亮色竖肋。仅观察外观，不使用任何照片像素。

主体采用具备深凹槽的多折面八角外轮廓，而非平滑圆柱加条纹；每个楼段渲染逐层拼接的窄玻璃板、横亮带、外挑钢肋与深色机械屏条。塔冠由一组可从侧面看见真实台阶的收分实体组成，独立建中央尖塔。基座按实景的拱棚及大圆形入口特征做门廊近景、石材和低层裙房，并添加铺石与绿化。初版的楼身过于光滑、顶部读起来像锥形，实渲后增加纵向凹深、调整逐级收分的冠部、压低玻璃亮度，并补屋顶设备和石材基座。

仅用于外部展示，窗位、局部设备、裙房尺寸、场地边界及层高为美术近似，不是测绘、结构或室内模型。所有网格、色彩分布由本地新代码生成；参考照片不在交付中。

## 本地验收与性能

- 18 个合并网格、165,676 个三角面，原始 GLB 8,963,656 B → Draco GLB 604,580 B，面数完全保留。所有外表面材质用几何和标准 PBR/顶点颜色；没有外部纹理、在线模型或付费服务。
- 原 GLB、交付容器和实际 Draco 解码后的 GLB 均由 Khronos glTF Validator 检查：0 错误、0 警告。压缩扩展的验证器仅支持容器，因此另用真实 Draco 解码检查有限顶点、网格和面数。
- 固定位置 17 位、法线 13 位、颜色 8 位。独立重复编码 SHA-256 完全一致：`8a60f3b71e341942ccaa9bc993188a5a5c988e840a65ee95d019c83706382007`。
- Chromium/Linux 实际绘制正面、侧面、斜面、背面、塔顶、底部入口和幕墙近景；相同机位的源模型与优化 GLB 对照，平均 RGB 通道差（0–255）：全景 0.046，塔顶 0.024。非手机实测帧率，也不代表照片级测量精度。
- 图库兼容 `src/model.js` 及可直接下载的 `model.glb`；没有改动公用渲染器，没有触发远程构建。

## 重建

仓库根目录用既有导出器：`node tools/export.mjs <slug>`，可得到未压缩的模型；若需要交付版体积，再安装该资产 `dev/package.json` 中的固定版本开发依赖（只在本地、无需付费），运行 `node assets/<slug>/dev/pack.mjs 未压缩.glb model.glb`。完成后 `node tools/index.mjs` 即可刷新自己的本地目录。不需要部署或调用 GitHub Actions。

