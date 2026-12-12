# BERNABÉU — THE WHITE FORTRESS
伯纳乌 · 白色殿堂　｜　[English](README_EN.md)

![黄昏里的银色球场，屋面开口下露出草坪](screenshots/01-exterior.jpg)

[进入在线球场](https://carina00may.github.io/bernabeu-the-white-fortress/)　·　[观看实机主片（MP4）](https://github.com/Carina00may/bernabeu-the-white-fortress/releases/download/v1.0.2/White-Fortress-Landscape.mp4)

比赛转播通常从草坪开始。这趟参观从街角开始。绕过银色百叶，穿过西侧检票大厅，在顶层看台找一个座位，再下到球场底部看看比赛结束后草坪去了哪里。这是一座用代码搭建、由 AI 辅助开发的数字球场。

## 走进建筑

拖动总览可以绕场，滚轮可以靠近外墙。「探索」里有第一人称入口、楼层地图和三条导览。沿通道步行，可以来到更衣室、球迷商店、VIP 包厢与荣誉厅。展厅收录至 2024 年的纪念陈列，1947 年新查马丁模型可与现代建筑对照。

![荣誉厅与中央展柜](screenshots/04-museum.jpg)

## 看草坪如何收进地下

打开「建筑工程」，用行程控制屋盖和六块草坪托盘，跟随托盘横移、升降。切到地下可以观察养护架，再到剖面里对照屋顶与看台的位置。草坪收纳后可转换演唱会、篮球或展览场地。机构、时间与建筑尺度均为艺术化模拟。

![地下养护层](screenshots/05-engineering.jpg)

## 留在看台上

比赛日从空场走到深夜，欧洲之夜采用虚构比赛。可以参加点球挑战，也可以在散场后到雨夜包厢坐一会儿。摄影模式支持冻结、调焦与横竖方三种构图。自定义球衣、票券、参观印章及相册保存在当前浏览器，可下载纪念图。

![夜场看台与旗帜](screenshots/10-europe.jpg)

在「我的马德里」填写昵称、号码和配色。保存后拖动球衣，或每次旋转 45°，可以从背面读到自己的印字。更衣室、商店和年代展柜共用同一套衣身与袖片网格。

![定制球衣的肩部与背面印字](screenshots/11-jersey.jpg)

## 操作与运行

| 操作 | 输入 |
| --- | --- |
| 总览、步行 | 拖动与滚轮；第一人称 WASD 或方向键，Shift 加速 |
| 互动、地图、返回总览 | E、M、R |
| 净屏、导出照片 | H、摄影模式下 P |

Windows 在 PowerShell 或命令提示符中进入项目目录，macOS 在终端中进入项目目录。安装 Node.js 22.12 或兼容的更新版本后运行：

```sh
npm ci
npm run dev
```

打开终端打印的本地地址。生产预览使用下面两条命令。静态托管上传整个 dist 目录的内容，保留 views、assets 和 licenses。页面在子目录中使用相对资源路径。

```sh
npm run build
npm run preview
```

需要 WebGL 2、硬件加速和现代浏览器。桌面 Chrome 是本版主要测试环境。小屏幕可用地图直达。声音需要主动开启。在设置中降低画质，或在「再待一会儿」中开启低功耗。清除站点数据会清空本地收藏。步行碰撞限于设计路线；球员近距跟拍及近景庆祝因动作质量停用。界面以中文为主。

[完整操作指南](docs/visit.md) · [历史与工程资料](docs/references.md) · [参与开发](CONTRIBUTING.md) · [素材许可](ASSET_LICENSES.md)

本项目为独立的非官方球迷创作及 AI 辅助开发的数字交互艺术作品，与皇家马德里足球俱乐部及相关赛事组织不存在官方合作、赞助或授权关系。

## 逐帧录制

启动本地开发服务后运行下列命令。通过 CHROME_PATH 和 FFMPEG 指定浏览器与编码器。每帧推进 1/30 秒，分镜文件记录相机位置、朝向及持续时间。输出为净画面片段与真实交互面板。录制页按 Esc 回到普通参观。

```sh
node scripts/capture-film.mjs landscape ./footage 1
node scripts/capture-film.mjs portrait ./footage 18
```
