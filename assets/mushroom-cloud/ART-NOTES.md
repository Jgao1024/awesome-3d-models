# 蘑菇云 · 灰烬之冠 / Ash Crown V2

虚构、静音的云雾艺术习作。本版按实际观看反馈重做了色彩、体积和上下比例。素材没有现实场地、真实事件、现实尺寸或时间换算；动作时长只是播放器里的节奏。

## 画面改动

- **顶冠**：重新布局上层偏心隆起、翻卷外沿和下方悬垂烟瓣，局部挖出不连续凹槽，不再是一整团均匀受光的白云。
- **下层**：把分散的薄雾改成有厚度、前后相接的宽烟堤。云冠和下烟堤都加宽，底层略宽于上层。主角度、相同相位、780 × 620 画幅的可见投影宽度如下；这些是画面像素，不是现实尺度。

  | 固定镜头的投影宽度 | 第一版 | 第二版 |
  | --- | ---: | ---: |
  | 云冠 | 386 px | 545 px |
  | 下烟堤 | 382 px | 593 px |

  同一镜头，以各部件单独渲染后 Alpha > 64/255 的外界计算。第二版默认循环的这一相位下，底部比云冠宽 8.8%；改变动画相位或观察角度，比例会自然变化。
- **明暗**：主材质改成炭黑、石墨灰及有限的冷灰轮廓光。暗红与浅橘只混入几段有遮挡的折缝。细节保持在三维材质里，绕到背面仍然存在；不是给截图套滤镜。暗部数据采用平方根编码后在着色器还原，以减少低亮度色阶断层。

## 播放与使用

图库搜「蘑菇云」或使用本地图库的 `/#/model/mushroom-cloud`。**云冠翻卷 / Billow** 是无缝循环；**烟柱舒展 / Unfurl** 展现从聚集到展开的动作，会从头回放。可暂停、拖进度条和绕看。

- **Three.js 源码**：真正的 WebGL2 三维体积取样。云冠、烟柱、下烟堤共用空间照明，又可以分别翻卷。窄视口减少步数。推荐用这一模式看烟丝和低亮度细节。
- **标准 GLB**：为 Blender 和通用查看器提供无需外部资源的几何近似，包含两套完整关键帧。内层遮挡网格减少不必要的透明叠色，外围采用不同朝向的柔边云片。不是截图公告牌，也不携带专有体积着色器，不能保证毛边、细小暗纹和源码逐像素一致；不适合当作闭合的打印件。

## 创作参考与验收

用[世界气象组织《国际云图集》：积云](https://cloudatlas.wmo.int/en/clouds-genera-cumulus.html)观察云体形状和明暗分层；[Blender Principled Volume 手册](https://docs.blender.org/manual/en/4.5/render/shader_nodes/shader/volume_principled.html)仅作为密度、散射色与局部发光可分开处理的美术参考。没有复制参考图片或录音。网格、纹理、颜色和动作均由原创、固定种子的程序生成。动画与导出接口见 [Three.js AnimationClip](https://threejs.org/docs/pages/AnimationClip.html) 和 [GLTFExporter](https://threejs.org/docs/pages/GLTFExporter.html)。

- Node 按仓库约定运行 `node tools/export.mjs mushroom-cloud`。两份独立检出导出 SHA-256：`ef48497dad5f437ff4046c2585ce432861ddcf40857e407758fcc0a2ea09ae16`。需要图库缩略图时可运行 `CHROME_PATH=/path/to/chrome node tools/render_previews.mjs mushroom-cloud`。
- GLB **4,415,240 字节**，74 个网格、127,273 个三角面；两个动作各 82 条轨道。Khronos Validator 0 错误、0 警告，网格没有非有限数据、越界索引或退化三角形。GLB 内部完全自包含。
- 已走实际图库入口：切换源码 / GLB、切动作、暂停、拖进度、旋转与缩放；同机位采集两版的多个动作相位、背面与斜上视图。小视口采用 Chromium / ANGLE SwiftShader 的功能验收，不代表真实手机、Mac Safari 或硬件 GPU 的帧率。
