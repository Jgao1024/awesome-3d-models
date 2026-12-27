# 大熊猫（坐姿） · 建模及验收报告
## 外观研究与模型决策
外部资料（仅参考物种外观，不复制图片、网格或纹理）：https://nationalzoo.si.edu/animals/giant-panda
竹子、黑耳、眼斑、肩带与四肢黑毛；SDF连续躯干和坐姿，不用立方体拼装。第一轮粗毛感颗粒太重，第二轮减轻轮廓扰动、加宽竹叶。
## 建模方法
以 Three.js 0.186.1 原创参数化曲面、平滑SDF等值面或连续放样、按区域的顶点色与PBR材质建模。普通静态资产，无第三方扫描、贴图、模型或收费生成API。模型比例和姿态是艺术外观近似，并非专业动物解剖或物理仿真。源文件和独立 GLB 均可使用。
## 实际验收
- GLB 大小 2,967,808 字节；124,630 三角面，13 meshes；Khronos 错误 0、警告 0；无越界索引/非有限值/外部URI，极小面积三角形 0。
- Linux Chrome-for-Testing + SwiftShader WebGL2：实际项目图库深链、源码/GLB切换、拖动旋转、滚轮缩放和重置通过；源码与GLB各3个真实渲染视角，同视角RGB像素对比 [{"view": "hero", "MAE": 0.0, "pixelsGT8Percent": 0.0}, {"view": "reverse", "MAE": 0.0, "pixelsGT8Percent": 0.0}, {"view": "detail", "MAE": 0.0, "pixelsGT8Percent": 0.0}]。
- 自包含离线HTML：Chrome 直接 file:// 导入、三个相机视角、自动旋转通过；HTTP网络请求 0，运行异常 0。没有进行真实手机GPU或macOS测试。
- SHA-256 GLB: `3572e64aaf82f81e241baf5bffc2045791ba110c73bcfcbc6ee8d89217b9621c`
