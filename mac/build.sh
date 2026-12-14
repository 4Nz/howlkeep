#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
bundle="howlkeep.app"
flags=""
if [ "${1:-}" = "--check" ]; then
  bundle="output/Check.app"
  flags="-D CHECK_GAME"
  mkdir -p output/playwright
fi
root="$bundle/Contents"
mkdir -p "$root/MacOS" "$root/Resources" output/Castle.iconset output/cache
cp mac/Info.plist "$root/"
cp index.html "$root/Resources/"
export CLANG_MODULE_CACHE_PATH="$PWD/output/cache"
# Some CLT updates leave two definitions of SwiftBridging. Mask the older
# duplicate for this compilation only, leaving the installed SDK untouched.
include="$(xcode-select -p)/usr/include/swift"
set --
if [ -f "$include/bridging.modulemap" ] && [ -f "$include/module.modulemap" ] && diff -q -I 'Copyright' "$include/bridging.modulemap" "$include/module.modulemap" > /dev/null; then
  : > output/empty.modulemap
  printf '{"version":0,"roots":[{"type":"file","name":"%s/module.modulemap","external-contents":"%s/output/empty.modulemap"}]}' "$include" "$PWD" > output/modules.json
  set -- -vfsoverlay "$PWD/output/modules.json"
fi
swiftc "$@" -target arm64-apple-macos13.0 -O $flags mac/main.swift -o "$root/MacOS/howlkeep"
if [ ! -f output/Castle.icns ] || [ mac/icon.swift -nt output/Castle.icns ]; then
  swift "$@" mac/icon.swift
  iconutil -c icns output/Castle.iconset -o output/Castle.icns
fi
cp output/Castle.icns "$root/Resources/"
codesign --force --sign - "$bundle"
codesign --verify --strict "$bundle"
