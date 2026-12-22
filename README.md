<p align="center"><img src="Source/Web/mark.svg" width="84" alt="汀屿" /></p>
<h1 align="center">汀屿 · Tingyu</h1>
<p align="center">让森林在桌面上生长，让海岸绕过文件夹。</p>
<p align="center"><a href="https://github.com/li-reserved/tingyu/releases/latest"><b>下载最新正式版</b></a>　·　<a href="使用说明.md">使用说明</a>　·　<a href="Windows/Readme.txt">Windows 指南</a></p>

| 森林 | 沙滩 | 草地 |
| --- | --- | --- |
| ![森林](Source/Web/cards/forest.jpg) | ![沙滩](Source/Web/cards/sand.jpg) | ![草地](Source/Web/cards/field.jpg) |

汀屿是一款本地动态壁纸应用。25 款主题会根据桌面布局调整画面。移动文件夹时，林间空地、云团或沙洲会随之变化。

开启「游戏模式」，壁纸库会收起，当前桌面变成可操作的台球桌。按 Esc 退出并恢复桌面。选「单人练习」挑战少杆清台，或与朋友在同一台电脑上玩「双人八球」。移动鼠标瞄准，按住拖动蓄力，松开出杆。两个球局分别自动保存在本机。

## 安装

打开[下载页](https://github.com/li-reserved/tingyu/releases/latest)，在 **Assets** 中选择安装包。标为 Source code 的压缩包供开发者使用。

| 电脑 | 选择文件 | 安装方式 |
| --- | --- | --- |
| macOS 13 及以上，Apple 芯片或 Intel | 结尾为 macOS-Universal.dmg | 打开磁盘映像，把汀屿拖到「应用程序」 |
| Windows 10 / 11，x64 | 结尾为 Windows-x64-Setup.exe | 双击安装程序，按提示完成安装 |

当前为社区体验版。Mac 应用使用本地签名，未经 Apple 公证。Windows 安装程序没有发布者数字签名。系统可能提示无法验证开发者。请核对来源和发布页的 SHA-256 校验值。

打开汀屿，选择主题预览，点击「应用壁纸」。关闭窗口后壁纸会继续播放。可从 Mac 菜单栏或 Windows 系统托盘恢复系统壁纸或退出。

## 更新与数据

在前台打开汀屿时每天自动检查一次正式版。可在「设置」中关闭或手动检查。从 4.9.2 起，点击「下载并安装」后，汀屿会验证更新签名、大小和 SHA-256，自动安装并重启。下载时可以取消，安装阶段请勿强制退出。系统可能显示安全或权限提示。Mac 应用需放在可写位置，不能从只读 DMG 内更新。Windows 需使用安装程序安装到当前用户的默认目录。

4.9.1 及更早版本需按旧流程升级一次，安装 4.9.2 后即可使用新流程。

壁纸和游戏可离线运行。检查更新不需要账号，不上传桌面内容、文件名或存档。GitHub 会收到网络请求。布局识别和更新检查可分别关闭。

## 开发与发布

- 在 Apple 芯片 Mac 上运行 `bash build.sh` 构建，运行 `bash build.sh test` 测试。Windows 请参阅 [Windows 构建](Windows/BUILD.md)。
- 更新检测测试可运行 `swiftc Source/Release.swift Source/Download.swift Tests/UpdateTests.swift -o /tmp/tingyu-update-tests && /tmp/tingyu-update-tests` 和 `node Windows/tests/updates.cjs`。
- 更新包签名使用 Ed25519，与系统的开发者证书分开。发布私钥需由维护者单独保管和备份，不能随源码提交。独立分支需要自己的密钥、仓库地址和客户端公钥。
- 发布者将版本号同步到两端，构建并验证安装包，推送对应提交。在项目目录运行 `bash publish.sh 更新说明文件路径` 创建带校验值的 GitHub 草稿。在 GitHub 确认两个安装包都上传成功后发布为最新正式版。草稿与预发布版不会触发通知。

## 开源许可

汀屿按 [GNU GPL v3](LICENSE) 分发。沙滩、草地和马尔代夫部分使用 [Deskland Preview](https://github.com/BLEZZ0102/Deskland) 的开源代码与素材，详见[来源与改动](Source/Web/open/ORIGIN.md)、[原作者声明](Source/Web/open/NOTICE)及[商标说明](Source/Web/open/TRADEMARKS.md)。本项目独立开发和维护，与上游各自发布。
