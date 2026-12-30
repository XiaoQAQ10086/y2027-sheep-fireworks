# 2027 喜气羊羊 · 3D 星河烟花与手势互动项目

这是一个开源的 WebGL 3D 交互式烟花、祝福星海与宇宙尺度巡游项目，基于 Three.js、GLSL 粒子着色器、Blender GLB 模型和浏览器端 MediaPipe 手势识别构建。

在线体验：https://y2027.pages.dev

仓库内保留了完整的源码与资源结构。你可以直接克隆到本地，配合任意 AI 编程工具（Cursor、Claude Code、Antigravity、GitHub Copilot、Windsurf 等），把里面的角色、3D 建筑、祝福语、巡游彩蛋、背景音乐和结尾文案替换成你自己的创意。

---

## 项目包含哪些互动场景

整个体验按一镜到底的彗星转场串联为四个阶段，同时支持摄像头手势识别与键鼠/触控操作：

1. **开场信封**：丝带滑动或握拳蓄力后张开手掌拆封，拆封前预加载 3D 模型和本地手势模型。
2. **天空浮岛与角色烟花**：3D 浮空岛模型以粒子螺旋形态实体化登场，支持手势 5-4-3-2-1 倒计时、角色点阵烟花以及点击孔明灯绽放烟花。
3. **369 条祝福星海**：倾斜银河与深空粒子背景下悬浮大量不重样短句；张开手掌可旋转漫游，OK 手势可抓取单条祝福放大细赏，握拳可将文字聚合成角色轮廓并轮换图案。
4. **御星巡游与 12 级宇宙尺度**：跟随金色彗星穿梭自定义彩蛋角色，再依次飞越从月球到可观测宇宙的 12 个 3D 宇宙尺度节点，最后进入全景终章并循环回到星海。

---

## 本地运行

需要 Node.js 18+。

```bash
git clone https://github.com/XiaoQAQ10086/y2027-sheep-fireworks.git
cd y2027-sheep-fireworks
npm install
npm run dev
```

打包静态站点（输出到 `dist/`，可直接部署到 Cloudflare Pages、Vercel、Netlify 或任意静态托管）：

```bash
npm run build
```

---

## 给 AI 读的源码地图

如果你想让 AI 帮你改造成完全属于自己的主题（例如生日贺卡、毕业纪念、情侣周年、二次元同人、跨年倒计时等），最省事的办法就是把本仓库打开在 AI 编辑器里，直接引用下面对应的模块：

| 模块 | 关键文件 | 作用说明 |
| :--- | :--- | :--- |
| 角色烟花与聚字点阵 | `public/sheep/`、`src/sheep/sheepArt.ts`、`src/engine/fireworkSystem.ts` | 存放透明背景角色图，启动时自动采样为烟花粒子坐标和 44×44 聚字点阵 |
| 3D 浮岛场景模型 | `public/models/village.glb`、`src/scenes/starlightVillage.ts` | Blender 导出的 GLB 模型（支持 Meshopt 压缩与 `.glb.gz`），负责实体化粒子动画与水面着色器 |
| 星海祝福语库 | `src/scenes/blessingCorpus.ts`、`src/scenes/blessingField.ts` | 全部默认祝福语数组、聚字成图弹簧动画、OK 手势抓取逻辑与自定义星愿 |
| 御星巡游彩蛋 | `public/nailong/`、`src/scenes/meteorOdyssey.ts` | 巡游阶段飞过的透明静态图/帧动画雪碧图配置（`NAILONG_SPECS`）与彗星轨迹 |
| 12 级宇宙尺度 | `src/scenes/cosmicScaleOdyssey.ts` | 月球到可观测宇宙的 12 个程序化星球/星系建模与 3D 空间说明牌 |
| 音乐与双语字幕 | `public/audio/bgm.mp3`、`src/audio/bilingualLyrics.ts`、`src/audio/soundEngine.ts` | 背景音乐、时间戳同步字幕以及 Web Audio 合成音效 |
| 手势识别引擎 | `src/vision/gestureEngine.ts` | MediaPipe HandLandmarker 本地推理、3D 骨骼夹角分类、防误触状态机 |
| 主流程与 UI 交互 | `src/main.ts`、`index.html`、`src/styles.css` | 场景切换编排、开头信封、结尾文案、左侧代码瀑布流、参数面板与响应式布局 |
| 静态资源镜像加速 | `src/utils/cdnMirrors.ts` | 部署到海外静态托管时的国内 CDN 镜像配置（二创后记得改成你自己的 GitHub 仓库地址） |

---

## 如何用 AI 复刻或改造成你的专属版本

把仓库拉到本地后，直接把下面这类提示词发给你的 AI 助手即可（把括号里的内容换成你自己的想法）：

### 1. 更换烟花与聚字主角

> 请阅读 `src/sheep/sheepArt.ts` 和 `public/sheep/`。我已经把新的透明 PNG 图片放进了 `public/sheep/`（分别是 A.png、B.png、C.png），请帮我把项目里的烟花主角、聚字成羊的轮廓图以及页面上的角色名称全部替换成这些新角色，保持原有的霓虹粒子采样效果。

### 2. 更换主题文案、祝福语与结尾独白

> 请查看 `src/scenes/blessingCorpus.ts`、`index.html` 和 `src/main.ts`。我想把这个项目改成【给朋友的毕业纪念 / 2027 生日惊喜 / 某某主题】，请帮我：
> 1. 重写开场信封上的标题、副标题和默认落款；
> 2. 把 `blessingCorpus.ts` 里的祝福语替换成 200 条以上贴合该主题、不重样的短句；
> 3. 修改 `index.html` 中 `#cosmic-epilogue` 的三段结尾文字。

### 3. 替换御星巡游的彩蛋图片或动图

> 请查看 `src/scenes/meteorOdyssey.ts` 中的 `NAILONG_SPECS` 和 `public/nailong/`。我想把巡游飞过的角色换成我准备好的【照片 / 表情包 / 角色透明图】，请帮我更新素材列表、调整缩放比例和出场节奏，并在需要时帮我用脚本把白底图片抠成透明 WebP。

### 4. 更换背景音乐与同步歌词

> 我已经把新的音乐文件放到了 `public/audio/bgm.mp3`，请帮我更新 `src/audio/bilingualLyrics.ts` 里的歌词时间戳，或者如果我不需要字幕，请帮我隐藏字幕栏并只保留音乐循环播放。

### 5. 替换 3D 场景模型或改成其他地标

> 请查看 `src/scenes/starlightVillage.ts`。我用 Blender 导出了一个新的 `.glb` 场景模型放到了 `public/models/village.glb`，请帮我检查它的缩放、居中位置、灯光和粒子实体化高度范围，并生成对应的 Meshopt 压缩版和 `.glb.gz`。

### 6. 修改为你自己的部署配置

> 如果你 Fork 并部署了自己的版本，请把 `src/utils/cdnMirrors.ts` 中的 `GITHUB_PUBLIC_REPO` 改成你自己的 `用户名/仓库名@main`，否则线上大文件仍会拉取原仓库的资源。

---

## 技术栈

- TypeScript 5.7 / Vite 6 / esbuild
- Three.js (WebGL) / 自定义 GLSL 着色器 / UnrealBloomPass / Meshopt
- `@mediapipe/tasks-vision` (`HandLandmarker`) / WebAssembly / WebRTC
- Web Audio API / Qyin Liquid Glass 3.0 (MIT)
