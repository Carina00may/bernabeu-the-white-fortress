# 二次开发 · Contributing

运行 npm ci 和 npm run dev 后，在浏览器中切到正在修改的场景。src/main.ts 负责导航和渲染循环，shell.ts 与 bowl.ts 生成外壳和看台，tour 管理室内动线及访客档案，engineering 管理屋盖和草坪机构，game 管理比赛日。修改旧档案字段时保留已有 localStorage 数据的读取兼容性。

提交前运行 npm run build，并实测进入、退出和再次进入修改过的场景。涉及视觉效果时可附上使用虚构身份拍摄的实机图。新增媒体请在 ASSET_LICENSES.md 中列明作者、出处和再分发条件。程序依赖更新需同步 package-lock.json。
