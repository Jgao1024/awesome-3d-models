# 蘑菇云 · 灰烬之冠 / Ash Crown

一个虚构的、静音的烟云特效。画面只表现云冠翻卷、弯曲烟柱与贴地薄雾；没有具名事件、场地或物体。造型、灯光与播放节奏由美术设计决定，没有现实尺寸或时间换算。

## 怎么看

在图库搜「蘑菇云」或直接打开本地图库的 `/#/model/mushroom-cloud`。默认动作 **云冠翻卷（Billow）** 首尾连续；**烟柱舒展（Unfurl）** 从较小的一团长成展开的云冠，回放时会重新开始。两者都可暂停、拖进度、旋转、缩放。

- **Three.js 源码模式**：真正采样三维密度，原始积云团块、褶皱噪声、笼罩烟柱的软阴影都可绕看。三个密度体叠加，云冠偏暖灰，颈部有弱铜色反照。桌面与窄视口使用不同的取样预算。
- **GLB 模式 / 下载到其他查看器**：标准 glTF 动画、无光照材质、顶点 RGBA、内部遮挡网格与许多有空间朝向的柔边云片，无需自定义着色器或外部资源。它沿用源码的造型、照明与动作，但并不存储源码专有的三维纹理；放大时颗粒、边缘及透明排序会有别。线框下能看到这些近似网格，不是适合 3D 打印的密闭实体。

## 原创与参考

[世界气象组织《国际云图集》：积云](https://cloudatlas.wmo.int/en/clouds-genera-cumulus.html) 用于观察大小不一的云瓣、亮部和阴影关系，而非复制任何照片。全部几何、体积数据、材质、噪声和动作由确定性程序生成；没有采样照片、视频或音频。技术接口见 [Three.js AnimationClip](https://threejs.org/docs/pages/AnimationClip.html)、[GLTFExporter](https://threejs.org/docs/pages/GLTFExporter.html) 与 [Khronos glTF Validator](https://github.com/KhronosGroup/glTF-Validator)。

## 复现和验收

- 运行 `node tools/export.mjs mushroom-cloud` 生成标准 GLB 并重建索引。用项目随附的 Three.js 版本；命令行需要支持仓库模块钩子的 Node。两份独立检出导出相同 SHA-256：`6f67b69e96a911dd6f3eabf4e5eeb0f481fbaf6eff9134be5b8cd04ab60f407b`。
- 运行 `CHROME_PATH=/path/to/chrome node tools/render_previews.mjs mushroom-cloud` 刷新真实图库缩略图。源码工厂可显式选 `createModel({portable:true})` 生成便携表示，Node 导出默认走该路径。
- GLB 3,178,308 字节，76 个网格、87,667 个三角面；2 个动画各 84 个轨道。Khronos 校验 0 错误、0 警告；已检查顶点、形变、索引、循环接缝和退化三角形。为降低重复叠色，下载版采用粗一级的内部遮挡网格，外围保留柔边。
- 已在真实 Chromium / WebGL2 经图库入口载入两种模式、切动作、暂停、拖动进度；另取相同动作相位及反面、俯视角度实渲。390 × 650 的本地软件渲染仅作兼容性检查；没有在实体 iPhone、Mac Safari 或硬件 GPU 上给出帧率保证。
