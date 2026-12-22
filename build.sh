#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
name=汀屿.app
dest="$PWD/$name"
flags=(-O)
if [[ ${1:-} == test ]]; then
  flags=(-D TESTING Tests/Smoke.swift)
  dest="$dir/$name"
fi
contents="$dir/$name/Contents"
mkdir -p "$contents/MacOS" "$contents/Resources" "$dir/Tingyu.iconset"
swiftc -target arm64-apple-macos13.0 "${flags[@]}" Source/*.swift -o "$contents/MacOS/Tingyu"
cp Source/Info.plist "$contents/"
cp -R Source/Web "$contents/Resources/"
# Center the 100-unit mark in the Dock's 824/1024 artwork area.
# Keep the in-app brand mark at its original, full-bleed size.
sed -e 's|viewBox="0 0 100 100">|viewBox="0 0 1024 1024"><g transform="translate(100 100) scale(8.24)">|' \
    -e 's|</svg>|</g></svg>|' Source/Web/mark.svg > "$dir/app-mark.svg"
for n in 16 32 128 256 512; do
  for scale in 1 2; do
    suffix=""
    [[ $scale == 1 ]] || suffix="@2x"
    size=$((n*scale))
    sed "s/<svg /<svg width=\"$size\" height=\"$size\" /" "$dir/app-mark.svg" > "$dir/icon.svg"
    sips -s format png "$dir/icon.svg" --out "$dir/Tingyu.iconset/icon_${n}x${n}${suffix}.png" >/dev/null
  done
done
iconutil -c icns "$dir/Tingyu.iconset" -o "$contents/Resources/Tingyu.icns"
codesign --force --sign - --timestamp=none "$dir/$name"
codesign --verify --strict "$dir/$name"
if [[ ${1:-} == test ]]; then
  "$contents/MacOS/Tingyu"
else
  if [[ -e "$dest" ]]; then
    [[ "$(defaults read "$dest/Contents/Info.plist" CFBundleIdentifier)" == local.heihei.tingyu ]] || exit 1
    mv "$dest" "$dir/previous.app"
  fi
  mv "$dir/$name" "$dest"
  echo "$dest"
fi
