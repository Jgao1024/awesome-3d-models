# 迪拜哈利法塔 / Burj Khalifa

## 外观考据
- [SOM — Burj Khalifa](https://www.som.com/projects/burj-khalifa/)：建筑师公开作品档案，参考螺旋退台、三翼及金属玻璃外观。
- [Burj Khalifa 官方 Architecture & Design](https://www.burjkhalifa.ae/the-tower/architecture-design/)：三个方向舒展的花瓣轮廓、视觉上逐级向中心收束并过渡到顶部尖塔。
- [CTBUH — Burj Khalifa](https://www.skyscrapercenter.com/dubai/burj-khalifa/3/)：公开建筑摄影中圆曲玻璃外墙、细银灰色窗格和多级深银色装饰带的外观特征。

## 原创建模与迭代
以三组曲线花瓣形外部轮廓、圆曲凸面、错位递减的翼和银色尖塔重现辨识度。18级艺术化收分不是逐层测绘，不含内部设施、结构模拟或工程测算。幕墙原创 PBR 贴图包含深浅钴蓝玻璃、细银色竖线、法线凹凸、金属度及粗糙度；楼身及银色伸缩轮廓是三维几何；底部三翼入口、棕榈和池水为简化景观表达。第一轮反射色偏暗且退台横条过显著；第二轮加深三翼曲面造型、增强浅银色竖向饰边、细化横线并删除无用切线/UV，将 GLB 由 2.85 MB 减至 2.03 MB。没有使用外部照片、购买成品模型或纹理。
## 最终技术与质量核验

- 标准 GLB 2.0：34,552 三角面、64,840 顶点、16 网格、15 材质、3 张内嵌贴图，2,029,400 字节。无外部资源、无音频。
- 两次独立导出 SHA-256 相同：56e37d96c0697a95da2563195021b266a88ed43149f4144c6a6c64c419cc36f7。
- Khronos glTF Validator 0 错误、0 警告；0 非有限坐标、0 越界索引、0 零面积三角面。
- 实际项目图库 URL /#/model/burj-khalifa，源码、GLB 双模式成功加载，鼠标旋转与滚轮缩放实际改变画面，重置视角通过。源码与 GLB 的顶点/三角面、包围盒一致。
- 同机位同光照实际 WebGL2 渲染 4 个视角。源与 GLB 每像素通道平均绝对差（0–255）：
  - 银蓝塔身全景：0.594/255；PSNR 38.82 dB。
  - 反向错落退台：0.574/255；PSNR 39.51 dB。
  - 玻璃幕墙及退台：1.173/255；PSNR 35.91 dB。
  - 三翼塔基及广场：1.032/255；PSNR 36.96 dB。
- 390×650 Linux 软件 WebGL2（阴影开启）5 次 readback 中位数：源码 643.3ms、GLB 425.0ms；非真机 FPS/手机、macOS Safari 验收。 
- 完全自包含的离线 HTML file:// 直接打开，4 个视角、自动旋转通过，无网络 HTTP 请求或 JS 异常。
- 仓库可用 node tools/export.mjs burj-khalifa 重生成 GLB，使用项目本地预览工具重生成缩略图，无需自动部署。交付是静态模型，可旋转、缩放、平移观赏。
