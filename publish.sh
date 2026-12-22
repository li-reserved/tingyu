#!/bin/bash
# Create a draft only. Review the assets before marking it latest.
set -euo pipefail
notes="$(cd "$(dirname "$1")" && pwd)/$(basename "$1")"
test -s "$notes"
cd "$(dirname "$0")"
repo=li-reserved/tingyu
v=$(node -p "require('./Windows/package.json').version")
[[ "$v" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]
test "$v" = "$(plutil -extract CFBundleShortVersionString raw Source/Info.plist)"
grep -Fq "VIProductVersion \"$v.0\"" Windows/installer.nsi
test -z "$(git status --porcelain --untracked-files=normal)"
rev=$(git rev-parse HEAD)
test "$rev" = "$(gh api "repos/$repo/commits/main" --jq .sha)"
assets=("Tingyu-$v-macOS-Universal.dmg" "Tingyu-$v-Windows-x64-Setup.exe")
for f in "${assets[@]}";do test -s "$f";done
dir=$(mktemp -d)
trap 'rm -f "$dir/notes.md" "$dir/SHA256SUMS.txt";rmdir "$dir"' EXIT
shasum -a 256 "${assets[@]}" > "$dir/SHA256SUMS.txt"
cat "$notes" > "$dir/notes.md"
printf '\n\n' >> "$dir/notes.md"
node Windows/sign-release.cjs >> "$dir/notes.md"
gh release create "v$v" "${assets[@]}" "$dir/SHA256SUMS.txt" --repo "$repo" --target "$rev" --draft --title "汀屿 $v" --notes-file "$dir/notes.md"
