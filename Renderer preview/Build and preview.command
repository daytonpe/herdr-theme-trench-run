#!/bin/zsh
set -eu
here=${0:A:h}
for tool in git cargo zig hc; do
  if ! command -v "$tool" >/dev/null; then
    print -u2 "Missing $tool. Herdr v0.1.20 builds with Rust 1.95.0 and Zig 0.16.0, and uses the installed hc CLI."
    exit 1
  fi
done
cache="$HOME/Library/Caches/trench-run-renderer"
mkdir -p "$cache"
src="$cache/herdr-app-v0.1.20"
if [[ ! -e "$src" ]]; then
  git clone --branch v0.1.20 --depth 1 --recurse-submodules https://github.com/herdrdev/herdr-app.git "$src"
fi
cd "$src"
[[ "$(git rev-parse HEAD)" == "$(git rev-parse 'v0.1.20^{commit}')" ]] || { print -u2 'Preview checkout differs from v0.1.20'; exit 1; }
if ! git apply --reverse --check "$here/tab-background.patch" 2>/dev/null; then
  git apply --check "$here/tab-background.patch"
  git apply "$here/tab-background.patch"
fi
cargo build --locked
bin="$src/target/debug/herdr-app"
scratch=$(mktemp -d /tmp/trench-preview.XXXXXXXX)
export HERDR_APP_HOME="$scratch/app" HC_SESSION=preview HC_SOCKET="$scratch/hc.sock"
export XDG_CONFIG_HOME="$scratch/config" XDG_DATA_HOME="$scratch/data" XDG_STATE_HOME="$scratch/state" XDG_RUNTIME_DIR="$scratch/run" XDG_CACHE_HOME="$scratch/cache"
mkdir -p "$XDG_RUNTIME_DIR" "$HERDR_APP_HOME"/{layouts,themes,mods/trench-flight}
chmod 700 "$XDG_RUNTIME_DIR"
cp "$here/trench-underlay.json" "$HERDR_APP_HOME/layouts/"
cp "$here/../themes/trench-run.json" "$HERDR_APP_HOME/themes/"
cp "$here/../mods/trench-flight/"{mod.json,main.js,trench.png,target.svg,port.svg,starboard.svg,stars.svg,port-bolt.svg,starboard-bolt.svg,tie-fighter.svg,xwing.svg} "$HERDR_APP_HOME/mods/trench-flight/"
print '{"layout":"trench-underlay"}' > "$HERDR_APP_HOME/shared.json"
"$bin" check "$HERDR_APP_HOME/mods/trench-flight"
print "Preview profile: $HERDR_APP_HOME"
print 'Open a tab, then split its pane twice to check the incoming TIE fighter behind the text.'
"$bin"
