# 从 Three.js 源码到可播放的 GLB

## 先跑通一个模型

使用 Node.js 24 和 Python 3。仓库已包含 Three.js 0.186.1 和本例所用的附加模块。以下命令在仓库根目录运行。

```sh
python3 tools/new_asset.py blue-block 蓝色方块
node tools/export.mjs blue-block
node tools/render_previews.mjs
python3 tools/serve.py
```

打开 http://127.0.0.1:18774/ 。新模型有一段名为 Float 的浮动动画。先在源码模式拖动进度条，再切到 GLB 对比同一时刻。用完示例后删除整个 blue-block 目录，运行 `node tools/index.mjs` 更新索引。

生成预览图会调用本机 Chrome 或 Chromium。macOS 会自动查找应用，其他环境可设置 CHROME_PATH 指向浏览器可执行文件。已有 `assets/<slug>/preview.png` 时，运行 `node tools/index.mjs` 即可更新索引和 GLB 元数据。

## 邮车的建模方法

从 [src/model.js](../assets/mail-van-chestnut/src/model.js) 的 createVan() 读起。它与 AcornPost 的 van.js 内容一致，返回 root 与 update。外层负责场景、相机、灯光和路线，模型可以单独创建并反复使用。

1. **定坐标和转轴。** 车头朝 +Z，+Y 向上，轮轴平行 X。原项目以道路单位计量。车身、转向架都挂在 root 下，轮胎挂在各自的转向架下，发条和三颗橡果跟随车身。转向架绕 Y 轴偏转，轮胎在自己的局部坐标内绕 X 轴滚动。
2. **用少量几何函数搭形。** box 做圆角车壳，plate 沿圆角轮廓挤出窗框，rod 在两点之间放圆柱，oval 做灯罩，hoop 做装饰圈，lathe 把剖面旋成轮胎和橡果。车顶围栏沿直线与贝塞尔弯角组成的路径扫出。左右成对零件用正负号镜像，重复的车轮和橡果克隆模板。
3. **先做材质，再给零件上色。** 车漆、玻璃、金属、哑光件、尾灯和前灯各用一个 MeshStandardMaterial。add() 把几何变成非索引形式，将颜色写进顶点，旋转、平移直接写入几何体。本例不使用贴图，所以去掉 UV。带贴图的模型应保留 UV。
4. **按运动部件合并。** flush(group) 将该部件内材质相同的几何合并为网格。转动的轮胎和固定车体分开合并，保留独立枢轴。邮车最终有 19 个网格实例，共 42,972 个三角面。GLB 中复用轮胎和橡果，因此只有 11 份网格定义。
5. **把实时输入与可循环动作分开。** 原版 update(dt, speed, steer, brake, time, cargo, wind) 根据速度积分车轮角度，让车身起伏、侧倾，改变发条角度、尾灯亮度和货物可见性。外层控制邮车沿路线行进。图库将这些行为整理为六段原地预览，可以独立播放和拖动进度。

## 新模型的源码约定

每个素材放在 assets/ 下的独立目录，目录名使用小写英文字母、数字和连字符。每个模型自己维护 `meta.json` 和 `preview.png`，源码入口固定为 `src/model.js`，GLB 固定为 `model.glb`，动作源码可选 `src/motions.js`。根目录的 assets-index.json 由 `node tools/index.mjs` 生成，不要手改。

```json
{
  "name": "蓝色方块",
  "slug": "blue-block",
  "category": "玩具风",
  "tags": ["玩具风"],
  "subtitle": "",
  "origin": "",
  "threeVersionLocked": "0.186.1",
  "sourceEntry": "src/model.js",
  "motionsFile": "",
  "glbFile": "model.glb",
  "factory": "createModel",
  "defaultAction": "Float",
  "animations": [
    { "name": "Float", "label": "上下浮动", "duration": 2 }
  ],
  "camera": [0.82, 0.31],
  "actionViews": {}
}
```

- sourceEntry 指向建模入口，默认导出 createModel()。已有函数可用 factory 指定名称，如邮车的 createVan。工厂每次创建独立实例，返回 Object3D、{ root } 或 { root, animations }。只提供 GLB 的素材可以省略 sourceEntry。
- meta.json 的 animations 用来声明动作名、中文标签和预览时长；实际时长由工具从源码或 GLB 读取。源码工厂返回的 animations 是 AnimationClip 数组，也可以放在 root.animations。静态模型可留空。单独编写动作时，设置 motionsFile 为 src/motions.js，导出 createAnimations(model)，返回完整的片段数组。该函数优先于模型自带的片段。
- 片段使用稳定且唯一的名称。可在动作模块导出 labels，将英文片段名映射到中文。动画目标节点也要有唯一、稳定的名字，如 WheelFL。不要在导出时依靠随机 UUID。
- 可选的 camera 是以弧度表示的初始方位角和仰角，如 [0.82, 0.31]。actionViews 中某个动作名对应的数组首项是推荐方位角。邮车在上发条时转向车尾。
- gallery/albums.js 保存主题相册的匹配规则。以标签、分类或 slug 选片，同一模型可以进入多个相册。带有动画、静态模型、带骨骼角色、有源码、仅 GLB 由资料库根据索引的 `animations`、`stats.skins` 和 `srcUrl` 自动识别，不放在手工相册中。收藏和预览偏好保存在当前浏览器。
- 可选的 origin、credit、license、licenseUrl、sourceUrl 记录素材来源与授权，图库会在详情中显示。

