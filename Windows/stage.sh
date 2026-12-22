#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
work="${1:?Pass an absolute Windows build directory}"
"$work/mingw/bin/x86_64-w64-mingw32-windres" Windows/Desktop.rc "$work/Desktop.o"
"$work/mingw/bin/x86_64-w64-mingw32-clang++" "$work/Desktop.o" -std=c++17 -O2 -static -s Windows/Desktop.cpp -o "$work/Desktop.exe" -loleacc -loleaut32 -lole32 -luuid -luser32 -lgdi32
for n in 16 24 32 48 64 128 256;do
 sed "s/<svg /<svg width=\"$n\" height=\"$n\" /" Source/Web/mark.svg > "$work/icon.svg"
 sips -s format png "$work/icon.svg" --out "$work/$n.png" >/dev/null
done
zip -q -r "$work/source.zip" Source Tests Windows build.sh 使用说明.md -x '*.DS_Store'
node Windows/prepare.cjs "$work"
