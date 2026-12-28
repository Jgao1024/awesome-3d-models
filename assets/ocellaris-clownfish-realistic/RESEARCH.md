# 眼斑双锯鱼（小丑鱼） · 建模及验收报告
## 外观研究与模型决策
外部资料（仅参考物种外观，不复制图片、网格或纹理）：https://www.aquariumofpacific.org/onlinelearningcenter/species/clown_anemonefish
橙底三条带黑边白斑、中线白带前突、侧扁躯体和扇状鳍；独立海葵环境，非任何动画IP。
## 建模方法
以 Three.js 0.186.1 原创参数化曲面、平滑SDF等值面或连续放样、按区域的顶点色与PBR材质建模。普通静态资产，无第三方扫描、贴图、模型或收费生成API。模型比例和姿态是艺术外观近似，并非专业动物解剖或物理仿真。源文件和独立 GLB 均可使用。
## 实际验收
- GLB 大小 1,134,664 字节；46,960 三角面，14 meshes；Khronos 错误 0、警告 0；无越界索引/非有限值/外部URI，极小面积三角形 0。
- Linux Chrome-for-Testing + SwiftShader WebGL2：实际项目图库深链、源码/GLB切换、拖动旋转、滚轮缩放和重置通过；源码与GLB各3个真实渲染视角，同视角RGB像素对比 [{"view": "hero", "MAE": 0.0, "pixelsGT8Percent": 0.0}, {"view": "reverse", "MAE": 0.0, "pixelsGT8Percent": 0.0}, {"view": "detail", "MAE": 1e-05, "pixelsGT8Percent": 0.0002}]。
- 自包含离线HTML：Chrome 直接 file:// 导入、三个相机视角、自动旋转通过；HTTP网络请求 0，运行异常 0。没有进行真实手机GPU或macOS测试。
- SHA-256 GLB: `cd10995ca27c4bd30fd73ad3ce392b862e19bcf1b5d7798a7e79476aec386981`

## 杆件端点系统修复（替换旧版）
曾发现辅助函数将方向提前归一化后再计算中心，导致非单位长度圆柱中心偏移。已改为端点平均值作为中心，独立归一化仅用于旋转。此模型实际 24 根杆件、0 个共享端点连接全部逐顶点核验；最大旧版错位 0.383764479，修正后中心误差 0.000e+00，轴线误差 2.306e-16，长度误差 1.446e-08，端点误差 7.228e-09。
- 旧版 GLB SHA-256（已替换）：`e52b550a566dc2b4b32e522910185bef5126d2bf15dfa8a39df2edf6c838bbb6`
- 修复版 GLB SHA-256：`cd10995ca27c4bd30fd73ad3ce392b862e19bcf1b5d7798a7e79476aec386981`
- 同机位修前/修后实渲与逐杆件 JSON 记录随包；重新走真实源码、GLB多角度与离线验收，不使用过期结果。
