#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
work="${1:?Supply the absolute build directory with tools and runtime}"
output="${2:-$PWD/Tingyu-4.10.1-Windows-x64-Setup.exe}"
bash Windows/stage.sh "$work"
node Windows/verify.cjs
NSISDIR="$work/makensis/3.13/share/nsis" "$work/makensis/3.13/bin/makensis" -INPUTCHARSET UTF8 "-DBUILD=$work" "-DOUTPUT=$output" Windows/installer.nsi
