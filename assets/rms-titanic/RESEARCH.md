# RMS Titanic（泰坦尼克号）｜首航外观的建模依据

**对象：1912 年 4 月竣工状态下的远洋客货邮轮；不是同级的 Olympic、电影布景或今天的残骸。** 本素材为根据史料独立编写的程序化外观研究，没有复制第三方网格、贴图、照片、模型套件零件或档案图像。不是船厂放样图，不能当作博物馆测绘模型。

| 特征 | 模型的取舍与依据 |
| --- | --- |
| 尺寸与船形 | 以全长 **269.06 m**（882 ft 9 in）、最大宽 **28.19 m**（92 ft 6 in）确定船身；不要把档案里的登记长度 852.5 ft 当作全长。以约 **10.54 m** 的参考吃水显示水线。水线以下与以上分别张成曲面：前部细瘦、船中平直、船尾圆弧悬伸并在螺旋桨上方内收。[调查报告的尺寸](https://titanicinquiry.org/BOTInq/BOTReport/botRepTitanic.php) · [Titanic International Society 全长数据](https://titanicinternationalsociety.org/wp-content/uploads/2020/02/titanic-fact-sheet.pdf) |
| 上层建筑 | 首楼约 38.1 m、尾楼约 32.0 m，两处凹井将它们与中央客舱分开。B、A 与艇甲板逐步退进；艇甲板前缘距艏约 58 m。A 甲板外廊前约 **58.52 m** 使用连续封窗，后段用真正敞开的柱廊、栏杆和后退的舱壁。尾楼另有轻型靠泊指挥桥。[1912 年英国调查报告：甲板逐层描述](https://www.titanicinquiry.org/BOTInq/BOTReport/botRepAccomo.php) · [Titanic Belfast：区别于 Olympic 的前段封窗](https://www.titanicbelfast.com/history-of-titanic/ship-fact-files/titanic-fact-file/) |
| 外观与配色 | 史密森馆藏照片 **SI 34,460** 是离开南安普敦时的右舷像，可辨白色艏部上舷、其下深色船壳、艏錨、桥翼、封窗和后三部烟囱的递远关系。馆藏黑白照片不能给出精确色号；依据博物馆资料，模型选用接近黑色的上船壳、铁红防污底漆、暖白上层建筑和浅赭黑顶烟囱，舷线用低饱和黄褐色。[史密森国家邮政博物馆原始照片说明](https://postalmuseum.si.edu/object-group/titanic-group/introduction) · [南安普敦 SeaCity Museum 资料](https://southamptonmuseumsandgallery.co.uk/wp-content/uploads/sites/4/2022/07/Titanic-SeaCity-Activity-Pack.pdf) |
| 桅索与烟囱 | 两桅、前桅瞭望台、两桅间四条独立无线电天线；不是帆船索网。四支船首尾向较长的椭圆烟囱等距略向后倾，模拟不同甲板基座下口缘基本齐平的侧视轮廓。只前三支连接锅炉烟道；第四支服务通风，并不是第四组锅炉排烟。未假造第四支烟囱的煤烟。[1912 调查报告的电报、桅杆与器材](https://www.gutenberg.org/files/39415/39415-h/39415-h.htm) · [调查：前桅瞭望台](https://www.titanicinquiry.org/BOTInq/BOTReport/botRepStructure.php) · [A Quiet Sea 侧面实照与烟囱解读](https://www.aquietsea.org/pdfs/TITANIC%20FUNNEL%20PROFILEv2.pdf) · [Harland & Wolff 原始建造底片 H1712，非首航涂装证据](https://collections.nationalmuseumsni.org/object-hoyfm-hw-h1712) |
| 救生艇 | **14 艘常规木艇（约 9.14 m）＋2 艘应急艇（约 7.62 m）＋4 艘低矮折叠艇**。每舷前四、后四个吊艇位置；两个应急艇靠前且偏舷外。A、B 两艘折叠艇在驾驶员住舱屋顶，C、D 分别在前部应急艇旁的艇甲板。前后两组之间留出开放的步行空间。[英国调查：艇的编号、尺寸与位置](https://titanicinquiry.org/BOTInq/BOTReport/BOTRepBoats.php) |
| 艏艉设备 | 甲板区分前后货舱口、绞盘、系缆桩、电动货吊、通风口和靠泊桥。船艉有两个外轴包、较大的两侧桨及较小的中央桨。中央桨按研究者披露的 Harland & Wolff 完工记录做 **三叶**，不照搬 Olympic 常见的中央四叶照片；不是直接从残骸测量的叶面。[同期《The Shipbuilder》设备与舱口资料](https://www.encyclopedia-titanica.org/working-arrangements-of-the-ships.html) · [研究者公开的船厂完工记录考证](https://markchirnside.co.uk/titanic-the-three-blade-centre-propeller-dossier/) |

## 如何查看

本地运行项目的服务后，打开 `/#/model/rms-titanic`（项目位于子目录时，在其首页后加 `#/model/rms-titanic`）。拖动查看桨与船底；放大观察艇甲板。模型也属于“载具”相册。没有海面、摄影棚、动画、室内空间、外部图片或联网资源依赖；展示板的海面与灯光只是拍摄场景。

源文件按米绘制，Three.js 根节点以 0.02 作为图库显示比例；GLB 保留相同变换。按真实米制导入其他软件时应把整个导入场景另放大 50 倍。包括伸出舷外的艇和桥翼后，全模型包围盒会大于船身宽度，这不是实船型宽变化。

## 精度边界

船长、型宽、层级、围闭廊区、艇的种类/起数/分区及三轴布置有史料约束。船厂每道肋位的型值、每扇窗或舷窗的坐标、通风器与甲板家具的逐件位置、缆绳粗细和张力、旗帜状态、桨叶型面及油漆色号均未逐项实测。艇篷的开闭与海面光照是展示选择。木板分色、铆接搭缝与局部细索做了适合实时查看的简化；不虚构舱内场景和航行事故画面。

本目录遵循模型库约定：`src/model.js` 是原始几何的唯一来源；`model.glb`、`glb-info.json`、`preview.png` 和根索引由仓库自带工具生成。使用本地 Node 24 可以运行 `node tools/export.mjs rms-titanic`；需要更新图库缩略图时，仅对该资产运行 `node tools/render_previews.mjs rms-titanic`。均无需 GitHub Actions。



## V2 外观复查（用户反馈后的精修）

用户认为首版索具过粗、外观像复古玩具而不是熟悉的泰坦尼克号。新版本据实船照片修正，不采用商业影片的模型和贴图。

- 复查 [1912 年海试船艏照片](https://www.titanicarchiveproject.com/photo-gallery/end-of-an-era) 及 [Frank Beken 1912 年右舷像](https://commons.wikimedia.org/wiki/File:Titanic_from_the_side.jpg)，确认实际可见两根桅杆、斜向固定索、四烟囱及桥楼的前窗/侧窗。其中 Beken 图片所示照片是参考来源，仅用于查看历史特征，未纳入项目资产。
- [Titanic Museum 馆藏索具图](https://www.titanicmuseum.org/artefacts/rms-titanic-rigging-plans/) 是 Harland & Wolff 原图的馆藏印件；[1912 年英国调查报告](https://www.titanicinquiry.org/BOTInq/BOTReport/botRepStructure.php) 记载双桅及瞭望设备，[海事调查全文](https://www.gutenberg.org/files/39415/39415-h/39415-h.htm) 有四线无线电天线的记载。因此不能简单删光全部索具。首版桅上和烟囱索半径约 0.05–0.065m，放大到像粗绳；V2 缩细到约 0.009–0.012m，独立天线降至半径 0.0034m，改为两端吊索与横撑连接的短于双桅距离的四根线。以 [基于船厂图的索具尺寸考证](https://www.titanicmodel.net/rigging.html) 作辅助。各根索的准确原尺寸、张力与挂点未逐一校订。
- 船壳从分段直线插值改为单调三次曲线，增加艏艉横剖过渡采样；保留史料约束的全长与宽度，不把船改胖或加高来掩盖视角差异；黑漆改为真正深黑、底漆改较深氧化铁红，上层建筑偏清洁暖白，舷窗圈减亮，补入分散的船壳通行门。烟囱保留浅橙赭黄和黑顶，不采用电影色号作为精确史料。
- 驾驶台原矩形块重做为有弧度的独立前窗、木框、船桥翼、侧窗及顺弧的屋顶；开放外廊与前段封窗用较深的后舱壁、白色窗柱和窄窗格体现。改窄甲板木板、减弱整条木板色差，普通救生艇抬高并装拟真的浅色篷面，仍保有 14＋2＋4 艘完整艇组。
- 实景对比图采用 **两版同一台相机、光源、海面、渲染器与显示比例**。上方另用较低、靠近艏部的电影感常见构图表现庞大船身体量，仅为演示。海面不是模型、没有加入第三方内容或电影场景。材质色号、舱内、每件设备位置及真实光照不作 1:1 保证。

## V2 本地验收记录

- Three.js 0.186.1 / GLTFExporter / GLTFLoader：170,857 面、185,617 顶点、74 网格、31 PBR 材质；GLB 5,548,680 bytes，无网络贴图或外部缓冲。
- 船体总体显示米制包围盒（含舷外吊艇、翼桥及桅杆）：269.060 × 72.712 × 29.760 m。实际船体型宽按 28.19m 建模；额外宽度来自舷外部件。历史数据仅约束实船尺寸，非测绘复制。
- Khronos glTF Validator 2.0.0-dev.3.10：零错误、零警告、零提示；独立扫描：非有限顶点、非单位法线、退化三角均为零。GLB SHA-256: `ac45861584b5ebe11251b9fa4bbcb17476e58175e1d26e853e1ee3c0c73e5746`。
- 在本地 Chromium 中分别检查项目图库源码与 GLB 模式的直接链接，以及独立的同角度前后实渲；两者模型尺寸和网格统计一致。尚非实机 Safari、移动 GPU 或 3D 打印验收。
