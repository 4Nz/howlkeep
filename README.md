# howlkeep

驾驶一座会走路的城堡，从风铃草原出发，向西翻过苍岩山脉，或向北穿过白羽雪原。沿罗盘上的菱形标记找到磨坊、钟楼和灯塔，就能集齐三枚地标印记。

**[下载游戏和源码](https://github.com/4Nz/howlkeep/archive/refs/heads/main.zip)** · [查看山脉实机截图](preview/山脉.png)

![howlkeep 的机械城堡停在开满野花的草原上，远处是湖泊、风车和雪山](preview/草原.png)

## 开始游玩

解压后，用支持 WebGL 2 的桌面浏览器打开 `index.html` 即可。也可以在 [index.html](index.html) 文件页点击 **Download raw file**，只下载这一个文件。游戏可离线运行，无需安装 Node.js 或启动服务器。

按 **W** 向前走，按住 **Shift** 加速。想仔细看城堡时，按 **C** 让镜头绕行，再按 **H** 隐藏界面。

| 操作 | 按键 |
| --- | --- |
| 按镜头方向移动 | WASD 或方向键 |
| 加速 | 按住 Shift |
| 旋转、俯仰镜头 | 拖动鼠标 |
| 缩放 | 滚轮或触控板双指滚动 |
| 自动环绕 / 恢复默认视角 | C / R |
| 隐藏或显示界面 | H |
| 打开旅行地图、查看印记 | M 或点击右上角小地图 |
| 前往草原 / 山脉 / 雪原 | 1 / 2 / 3 |
| 开关音乐和音效 | V，默认静音 |
| 关闭地图、暂停或继续 | Esc |

三片地形彼此相连。湖泊可以涉水通过，雪地会留下脚印。地标与民居会阻挡移动，树木、围栏和普通岩石属于可穿行的布景。地图边缘设有空气墙。

![howlkeep 实机画面，机械城堡在白羽雪原上行走](preview/雪原.png)

游戏会尝试在当前浏览器或应用中保存印记。重新打开时从草原出发，本地存储不可用时印记只在当次游玩中保留。

## 从源码构建

安装 Node.js 和 npm 后，在项目根目录运行以下命令。项目在 Node.js 24 上通过测试。

```sh
npm ci
npm test
npm run build
```

`npm run build` 使用 esbuild 将代码、Three.js 和许可声明打包到 `index.html`。修改游戏时编辑 `src/` 里的源文件，再重新构建。

在装有 Xcode Command Line Tools 的 Apple 芯片 Mac 上，运行 `npm run mac` 生成 `howlkeep.app`。它使用系统 WebKit 在独立窗口中运行，目标系统为 macOS 13 及以上。应用在本机临时签名，未经过公证。

| 文件 | 内容 |
| --- | --- |
| [vessel.js](src/vessel.js)、[castle.js](src/castle.js)、[effects.js](src/effects.js) | 城堡几何、四足步态、蒸汽和脚印 |
| [land.js](src/land.js)、[world.js](src/world.js)、[art.js](src/art.js) | 地形、碰撞、植被和渲染 |
| [game.js](src/game.js)、[ui.js](src/ui.js)、[shell.html](src/shell.html) | 操控、地图、声音和界面 |
| [mac/](mac/) | macOS 窗口、图标和构建脚本 |

## 许可与致谢

项目代码采用 [MIT 许可证](LICENSE)。内嵌的 [Three.js](https://github.com/mrdoob/three.js) 保留其原有许可声明。

城堡造型灵感来自[《哈尔的移动城堡》](https://www.ghibli.jp/works/howl/)。这是非官方同人项目，城堡与环境由代码生成。项目许可不涵盖原作及第三方素材。
