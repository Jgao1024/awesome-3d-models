# 悉尼歌剧院 / Sydney Opera House

## 建筑考据与原创取舍
- [Sydney Opera House – The spherical solution](https://www.sydneyoperahouse.com/our-story/the-spherical-solution)：真实设计由球面体系形成；白、奶油色陶瓷瓦覆盖弧形屋顶。此模型以连续双曲面造型近似可见外观，不声称采用实测球面控制点或建造数据。
- [Sydney Opera House – Jørn Utzon](https://www.sydneyoperahouse.com/our-story/jorn-utzon)：两组并列场馆屋顶、高低错落的帆形语汇和海港展台。
- [Sydney Opera House – Peter Hall](https://www.sydneyoperahouse.com/our-story/peter-hall)：屋顶下方的深色玻璃前厅和细密格栅。
- [Sydney Opera House – Monumental Steps](https://www.sydneyoperahouse.com/visit/our-venues/monumental-steps-podium-level)：宽阔石材台阶与平台。
- [Utzon Center – Om Jørn Utzon](https://utzoncenter.dk/om-joern-utzon-94)：公开建筑外观摄影作为比例、各向轮廓及色彩参考，仅用于视觉研究。

## 实作迭代
两组主要场馆的高低包络、多个凸曲帆状壳体、倾斜尖拱前缘、烟蓝深玻璃与铜褐色窗框、层叠石材台阶、弯曲海港平台、小餐厅展馆。以参数化曲面与真实几何做外围雕塑，纹理以原创新编浅奶油/象牙白瓦片和法线图表现细微颗粒与瓦缝，未复制任何照片、第三方模型或商业资产。首轮圆拱过于圆滑，第二轮将弧面调整为更尖锐的帆，第三轮增加曲面鼓度并独立处理小展馆与台阶基座，避免浮空。广场、栏杆及外部襟边为艺术近似，不是建筑实测或工程复刻。
## 最终技术与质量核验

- 标准 GLB 2.0：88,652 三角面、113,354 顶点、23 网格、14 材质、2 张内嵌贴图，5,148,840 字节。无外部资源、无音频。
- 两次独立导出 SHA-256 相同：dd385d03e492b92d49d2e1742346bfc21015754bd50df188ea4e491bde1ee142。
- Khronos glTF Validator 0 错误、0 警告；0 非有限坐标、0 越界索引、0 零面积三角面。
- 实际项目图库 URL /#/model/sydney-opera-house，源码、GLB 双模式成功加载，鼠标旋转与滚轮缩放实际改变画面，重置视角通过。源码与 GLB 的顶点/三角面、包围盒一致。
- 同机位同光照实际 WebGL2 渲染 4 个视角。源与 GLB 每像素通道平均绝对差（0–255）：
  - 港湾侧全景：0.031/255；PSNR 61.33 dB。
  - 城市侧全景：0.046/255；PSNR 60.17 dB。
  - 双组屋顶与台基：0.023/255；PSNR 63.30 dB。
  - 陶瓷屋面及玻璃前厅：0.117/255；PSNR 54.92 dB。
- 390×650 Linux 软件 WebGL2（阴影开启）5 次 readback 中位数：源码 783.3ms、GLB 660.5ms；非真机 FPS/手机、macOS Safari 验收。 
- 完全自包含的离线 HTML file:// 直接打开，4 个视角、自动旋转通过，无网络 HTTP 请求或 JS 异常。
- 仓库可用 node tools/export.mjs sydney-opera-house 重生成 GLB，使用项目本地预览工具重生成缩略图，无需自动部署。交付是静态模型，可旋转、缩放、平移观赏。
