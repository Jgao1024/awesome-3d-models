# 上海迪士尼奇幻童话城堡 · 外观建模研究

## 对象与证据

对象是上海浦东的 **Enchanted Storybook Castle（奇幻童话城堡）**，不是其他迪士尼主题乐园的睡美人城堡或灰姑娘城堡。模型为独立编写的参数几何外观，测绘级 BIM 未公开且未使用。没有下载或复制任何建筑网格、商业模型、电影资产、照片贴图、角色雕像、品牌徽记、商标或音乐。保留建筑可辨识的历史/现实外观事实，不声称为官方授权模型。

| 实际观察 | 本模型落实方式 |
| -- | -- |
| [Walt Disney Imagineering 官方项目页](https://sites.disney.com/waltdisneyimagineering/enchanted-storybook-castle/) 明确有 **八座主塔**，最高塔为中国文化寓意金牡丹塔尖。 | 源码中八个独立主塔组；中央最高塔经米制校准达 60m，主尖塔偏正面右侧，另有其后左侧的青绿色洋葱形塔和靠右的高蓝色菱纹尖塔。另建较矮、较小的建筑角楼、凸窗、屋顶饰塔及烟囱形体，不把它们误计入官方所述八座主塔。金牡丹是独立简化花瓣形几何，不采用其官方专有星饰。 |
| [Guinness World Records, 2016](https://www.guinnessworldrecords.com/world-records/113407-tallest-castle-in-a-theme-park) 确认实际城堡 60m 高。 | 建模坐标以米为单位、最高点 y=60；项目以根节点 0.1 倍缩放显示。基台与外部阶梯最低点略低于地面。城堡横向、深度、屋顶曲率及观测不到的背面局部均据照片比例推测，不是精确实测图。 |
| [上海迪士尼度假区官方景点介绍](https://www.shanghaidisneyresort.com/zh-cn/experience/attraction/enchanted-storybook-castle) 描述文艺复兴式入口和寓吉祥的金色塔顶。 | 左前、右前轮廓不是简单的重复圆柱和圆锥。包含石质拱门、敞通通道、窗套、柱身、檐口、凸窗、挑台、腰线、花形与卷饰；做了正面台阶、侧边桥/平台、低池、岩基石与栏杆。未造游乐设施内部。 |
| [Jeremy Thompson 2016 年实拍正面](https://commons.wikimedia.org/wiki/File:Enchanted_Storybook_Castle.jpg) · [同摄影师侧前](https://commons.wikimedia.org/wiki/File:Shanghai_Disneyland_Castle.jpg) · [后翼](https://commons.wikimedia.org/wiki/File:Enchanted_Storybook_Castle_(28995698074).jpg) · [夜间上部近景供几何辨认](https://commons.wikimedia.org/wiki/File:Enchanted_Storybook_Castle_(29330940330).jpg)。 | 以正面的赭粉砖红主体、奶油色石塑饰、深靛蓝和蓝灰瓦、青铜绿顶、金色尖饰为主。真实建筑的后部并非正面镜像，模型后侧分别建高坡屋顶、砖墙和局部后露台、入口及塔身。实拍仅为观测参考，未纳入任何资产或展示图。 |

正面参照的关键识别点：接近中轴线但稍偏右的细长浅色主塔；主塔左后的叠层铜绿副塔；旧欧洲风格高坡屋顶正面的圆窗/钟饰；左右前方不等高的八角窗体、精细檐口、青蓝尖顶和拱形门洞；完整建筑坐落于有桥/露台、灰褐岩石和台阶的平台，而不是平面上重复的彩色积木。

## 质量迭代

初次真实渲染与公开照片比较，发现前排凸窗被大墙体遮挡、上部屋顶太高太宽、墙色过浅、窗饰细节不足。第二轮将圆塔及凸窗移至墙前，调整钟饰屋顶的高度/宽度与八主塔的错落深度，增加各层砖石框窗、柱头、圆窗、仿石雕卷饰、阳台及窗框，深化靛蓝瓦和粉赭砖。后侧另建不同的拱廊、铜绿小亭和高坡屋顶。模型材质、岩石与瓦片皆为原创真实网格，不依赖某个单一角度贴图。

为保持交互性能，按建筑部位和材质批次合并网格，使用索引、同法线顶点合并、光滑圆柱环及不可见墙面简化。砖与瓦纹以近看可辨而远看不至于冒出过重噪声为准。终轮还补齐了从侧后方可见的窗饰，调大窗玻璃与瓦片与基面间的深度间隔，避免闪点。
 
## 操作与精度边界

把 `assets/shanghai-enchanted-storybook-castle` 复制到同项目，运行 `node tools/index.mjs` 更新索引；本地 `python3 tools/serve.py` 后访问首页 `#/model/shanghai-enchanted-storybook-castle`，拖动旋转查看后方。GLB 使用标准 glTF 2.0 的 KHR_draco_mesh_compression；项目已有本地 Draco 解码器，无外部贴图、模型、字体和网络请求。其他软件须支持 Draco glTF。

此为观测型写实外观重建：塔楼具体位置、进深、窗户准确数量、彩饰纹样及现状修整会有差异。无室内场景、游客、演艺、烟花、角色、商标或官方标志，亦非施工、打印或结构图纸。



## 压缩与实际验收

- 三维最高点 = 60.000m；八个主塔组；平台及阶梯含模型包围盒约 60.92 × 60.35 × 56.82m（其中宽深是模型推定值，非实际测绘）。
- 317,442 三角面、477,894 顶点、232 网格、29 PBR 材质，全部自建。源几何无退化三角、非单位法线或非有限点。
- 13,576,304 字节的未经压缩 GLB 经高精度 Draco 压为 2,739,592 字节（-79.8%）；保留全部网格、面数、材质与塔楼分组。量化 20 bit 位置、14 bit 法线；对 232 网格源/解码后顶点执行双向最近邻检验，最大位置误差 0.053mm，均值约 0.016mm。并非宣称比特级无损。
- Khronos glTF Validator 2.0.0-dev.3.10 对压缩 GLB 为零错误、零警告，但提示此版本不能直接检查 Draco 扩展的几何。另对独立解码生成的普通 GLB 执行完整规范验证（同样零错误零警告），并比较几何实际位置和面数。
- 压缩 GLB SHA-256：`369957e324ac07da6c078a5f875283c70e79a41b164be58aa2f861c8d0f19293`。在真实 Chromium 中使用图库自带 Draco 解码器打开模型、源码模式与 GLB 模式分别检验；五张视图为同一个压缩 GLB 的实际渲染，而非生成的外观示意照。尚未覆盖 Mac Safari、特定手机 GPU 或 CAD/实体打印。
- 历史图像从 2016 年公开实拍取得。参考图片未打包或复制，不代表对当前局部活动装饰进行实时调查。

### 重新导出的方法

常规仓库命令 `node tools/export.mjs shanghai-enchanted-storybook-castle` 会导出大而普通的未经压缩文件；模型源码模式不依赖额外 npm 包。随资产的 `compress-glb.mjs` 是可选离线压缩脚本。将它复制到独立临时目录（避免改变图库依赖），在该目录运行：

```sh
npm install --no-audit --no-fund @gltf-transform/core@4.5.1 @gltf-transform/extensions@4.5.1 @gltf-transform/functions@4.5.1 draco3dgltf@1.5.9
node compress-glb.mjs /path/raw.glb /path/to/asset/model.glb /path/temporary-decoded.glb
```

最后在仓库运行 `node tools/index.mjs`，可选针对单一资产运行 `node tools/render_previews.mjs shanghai-enchanted-storybook-castle`。这些操作仅为本地开发，不需要 GitHub Actions、网站部署或付费服务。
