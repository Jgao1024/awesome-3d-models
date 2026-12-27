# 纽约世界贸易中心原双子塔 / Original World Trade Center Twin Towers

## 设计与范围
这是对完好历史外观的原创建筑艺术模型。强调银灰色竖向饰条、深色细窗、两塔近似等高而错位的轮廓、北塔的白银天线、南塔平顶与观景栏杆的视觉区别，以及底层高耸尖拱状装饰。以浅色石材、圆形喷泉、抽象铜色球形饰物、树木与代表性低楼表现广场气氛。低楼布局、喷泉与屋顶细节为简化的原创艺术表达，不逐项复制真实设施或雕塑。无内部结构、测绘数据、真实设施配置或力学模型。仅供历史建筑外观展示。

## 公开建筑外观参考
- [Smithsonian National Portrait Gallery — Minoru Yamasaki, World Trade Center Architect](https://npg.si.edu/blog/minoru-yamasaki-world-trade-center-architect)：窄窗、连续竖向铝饰面的建筑语言。
- [The Skyscraper Museum — Architecture](https://old.skyscraper.org/EXHIBITIONS/WTC_MONUMENT/CONTENT/html/main_architecture.html)：塔楼与广场的高低体量对比、错位和极细竖向节奏。
- [The Skyscraper Museum — Exhibition of the Original World Trade Center Model](https://old.skyscraper.org/EXHIBITIONS/WTC_MODEL/wtcmodel.htm)：历史建筑展示模型与园景的微缩表达。
- [Library of Congress — Balthazar Korab, Exterior. Entrance Sphere at Plaza Fountain sculpture. Overhead view](https://www.loc.gov/pictures/item/2021637339/)：圆形广场喷泉、浅色铺装、低楼的建筑意象。
- [Library of Congress — Carol M. Highsmith, World Trade Center Towers and New York City skyline](https://www.loc.gov/pictures/item/2011630565/)：双塔的建筑轮廓与外观比例。

仅参考这些公开建筑资料中的完整历史外观。不使用外部下载的网格、摄影贴图或专有模型。所有几何由 Three.js 原创生成；幕墙三张贴图由确定性数学图案创作而非照片映射。

## 工程取舍
- 第一轮采用大量实际凸起铝饰条与单独窗格，进行多角度实际浏览器预览；远景亚像素重复网格造成明显摩尔纹，且三角面约 160,510。未作为最终交付。
- 最终方案以带 mipmap 的原创 PBR 幕墙表现密集铝饰面、深窗和微细反射；透明窗不参与深度排序；门厅尖拱、柱状饰条、楼顶边缘、栏杆、天线、广场和低楼仍是实体网格。增加材质深度间隔以避免近似共面的冲突。
- 交付模型为未压缩扩展的标准 GLB 2.0；内嵌 3 张材质纹理（颜色、法线、金属度/粗糙度）。不依赖远程纹理、额外解码器或第三方资产。src/node-pixels.js 复用同项目的 Node PNG 像素导出适配实现。
- Node 与浏览器使用同一源；导出保持显式切线，避免源和 GLB 的法线方向不一致。GLB 不包含碰撞、结构数据、运动或仿真，用户可在查看器中旋转放大。
- 用户可在仓库根目录运行 node tools/export.mjs world-trade-center-twin-towers 和 CHROME_PATH=/path/to/chrome node tools/render_previews.mjs world-trade-center-twin-towers 重新生成模型及缩略图。无需 GitHub Actions。

## 本地验证（不是手机、Mac 原生帧率或测绘精度认证）
- 最终 64,286 三角面、137,972 顶点、56 网格、20 材质、3 张原创内嵌贴图；对比此前几何实验减少约 59.9% 三角面。
- 5,677,760 字节。两次独立 Node 导出字节完全相同，SHA-256：db8bf2c3e1701285527ee93bed7a15bed0e48902f26326fa0f5aa5843f8b488a。
- Khronos glTF Validator：0 错误、0 警告；无非有限顶点、越界索引、零面积三角面或外部资源引用。
- 实际本地图库 /#/model/world-trade-center-twin-towers：源码和 GLB 均成功加载，鼠标旋转、滚轮缩放以及重设视图通过；二者统计与包围盒一致。
- 实际 Chrome WebGL2/SwiftShader 六视角同机位、同光照的源/GLB 渲染比较（1080×1180），差异主要出自纹理采样与 mipmap/各向异性状态：
  - 正面全景：平均绝对通道差 1.503/255，PSNR 33.49 dB。
  - 反向全景：平均绝对通道差 1.125/255，PSNR 37.44 dB。
  - 广场：平均绝对通道差 2.416/255，PSNR 33.00 dB。
  - 屋顶：平均绝对通道差 2.188/255，PSNR 32.18 dB。
  - 幕墙：平均绝对通道差 3.417/255，PSNR 31.51 dB。
  - 门厅：平均绝对通道差 1.292/255，PSNR 36.35 dB。
- 390×650 软件 WebGL、开启阴影的 9 次 GPU readback 代理耗时中位数：源码 1314.6 ms、GLB 1345.6 ms。在共享 Linux 软件渲染器测得，不能代表真实手机或 Apple Silicon 性能。
- 离线单文件 HTML 直接打开（file://）：全景、广场、楼顶、门厅四个视角、自转功能均通过；零 HTTP 请求，零 JS 异常。预览和截图均来自实际模型。

## 交付文件
src/model.js、src/facades.js、src/node-pixels.js、model.glb、meta.json、glb-info.json、preview.png。可将标准 GLB 导入兼容查看器。原创建模源码与素材随项目保留。静态建筑，无音频。
