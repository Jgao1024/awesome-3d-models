# 复古双层城市巴士（原创）

- 独立原创建模，无外部纹理、商业模型或商标。
- 来源：[公开外观参考](https://library.ltmuseum.co.uk/portal/Default/en-GB/RecordView/Index/42558)。参考1950–60年代伦敦双层巴士的典型红色车身、两层窗列、独立驾驶舱和后上车平台。原创车辆造型，未复制标志/车号或博物馆商用模型。
- 两层窗户、圆角车身和复古红色涂装。静态视觉展品，比例和细节是外观艺术近似，不是实地测绘、动力操控或工程制造设计。

补充实物考据：London Bus Museum, 1959 AEC Routemaster RM140: https://www.londonbusmuseum.com/what-to-see/double-deck-buses/aec-routemaster-rm140/ 。参照其上层前窗、前部格栅及时代轮廓，模型仍为原创近似车型，不是RM140精确测绘。

## 最终实际验证
- 实际 Node Three.js 源码、GLB 2.0 导出；原始 2,765,392B，Draco 20位位置/14位法线压缩 559,172B，149,040三角面，28个网格。源码/解压网格及三角面一致；无非有限点、坏法线或退化面。
- Khronos 2.0.0-dev.3.10 原始/压缩/解压均0错误0警告；逐primitive包围盒最大源单位差 2.15e-06，非逐点误差。
- Chromium 实际项目源码/GLB两种预览都通过，实际三视图检查；截图色差MAE 0.022/255，未承诺逐像素相等。独立ZIP内附真实实渲和测试摘要，整批另作解压逐文件校验。
