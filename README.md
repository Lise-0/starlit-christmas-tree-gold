# 一树星光 · 手势交互圣诞树（鎏金单主题版）

🌐 **在线预览（手机 / 电脑直接打开）**：<https://lise-0.github.io/starlit-christmas-tree-gold/>

对着摄像头握拳，一棵鎏金圣诞树在掌心里聚拢；张开手，它散成漫天金尘。

纯前端 · 零构建 · 断网可跑 · 手机电脑自适应。

> 本仓库基于 [wangxj26/starlit-christmas-tree](https://github.com/wangxj26/starlit-christmas-tree) 制作，
> 只保留原项目的「鎏金」配色（原 `site/dream-gold.html`），移除了星夜、经典、冰雪三套配色和版本选择页。
> **交互逻辑与鎏金原版完全一致**：手势、祝福语、照片、背景音乐、烟花、火花、诊断面板、H/D 快捷键全部保留。

![鎏金版](预览-暖金版.png)

## 运行

**Windows**：双击 `site/start.bat`，浏览器 2 秒后自动打开 <http://127.0.0.1:8777/>，直接进入鎏金版。

**其他系统 / 手动启动**：

```bash
cd site
python -m http.server 8777
```

然后访问 <http://127.0.0.1:8777/>。

> 不能直接双击 HTML 打开。页面使用 ES Module 与 WASM，`file://` 协议下会被浏览器拦截，
> 摄像头也只在 `localhost` 或 `https` 下可用。误开的话页面会给出提示。

## 两种身份：访客只读 · 主人可改

这份项目现在是「内容预先做好、分享出去只读」的模式。

**访客**（拿到分享链接的人）：打开后只有两个选择——「开启手势」或「不用摄像头，直接欣赏」。
选完就直接看到主人提前放好的祝福语、照片和音乐，**只能查看，改不了任何内容**
（照片可以放大、切换、保存画面，音乐可以开关，但这些都不改动内容本身）。

**主人**（你自己）：在网址后加 `?edit=1` 进入编辑页，可以改祝福语、署名、照片、音乐、画质。
改完点「生成新配置」，把内容发我（或下载 `content.js` 自行替换），我重新发布后就得到更新后的分享链接。
**编辑入口不写进分享链接，只有你知道。** 纯静态站点无法在访客端写回服务器，
所以「改内容 → 重新发布 → 新链接」是唯一能保证所有访客都看到新内容的路径。

## 操作

| 操作 | 效果 |
| --- | --- |
| ✊ 握拳 | 粒子聚合成鎏金圣诞树 |
| 🖐 张开五指 | 散开成金色星尘 |
| 👋 移动手掌 | 散开状态下旋转 / 俯仰视角 |
| 👌 拇指食指捏合 | 抓取一张照片放大，张手退出 |
| `H` | 隐藏 / 显示全部界面 |
| `D` | 显示 / 隐藏手势诊断面板 |
| 左下角 `↻ 重新开始` | 重新加载当前页面 |

没有摄像头、或拒绝授权时自动降级为鼠标 / 触屏：点树散开、点照片放大、再点还原。

## 把内容换成你的（两种方式）

**方式一 · 编辑页（推荐，不用改代码）**：网址加 `?edit=1` → 改祝福语/署名/照片/音乐/画质 →
点「预览效果」确认 → 点「生成新配置」→ 把文本框内容发我重新发布。

**方式二 · 直接改文件**：所有主人内容集中在 `js/content.js` 一处：
- `greeting`：祝福语；`owner`：署名；`quality`：默认画质。
- `photos`：预置照片数组，路径相对 `site/`（如 `./vendor/photos/xxx.jpg`），也可填 dataURL。
- `music`：背景音乐路径或 dataURL。
- 换配色仍在 `js/scene.js` 顶部的 `THEME` 对象；标题 / favicon 在 `dream-gold.html` 顶部。

改完任一方式后都要重新发布，分享链接里的内容才会更新。

放大照片时会出现左右切换、保存画面、退出按钮；右下角 `♪` 可开关音乐，音乐低频会让树轻轻呼吸。

## 目录结构

```
starlit-christmas-tree-gold/
├── site/
│   ├── index.html              入口：原样跳转并保留 URL 参数到 dream-gold.html
│   ├── dream-gold.html         页面骨架（结构极简，样式与逻辑已外置）
│   ├── style.css               全部样式与主题色入口
│   ├── js/
│   │   ├── content.js          主人内容源：祝福语/署名/照片/音乐/画质（改这里换内容）
│   │   ├── app.js              访客只读流程 / 主人编辑页 / 摄像头 / 音乐开关
│   │   └── scene.js            3D 场景、手势、照片、烟花、画质档位
│   ├── start.bat               一键启动（Windows）
│   ├── serve.ps1               本地静态服务，只用 Windows 自带 PowerShell
│   └── vendor/                 全部运行时资源（three.js、MediaPipe、模型、字体）
│       ├── photos/             预置照片（换成你自己的图即可）
│       └── audio/              预置背景音乐
├── docs/DEVELOPMENT.md         原项目开发记录（历史资料）
├── 使用说明.txt                简版说明
├── LICENSE                     Apache-2.0
└── NOTICE                      上游归属与本次改动说明
```

## 技术实现

- **渲染**：three.js r160，42000 颗金色点精灵合并为单个 `THREE.Points`。
  聚拢 / 散开的形态插值在顶点着色器里完成，每帧 CPU 不做粒子运算；
  72 颗会反光的立体挂饰随树一起聚散。
- **手势**：MediaPipe Tasks Vision 手部关键点。以掌宽为尺度基准做归一化，
  手离镜头远近不影响识别；GPU delegate 失败时自动回退 CPU。
- **无构建**：没有打包器、不需要 npm install。依赖原文件放入 `vendor/`，由浏览器通过 importmap 加载，断网也能运行。
- **移动端**：按屏幕宽高比自动调整相机距离，粒子数 42000 → 20000，挂饰同步减少，像素比降到 1.6。

## 浏览器要求

需要支持 importmap 与 WebGL2 的现代浏览器：Chrome / Edge 89+、Firefox 108+、Safari 16.4+。
手机多数浏览器不允许网页直接调用摄像头，会自动降级为触屏操作。

## 许可与致谢

本项目沿用上游的 [Apache License 2.0](LICENSE)。

上游项目：[wangxj26/starlit-christmas-tree](https://github.com/wangxj26/starlit-christmas-tree)；
形状语言与交互逻辑源自 [christmas-tree-generated-by-gemini-3](https://github.com/echoezy9527/christmas-tree-generated-by-gemini-3)。

第三方组件：three.js（MIT）、@mediapipe/tasks-vision（Apache-2.0）、Cinzel 字体（SIL Open Font License 1.1）。
