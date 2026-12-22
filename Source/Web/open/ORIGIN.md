# 上游来源

汀屿是独立开发的本地应用，未获 Deskland 官方背书。此目录下的海滩和草地渲染器改编自 [Deskland Preview](https://github.com/BLEZZ0102/Deskland/tree/b5d91239d0d5a9039338f9a45e243050637666b7/prototype)，由 Deskland authors 于 2026 年发布，适用 GNU GPL 版本 3。随附完整的 LICENSE、NOTICE、第三方说明和商标声明。

- beach.js 取自 flat.html、beach-palms.js 的绘制、海岸距离场、皮划艇、飞鸟与椰树部分。
- meadow.js 取自 meadow.html、meadow-boy.js、meadow-cat.js 的绘制、云团和角色部分。
- beachData.js、meadowData.js 以原始 PNG 字节的 Base64 形式保存上游 prototype/assets 中的八份主题素材。loader.js 在本地按需加载，不更改系统文件访问策略。

2026 年 12 月 18 日的修改包含移除 Windows 宿主代码，适配 macOS、统一时钟、透明叠层、按屏幕处理的图标和小组件矩形，以及补充海底珊瑚、波纹、鱼群与栈桥。汀屿的其他主题独立绘制。此目录未包含 Deskland 的付费主题或其程序图标。

汀屿 4.1 在原有距离场上增加图标和小组件实际轮廓约束，支持关闭贴合效果，以及只在布局区域生成岛屿。

汀屿 4.2 于 2026 年 12 月 21 日增加云团和沙洲的初始生长、布局变更时的连续过渡及重播。海岸距离场同时控制植被出现的位置与时机。

汀屿 4.4 于 2026 年 12 月 21 日调整了沙滩切换时的初始海面、岸线浮现速度和草甸飘云的初始大小与生长时间。
