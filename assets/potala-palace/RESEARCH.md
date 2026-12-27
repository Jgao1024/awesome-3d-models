# 拉萨布达拉宫 · 外观研究与模型说明

这是面向图库的原创、可旋转建筑模型，主要表现从布达拉宫广场方向望去的宫堡与红山。目标是让近景和背面也成立，不把正面照片映到盒子上。所有几何、岩面颜色、木纹、灰浆与法线细节均由确定性的本地代码生成。没有下载、嵌入或再发布照片、扫描模型或商业贴图。

## 依据及取舍

| 观察依据 | 用在模型的哪里 |
|---|---|
| [联合国教科文组织世界遗产中心：Historic Ensemble of the Potala Palace, Lhasa](https://whc.unesco.org/en/list/707/)（见 [照片集](https://whc.unesco.org/en/list/707/gallery/)） | 红山与宫堡的关系；体量不是独立摆放的红、白两栋楼，而是逐级融合的组合。 |
| [Rubin Museum · Natasha Kimmet，Potala Palace](https://rubinmuseum.org/projecthimalayanart/essays/potala-palace/)；[插图版](https://rubinmuseum.org/projecthimalayanart/wp-content/uploads/sites/2/essays/71/Potala-Palace-I-Project-Himalayan-Art.pdf)，尤见第 2、5 页，历史远景和北侧实景 | 区分中央红宫、东西两侧不等高建筑、折返的长阶和坡脚聚落；背面参照另一方向的真实轮廓，不镜像南立面。 |
| [西藏自治区外事办公室：布达拉宫](https://wsb.xizang.gov.cn/xzjx/lyjd/201107/t20110713_100955.html) | 红宫前有大片白色晒佛台；藏式墙领、窗檐、鎏金覆铜屋面和宝瓶的材质与色彩区别，参考其描述。 |
| [Rene Heise，Potala Palace close up view，实拍细节](https://commons.wikimedia.org/wiki/File:Potala_Palace_close_up_view.jpg) | 窗周深色收边、凸出的横楣、红宫前中央多层廊、局部木构彩带以及东侧突出窗廊的视觉尺度。仅观察，不使用原图像素。 |

**辨识点。** 红宫南立面保留竖向廊道，晒佛台下段大面积留白，窗不是贴图黑点：在墙面留洞，另建洞壁、槛、分格与外挑小檐。东侧白宫、赭黄上层与西侧僧舍按不同的宽度、进深、标高错落衔接。由真实踏步形成的长阶贴着地形折返，配有低矮的墙领与入口门廊。多个贴金屋顶不是放大的同一座屋亭，长度、高度、方位与进深各有变化。

**实渲修订记录。** 第一轮总览中，白墙和土坡过于均匀，窗显得过宽。第二轮加入独立的灰浆、岩层、木材色彩与表面法线，收窄窗洞、加深洞口，区分平顶与金属屋面。从东侧近景又发现折返坡墙与山体间有过深的悬空感，于是重做坡道下的支撑地形和墙脚收口，在院台下补结构支撑，在两条坡道尽端加可见门廊。源模型与下载 GLB 分别加载到 Chromium 的 WebGL 中检查，未使用 AI 生成效果图代替模型。

**边界。** 这是以公开史料和外部视角重建视觉关系的美术模型，不是摄影测量或文保测绘数据。墙体尺寸、楼层与窗位、金顶精细纹饰、院落和阶梯路线、植被是近似；主景为宫堡，坡脚村落只取一截。未制作宫殿内部、壁画、禀赋用途或现代广场。展签中的任何局部装饰都不用于推定历史原物位置。

## 文件与重建

- `src/model.js`：建模工厂，三维开窗、折返台阶、金顶与岩坡几何。
- `src/surfaces.js`：本地可平铺色彩/法线微表面的确定性生成器；源与 GLB 均无外部贴图请求。
- `src/node-pixels.js`：为仓库自带的 Node 导出器提供原生环境缺失的 RGBA8 PNG 表面；浏览器不会载入 Node 模块。
- `model.glb`：图库自带 Draco 解码器支持的优化版，自包含 10 张原创贴图。下载可直接装入支持 Khronos Draco 的建模/查看器。
- `glb-info.json`：本 GLB 的真实 JSON 头；`preview.png` 是本模型实际渲染，而非资料照片。
- `dev/`：固定版本的可选离线打包工具，**不是运行图库所需依赖**；无需或触发任何 GitHub Actions/Pages。

在仓库根目录直接执行 `node tools/export.mjs potala-palace` 即可重建未压缩的高精度版本；若需重建与交付相同的小文件：

```sh
# 在仓库根目录；只有准备开发依赖这一步需要 npm 访问网络
npm install --prefix assets/potala-palace/dev --no-audit --no-fund --ignore-scripts
node tools/export.mjs potala-palace
cp assets/potala-palace/model.glb /tmp/potala-authored.glb
node assets/potala-palace/dev/pack.mjs /tmp/potala-authored.glb assets/potala-palace/model.glb
node assets/potala-palace/dev/check.mjs assets/potala-palace/model.glb /tmp/potala-decoded.glb
node tools/index.mjs
```

建模与本地打包都不会发布你的图库。压缩不减少三角形数，也不缩小贴图；颜色为逐顶点色、平铺色彩图与手工调幅的法线共同作用。对外观、性能的实际核验见下文。

## 核验（本地，不含线上部署）

- 最终交付：26 个合批网格、322,996 个三角面，10 张原创内嵌贴图，无外部模型、图片或网络纹理。
- 高精度导出 29,963,952 字节，Draco 交付 6,618,704 字节（减少 77.9%）。固定位置 17 位、法线 13 位、UV 18 位；全部三角面与各张 PNG 字节保留。
- 从相同的源导出独立压缩两次，SHA-256 完全一致：
  `c52fed56b9261f3d21ed3319f9ee25e5453238f27506d8e7f4d153ac8f0bf97c`。
- Khronos glTF Validator 2.0.0-dev.3.10：原始和 Draco 实际解码后的 GLB 均 0 错误、0 警告；交付容器也是 0 错误、0 警告。验证器对压缩扩展本身仅给信息提示，故另用 Draco 实际解码和浏览器加载确认，而非把它当作已经检验压缩数据。
- 使用项目实际图库深链接打开并切换“源码 / GLB”，两端均报告 26 个网格和 322,996 个三角面。从交付 GLB 捕获南、西南、背面、红宫、金顶和阶梯六个方向；另用独立 Chromium 场景对相同受光的源/交付模型进行 1450×845 同机位比较：
  - 南立面全景：平均通道差 0.282/255，95 分位 2/255，PSNR 46.69 dB。
  - 红宫近景：平均通道差 0.223/255，95 分位 1/255，PSNR 46.32 dB。
- 这些数字是桌面 Linux 软件 WebGL 与本地离线校验，不是对手机帧率、文保测量精度或真实照片色差的承诺。
