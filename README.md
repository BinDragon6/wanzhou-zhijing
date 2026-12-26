<p align="center">
  <img src="docs/images/cover.jpg" alt="万咒之境 — 抬手结印，挥杖念咒" width="900">
</p>

<h1 align="center">万咒之境（Wanzhou Zhijing）</h1>

<p align="center">
  基于 Three.js + WebGL 2 与 <strong>100% 本地离线 AI 视觉/语音识别</strong> 的 3D 魔法动作网页游戏<br>
  抬手结印 · 挥杖念咒 · 全身体感奥义 · 48,808 碎块可破坏熔城 · 超赛飞行
</p>

<p align="center">
  <a href="https://BinDragon6.github.io/wanzhou-zhijing/"><strong>🎮 在线试玩（GitHub Pages）</strong></a>
  &nbsp;·&nbsp;
  <a href="https://github.com/BinDragon6/wanzhou-zhijing/releases/latest"><strong>📦 下载离线包 / APK / 手册</strong></a>
  &nbsp;·&nbsp;
  <a href="arcana/art/rift/README.md"><strong>🧊 Blender 建模文件</strong></a>
  &nbsp;·&nbsp;
  <a href="android/README.md"><strong>📱 安卓版说明</strong></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/License-MIT-blue.svg" alt="License: MIT">
  <img src="https://img.shields.io/badge/Three.js-r180-000000.svg" alt="Three.js r180">
  <img src="https://img.shields.io/badge/Offline%20AI-MediaPipe%20%2B%20Sherpa--ONNX-2ea44f.svg" alt="Offline AI">
  <img src="https://img.shields.io/badge/Platform-Web%20%7C%20Standalone%20HTML%20%7C%20Android-orange.svg" alt="Platform">
</p>

---

## 游戏特色

- **三种施法模式 · 66 种法术 · 7 套连携**：
  - **手势魔法（Z）**：摄像头识别单/双手结印与隔空划掌换招，支持同栏连续结印与双手秘印术。
  - **法杖魔法（X）**：现实中拿一根细直木棍入镜，视觉追踪杖尖轨迹，配合中/英/日三语离线语音吟唱出招。
  - **体感奥义（N）**：全身姿态追踪释放龟派气功波、一刀修罗、世界·时停、誓约胜利之剑、元气弹、超一至超四 / 超蓝 / 自在极意功变身与高空自由飞行；支持“同动作喊招优先”。
- **100% 本地离线与隐私优先**：手部关键点、人体姿态与中/英/日三语语音关键词识别全部在浏览器内存（WebAssembly / Web Worker）中本地完成，**不上传任何摄像头画面或录音**。无摄像头/麦克风也可使用键鼠、触控或按 `L` 直接预览全部 66 种法术效果。
- **双世界探索与极致破坏物理**：
  - **晴风原野**：7 处互通地标（晴风城堡、樱山神社、星环遗迹等），含守卫试炼、宝箱收集与星环首领 **曜蚀天枭** 决战。
  - **裂谷熔城**：7 处立体城市地标、**332 组可破坏物件、48,808 个物理碎块**，51 段可承重/可炸断的云轨高架与空中连廊；支持时停冻结碎块与一键复原。
- **配套 3D 体感演武场 & 安卓 APK**：内置 3D 角色动作慢放跟练器，同时提供原生 WebView 封装的 Android 版。
- **完整开源 Blender 建模资产**：开放裂谷熔城、天枭 Boss 与全部 3D 道具的 `.blend` 源文件及程序化 Python 建模脚本。

<p align="center">
  <img src="docs/images/spells.jpg" alt="66 道法术 · 7 组连携" width="440">
  <img src="docs/images/gameplay-mobile.jpg" alt="晴风城堡实机画面" width="440">
</p>

---

## 快速开始

### 1. 在线直接玩（推荐）

