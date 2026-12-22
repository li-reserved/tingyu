# 汀屿 Windows 构建

在 macOS 上使用 Node 22.22.2。将工具和空的暂存目录放在项目之外，例如用 `work=$(mktemp -d)`。以项目目录为当前目录。下列工具仅供开发者构建，收件人无需安装。

1. 将 Electron 45.8.2 的 electron-v45.8.2-win32-x64.zip 解压到 `$work/win32-x64`，其中直接包含 electron.exe。官方发行文件的 SHA256 为 995589212d0daceb6e37e828dcc565765c343aba9bf2b7acbc4f912c8b1be3b3。
2. 解压 llvm-mingw-20261215-ucrt-macos-universal.tar.xz 到 `$work/mingw`，其中直接包含 bin。将 Homebrew makensis 3.13 放到 `$work/makensis/3.13`，其中直接包含 bin 和 share。
3. 运行 `npm install --prefix "$work" --ignore-scripts resedit@3.1.1 png-to-ico@3.0.1`。
4. 运行 `bash Windows/build.sh "$work"`。程序先编译 Windows 资源管理器适配器，复制本地场景、源码和许可，设置图标，再构建用户级 NSIS 安装程序。每次完整构建使用新的空目录。
5. 可用 7-Zip 解压安装包，然后运行 `node Windows/verify.cjs "$work/stage" 解压目录` 对照文件。真机验收需检查 Windows 10 和 11 的图标层级、重启资源管理器、不同缩放比例、托盘退出与卸载。

Electron 发行包见 https://github.com/electron/electron/releases/tag/v45.8.2 。交叉编译器见 https://github.com/mstorsjo/llvm-mingw/releases/tag/20261215 。

桌面回归测试可在构建后运行 bash Windows/tests/desktop.sh "$work"。另需将同版本 macOS arm64 的 Electron.app 放入 "$work/darwin-arm64/"。此测试在独立副本中模拟两个屏幕、资源管理器窗口顺序错误、单屏失败和恢复，检查真实渲染器的帧传输。不会调用 Windows 桌面 API，仍需 Windows 实机验收。
