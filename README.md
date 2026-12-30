# 🎆 2027 喜气羊羊 · 星河烟花与手势互动盛典

基于 **Three.js (WebGL2) + Blender 3D 建模 + GLSL GPU 粒子着色器 + MediaPipe 端侧手势 AI + Qyin Liquid Glass 3.0 实时液态玻璃** 打造的 2027 丁未羊年交互式 3D 星河盛典。

- 🌐 **在线体验（网站版 · 含循环 BGM 与双语字幕）**：https://y2027.pages.dev
- ✋ **端侧计算机视觉手势**：基于 MediaPipe `HandLandmarker` + WebAssembly 本地推理（21 个 3D 骨骼关键点 + 双关节夹角判定 + One-Euro 自适应滤波），全程浏览器本地处理不上传画面，并完整支持鼠标/键盘/手机触控兜底。

---

## ✨ 核心体验一镜到底

1. **ACT 0 · 鎏金丝带星夜信封**：手势 `✊ 握拳蓄力 → 🖐 张开拆封` 或滑动丝带/轻触火漆印启幕；拆封前同步预热 3D 浮岛与本地手势 AI。
2. **ACT 1 · 天空浮岛（羊村大门 × 狼堡 × 连续活水双瀑布）**：18,000 粒子螺旋光雕实体化登场，支持 `5→4→3→2→1` 手势倒计时、七角色霓虹粒子烟花秀与点击孔明灯爆裂成羊。
3. **ACT 2 · 369 条不重样宇宙祝福星海**：32,000 粒子倾斜银河 + 27,000 粒子黑洞与系外行星 + 动态流星雨；`🖐 张手` 360° 漫游、`👌 OK` 弧线飞来高斯模糊霸屏、`✊ 握拳` 1,680 块文字坍缩成 44×44 小羊并轮换角色。
4. **ACT 3 · 御星巡游与 12 级宇宙尺度终章**：金色彗星领航穿梭 27 只透明抠图动态/静态角色，随后无缝穿越「月球 → 930 亿光年可观测宇宙」12 座 3D 实体宇宙奇观与全景诗意终章，再随彗星一镜到底归返星海。

---

## 🚀 快速本地运行与构建

```bash
# 1. 安装依赖
npm install

# 2. 启动本地开发服务器
npm run dev

# 3. 构建网站版（dist/，含 BGM 与双语字幕）
npm run build

# 4. 构建课堂演示版（dist-classroom/，无 BGM / 无字幕，适合现场讲解）
npm run build:classroom

# 5. 构建单文件双击离线 HTML（零依赖）
npm run build:standalone      # 课堂演示版
npm run build:standalone:web  # 网站版
```

---

## 🎨 自定义接入指南（欢迎二创替换你喜欢的元素！）

你可以轻松把项目中的角色、模型、祝福语、巡游彩蛋和音乐替换成自己喜欢的内容：

| 想自定义的内容 | 修改路径 | 说明 |
| :--- | :--- | :--- |
| **烟花主角 / 聚字成羊图案** | `public/sheep/` + `src/sheep/sheepArt.ts` | 替换或新增透明背景角色图，自动采样生成霓虹烟花与 44×44 祝福语点阵 |
| **3D 天空浮岛 / 建筑模型** | `public/models/village.glb`（及 `.glb.gz`） | 替换为你用 Blender 导出的 `.glb`（支持 Meshopt 压缩） |
| **369 条星海祝福语** | `src/scenes/blessingCorpus.ts` | 直接增删短句数组，运行时还可在页面底栏「💌 自定义」实时放飞鎏金星愿 |
| **御星巡游彩蛋角色 / 动图** | `public/nailong/` + `src/scenes/meteorOdyssey.ts` | 替换透明 WebP 静态图或雪碧图帧动画，修改 `NAILONG_SPECS` 即可 |
| **背景音乐与中英双语字幕** | `public/audio/bgm.mp3` + `src/audio/bilingualLyrics.ts` | 替换音频文件并按时间戳填入中英文歌词 |
| **左侧代码瀑布流与水印** | `src/main.ts`（`codeSnippets`）+ `index.html` | 替换展示代码片段或左下角立绘，页面内「💌 自定义」支持一键实时开关 |

---

## 🛠️ 技术栈

- **框架与构建**：TypeScript 5.7 · Vite 6 · esbuild
- **3D 与着色器**：Three.js (WebGL2) · GLSL Shaders · UnrealBloomPass · Meshopt · Blender GLB
- **端侧手势 AI**：`@mediapipe/tasks-vision` (`HandLandmarker`) · WebAssembly · WebRTC
- **UI 与音频**：Qyin Liquid Glass 3.0 · Web Audio API