直接打开 **[https://BinDragon6.github.io/wanzhou-zhijing/](https://BinDragon6.github.io/wanzhou-zhijing/)**（桌面端 Chrome / Edge 或支持 WebGL 2 的手机浏览器均可，HTTPS 环境可直接开启摄像头与麦克风）。

- 直达裂谷熔城钟楼：在网址后加 `#rift/clock`
- 返回晴风城堡：在网址后加 `#plains/court`

### 2. 下载离线单文件 / 安卓 APK

前往 **[Releases 页面](https://github.com/BinDragon6/wanzhou-zhijing/releases/latest)** 下载：

- **`万咒之境.html`**：单文件完整离线版（内嵌全部 3D 模型、场景、音效与离线 AI 引擎），复制到任何电脑断网双击 Chrome/Edge 即可游玩。
- **`万咒之境-离线包.zip`**：含主游戏、熔城直达入口、3D 体感演武场与十六页图解 PDF 法术手册。
- **`万咒之境.apk`**：Android 8.0+ 离线安装包（详见 [android/README.md](android/README.md)）。
- **`万咒之境-体感演武场.html`**：独立 3D 体感动作分解跟练器（无需摄像头/麦克风权限）。

### 3. 从源码本地运行与打包

需要 **Node.js 18+** 和支持 WebGL 2 的 Chrome / Edge：

```bash
git clone https://github.com/BinDragon6/wanzhou-zhijing.git
cd wanzhou-zhijing
npm ci
npm start
```

Windows 下安装完依赖后也可以直接双击 [`启动万咒之境.cmd`](启动万咒之境.cmd)。

| 命令 | 说明 |
| --- | --- |
| `npm start`（或 `npm run arcana`） | 启动本地开发服务（默认 `http://127.0.0.1:8821`）并打开浏览器 |
| `npm run build`（或 `npm run build:arcana`） | 打包为单文件离线版 `万咒之境.html` |
| `npm run build:trainer` | 打包独立 3D 体感演武场 `万咒之境-体感演武场.html` |
| `npm run build:web` | 生成适合静态托管（如 GitHub Pages）的轻量化网页目录 `dist-web/` |
| `./android/build.ps1` | 在 Windows 上编译并签名 Android APK（需 JDK 17 与 Android SDK 34） |

---

## 玩法指南

### 三种施法模式

| 入口 | 开启的输入 | 怎么试 |
| --- | --- | --- |
| **Z　手势魔法** | `C` 看手指，`V` 听咒语，可只开其中一项 | 念「爆裂魔法」、エクスプロージョン 或 Explosion；也可念「无量空处」或「領域展開・無量空処」 |
| **X　法杖魔法** | `C` 和 `V` 都开，追踪握点与直杆 | 握细直木棍向侧前方露出约两掌长，轻晃锁定杖尖后念「阿瓦达索命」/ Avada Kedavra 或「除你武器」/ Expelliarmus |
| **N　体感奥义** | `C` 看头肩、手肘和双腕，`V` 可选 | 站远留出头顶空间，先选招或直接喊招名，再完成动作 |

> `C`（摄像头）和 `V`（麦克风）都是全局开关，切换模式无需重复开启。语音支持中文及法术书列出的原语口令；若口音识别不稳，自由探索中选中招式并开麦后按 **`Y`** 跟读两遍可做临时适配。外放建议戴耳机避免回声干扰。

### 新手先试三招

| 法术 | 怎么玩 |
| --- | --- |
| **螺旋丸** | 按 `C` 开摄像头，握拳再张掌，每个手势保持约半秒（单双手皆可）。 |
| **爆裂魔法** | 按 `V` 开麦克风，看到「正在聆听」后念「爆裂魔法」，也可三段咏唱「沉睡的星火」→「听从我的召唤」→「爆裂魔法」。 |
| **除你武器** | 按 `X` 切法杖魔法，开 `C` 和 `V`，握直木棍在镜头前轻晃至「杖尖已锁定」，对准持剑假人念「除你武器」。 |

- **同栏连放与隔空换招**：按 `Z` + `C` 后，同一页中同起手的手势法术可直接结印释放（例如双手握拳后，张掌出螺旋丸、比双手剪刀手出虚式·茈）。单手张掌快划可隔空切换上一/下一招及上下页；按 **`K`** 锁定当前招式。
- **双手秘印术**：按 `Z` 同时开 `C` 和 `V`，保持双手入镜亮起连线后念「万剑归宗」「九霄雷狱」「日月同辉」。
- **咒术栏（按 `Z → U → 2`）**：包含苍、赫、虚式·茈、黑闪、斩击·解、领域展开、无量空处、伏魔御厨子、盖棺铁围山。苍与赫在 6 秒内先后命中可强化下一发茈；先开「领域展开」再接其他领域可延长 3 秒持续时间。

### 体感奥义与超赛飞行

按 `N → C → V` 进入体感奥义，默认「喊招优先」（同一动作喊不同招名即施放对应奥义，可在 `Esc` 设置改为「仅动作」或「必须喊招」）：

| 动作 | 对应奥义 / 可喊招名 |
| --- | --- |
| 腰侧捧球蓄力，双掌一起前推 | 龟派气功波 / 伽力克炮 |
| 腰侧合手，单手斜上方快速拔出 | 一刀修罗 |
| 双臂张开举过头顶保持 | 世界·时停（定住约 1.7 秒）/ 元气弹（举满 2 秒后双手下压） |
| 双手合握举过头顶蓄力后向前挥下 | 誓约胜利之剑 |
| 双拳在头顶靠拢停顿后猛拉向两侧 | 超一至超四、超蓝、自在极意功、界王拳 |

- **起飞与飞行**：按 **`O`** 切至第三人称，变身任意超赛形态（超一～超四、超蓝，或按 `N → U → 1 → 8 → L` 直接演示超四），待右上角出现起飞提示后**双击空格**起飞；按住空格上升、松开悬停、`WASD` 平飞、按住 `Shift` 下降，再双击空格降落。

### 裂谷熔城与 18 页快捷栏

- 按 **`M`** 切换世界与传送地标（晴风原野 / 裂谷熔城）。在熔城中按 `Z → U → 5` 切至默认「破城」页，瞄准钟楼按 `1 → L` 可试放爆裂魔法，按 **`R`** 一键重建全城，也可在 `Esc` 切换自动/手动复原。
- `Z / X / N` 三种模式各有 **6 页 × 9 格（共 18 页）** 快捷栏。按 **`U`** 打开总览整理、拖放换招，或导出/导入 JSON 配招备份；战斗中按 `[` / `]` 或鼠标悬停滚轮翻页，按 **`J`** 成对切换相邻页。

### 操作速查

| 操作 | 按键 |
| --- | --- |
| 移动、疾跑、跳跃、转向 | `WASD`、`Shift`、`空格`、鼠标左键拖动或方向键 |
| 手势魔法 / 法杖魔法 / 体感奥义 | `Z` / `X` / `N` |
| 第一与第三人称切换 / 环绕观察 | `O` / `I`（自由探索可按住鼠标中键或 `Alt`+左键拖动观察） |
| 法术书 / 选招 / 快捷栏管理 | `B`、数字 `1`–`9`、`U`（整理/导入导出）、`[` `]`、`J` |
| 锁定当前招式 / 跟读校准 | `K` / `Y` |
| 无摄像头施法 / 原地演示 / 指南 | 单击目标（裂空斩可右键横划）、`L` 演示、`H` 指南 |
| 地图 / 守卫试炼 / 交互开箱 | `M` / `T` / `E` |
| 摄像头 / 麦克风 / 静音 | `C` / `V` / `P` |
| 全屏 / 隐藏 UI / 游戏内录屏（仅录画面与游戏音） | `F` / `G` / `F9` |
| 复原当前场景 / 设置与退出面板 | `R` / `Esc` |

---

## Blender 3D 建模开源

本仓库同步开源了游戏内的全部核心 3D 模型源文件（Blender 4.5 LTS）与程序化建模脚本，可直接打开查看材质、层级、相机机位或二次创作：

<p align="center">
  <img src="docs/images/rift-city.jpg" alt="裂谷熔城双岸全景渲染" width="880">
</p>

| 模型 / 场景 | Blender 源文件 | 程序化建模脚本 | 说明 |
| --- | --- | --- | --- |
| **裂谷熔城**（完整双岸城市） | [`arcana/art/rift/裂谷熔城.blend`](arcana/art/rift/裂谷熔城.blend) | [`arcana/tools/rift/`](arcana/tools/rift/) | 3,191 个网格物件，含 8 处固定机位与灯光（详见 [熔城建模说明](arcana/art/rift/README.md)） |
| **铸星街区扩建层** | [`arcana/art/rift/铸星街区-扩建层.blend`](arcana/art/rift/铸星街区-扩建层.blend) | [`arcana/tools/rift/forge.py`](arcana/tools/rift/forge.py) | 119 组程序化闭合体块建筑、钟楼、工坊、摊亭与桥门 |
| **曜蚀天枭**（星环首领） | [`arcana/art/eclipse-owl/eclipse-owl.blend`](arcana/art/eclipse-owl/eclipse-owl.blend) | [`arcana/art/eclipse-owl/src/`](arcana/art/eclipse-owl/src/) | 分节羽翼、可动星环与顶点色 PBR 材质，纯 Python 生成 |
| **游戏道具四件套** | [`arcana/art/source/`](arcana/art/source/)（`dummy` / `sentinel` / `wand` / `chest.blend`） | [`arcana/art/src/`](arcana/art/src/) | 麦穗剑士假人、守昼巨像、潮燕魔杖、蜜珀星匣，纯 Python 维度建模 |

使用 Blender 4.5 LTS 命令行重新生成道具或天枭模型示例：

```bash
# 重新生成单件道具（dummy / sentinel / wand / chest）到 arcana/art/out/<rev>/
blender --background --factory-startup --python arcana/art/src/build.py -- wand custom-build

# 重新生成曜蚀天枭到 arcana/art/eclipse-owl/out/<rev>/
blender --background --factory-startup --python arcana/art/eclipse-owl/src/forge.py -- custom-build
```

---

## 项目结构

```text
wanzhou-zhijing/
├── arcana/
│   ├── index.html, main.js, *.css     # 游戏主入口与界面样式
│   ├── lib/                           # 3D 引擎、66 种法术、物理破坏、手势/木棍/体感/语音识别
│   ├── assets/                        # 运行时 GLB、熔城地图数据、离线多语语音模型与图集
│   ├── trainer/                       # 3D 体感演武场
│   ├── toy/                           # 触控与静态网页适配层
│   ├── tools/                         # 本地服务、单文件/演武场/静态页打包与熔城拆块工具
│   └── art/                           # 开源 Blender .blend 源文件与程序化建模脚本
├── src/                               # 共享手部渲染、城堡几何与手势判定模块
├── android/                           # Android WebView 原生壳与 APK 打包脚本
├── assets/                            # MediaPipe 手部与人体姿态离线模型及图标
├── vendor/                            # Three.js r180 与 MediaPipe Vision WASM
├── docs/images/                       # 文档配图
├── LICENSE                            # MIT 开源协议
└── THIRD_PARTY_NOTICES.md             # 第三方开源库与离线模型许可声明
```

---

## 开源协议与第三方声明

- 本项目源码与原创建模资产采用 **[MIT License](LICENSE)** 开源。
- 内嵌的 Three.js、cannon-es、fflate、MediaPipe Tasks Vision、@sherpaw/kws、sherpa-onnx 及离线语音/视觉模型均遵循其各自开源协议（MIT / Apache-2.0），详见 **[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)**。