### 添加可识别的动作

下面的源码可以直接替换脚手架生成的 src/model.js。时间单位为秒，位置每一帧按 X、Y、Z 排列。

```js
import * as T from 'three';

export const labels = { Float: '上下浮动' };

export function createModel() {
  const root = new T.Group();
  const block = new T.Mesh(
    new T.BoxGeometry(1, 1, 1),
    new T.MeshStandardMaterial({ color: 0x428aff })
  );
  block.name = 'Block';
  block.position.y = 0.5;
  root.add(block);
  const track = new T.VectorKeyframeTrack(
    'Block.position', [0, 1, 2], [0, 0.5, 0, 0, 0.65, 0, 0, 0.5, 0]
  );
  return { root, animations: [new T.AnimationClip('Float', 2, [track])] };
}
```

已有 update() 只描述连续行为，无法自动推断动作名称和起止点。参考 [motions.js](../assets/mail-van-chestnut/src/motions.js)，先写一个按名称和绝对时间设置姿态的 sample(model, name, t)。每次采样先恢复初始姿态，避免播放顺序和帧率影响结果。

邮车按每秒 30 帧采样到最后一帧，把位移写成 VectorKeyframeTrack，把旋转写成 QuaternionKeyframeTrack。相邻四元数保持同一半球，循环起止姿态一致。判断是否省略轨道时与静止姿态比较。左转时前轮从头到尾保持偏角，若只比较第一帧和后续帧，这个偏角就会丢失。

## 只有 GLB 的收藏模型

没有源码的素材同样放在 `assets/<slug>/`，目录里放 `meta.json`、`model.glb`、`preview.png`、`glb-info.json`。`meta.json` 省略 `sourceEntry`（或留空），`motionsFile` 留空，`glbFile` 指向 GLB。图库打开这类模型时默认使用 GLB 模式，源码按钮禁用，动作列表直接读取 GLB 的 `animations`。

没有动作的模型仍会显示详情和文件下载，播放条隐藏，动作区显示“此模型仅包含静态网格，没有内置动作。”。索引里的 `animations` 为空数组，搜索、相册和详情不会因此报错。带骨骼但没有动作片段的模型（如 readyplayer.me）按同样方式处理。

### 外部引用的 glTF

Poly Haven 等站点提供的 `.gltf` 往往把 `.bin` 和贴图放在外部。按原相对路径补齐依赖文件后运行：

```sh
node tools/pack_gltf.mjs path/to/model.gltf assets/<slug>/model.glb
```

工具会把所有缓冲区和图片写入 GLB 的 BIN 块，并更新 bufferView 与 buffer.byteLength。打包后的 GLB 不再依赖外部文件，可以直接放进图库。

### Draco 压缩

图库的 GLB 加载器已配置 DRACOLoader，解码器位于 `shared/three/examples/jsm/libs/draco/gltf/`。只有使用 `KHR_draco_mesh_compression` 的模型才会请求这些文件，普通 GLB 不受影响。

### 给静态模型加展示旋转

`tools/add_turntable.mjs` 直接向 GLB 追加一段 8 秒的 `Turntable` 动作（绕 Y 轴旋转 360°），不重新导出网格、贴图和蒙皮，原有内容保持不变。已有动作的模型会被跳过。

```sh
node tools/add_turntable.mjs <slug>...
node tools/index.mjs
```

工具会同步在 `meta.json` 里补上 `Turntable` 动作、默认动作和“展示动画”标签，并移除“静态模型”标签。只给适合展示旋转的模型加动作即可；建筑、地形等静态素材可以保留原样，图库同样兼容。

## 导出、检查和发布

```sh
node tools/export.mjs mail-van-chestnut
node tools/render_previews.mjs
```

只渲染还没有缩略图或指定的模型：`node tools/render_previews.mjs --missing`、`node tools/render_previews.mjs <slug>...`。

导出器读取工厂和动作，调用 GLTFExporter.parseAsync(root, { binary: true, animations: clips })，再用 GLTFLoader 回读并校验片段、轨道和网格。确认后写入 GLB，并刷新模型目录的 glb-info.json 与根目录 assets-index.json。提交源码、meta.json、GLB、preview.png、glb-info.json 与 assets-index.json。

详情默认运行源码。仅有 GLB 或主动切换时才下载 GLB，并直接列出 gltf.animations。右下角信息抽屉从初始姿态计算宽、高、深，使用模型坐标单位。动画曲线显示所选轨道的分量，四元数的 W 是第四分量。骨骼开关只对实际包含 Bone 的模型生效。透明模式用棋盘格表示画布的透明区域。

邮车的磨损和积灰由 onBeforeCompile 注入，标准 GLB 不会保存这个回调。当前导出脚本面向无贴图的程序化几何，带图片的材质需要额外的图像或画布支持。自定义着色器、游戏输入、显隐和灯光变化需要单独处理。验收时检查两种模式的默认姿态、转轴、循环接缝及模型背面。

网站使用相对路径，可直接部署仓库根目录。推送后在 GitHub 仓库的 Settings → Pages 选择 Deploy from a branch，再选 main 和 /(root)，保存即可。详见 [GitHub Pages 发布源说明](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)。
