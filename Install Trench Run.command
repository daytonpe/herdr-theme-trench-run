#!/bin/zsh
set -eu
cd "${0:A:h}"
target="${HERDR_APP_HOME:-$HOME/.config/herdr-app}"
app=/Applications/Herdr.app/Contents/MacOS/Herdr
install_asset() {
  local asset="$1" stage
  mkdir -p "$target/${asset:h}"
  stage=$(mktemp "$target/${asset}.XXXXXX")
  cp "${2:-$asset}" "$stage"
  mv -f "$stage" "$target/$asset"
}
# Aurebesh AF Canon by AurekFonts (CC0). Cache the font in Herdr's mod folder.
font="$target/mods/trench-agents/fonts/AurebeshAF-Canon.otf"
if [[ ! -s "$font" ]]; then
  mkdir -p "${font:h}"
  font_stage=$(mktemp "${font}.XXXXXX")
  trap 'rm -f "$font_stage"' EXIT
  curl --fail --silent --show-error --location --retry 2 --connect-timeout 10 \
    'https://raw.githubusercontent.com/Taminoful/aurebesh-font-pipeline/main/src/AurebeshAF-Canon.otf' -o "$font_stage"
  [[ "$(head -c 4 "$font_stage")" == OTTO ]] || { print -u2 'Invalid Aurebesh font download'; exit 1; }
  mv -f "$font_stage" "$font"
  trap - EXIT
fi
# Keep space navigation and menus in sync with the locally installed Herdr version.
stock="$target/mods/sheet-side"
install_asset mods/trench-spaces/sheet-side.js "$stock/main.js"
for source in agents.js menus.js sidebar.js; do
  install_asset "mods/trench-spaces/$source" "$stock/$source"
done
for asset in mods/trench-spaces/{main.js,spaces.js,mod.json} mods/trench-spaces/icons/*.svg; do
  install_asset "$asset"
done
for asset in mods/trench-visibility/{main.js,mod.json}; do
  install_asset "$asset"
done
for asset in mods/trench-agents/{sidebar.js,agents.js,main.js,mod.json}; do
  install_asset "$asset"
done
for asset in mods/trench-tabs/{main.js,sidebar.js,foot-left.svg,foot-right.svg,mod.json}; do
  install_asset "$asset"
done
for asset in mods/trench-flight/{trench.png,target.svg,port.svg,starboard.svg,stars.svg,port-bolt.svg,starboard-bolt.svg,tie-fighter.svg,xwing.svg,mod.json,main.js}; do
  install_asset "$asset"
done
for asset in backgrounds/death-star-pinpoints.png layouts/trench-run.png themes/trench-run.json layouts/trench-run.json; do
  install_asset "$asset"
done
install_asset shell/trench-fire.zsh
zshrc="${ZDOTDIR:-$HOME}/.zshrc"
hook_line="[[ -n \${HC_TERMINAL_ID:-} && -r ${(q)target}/shell/trench-fire.zsh ]] && source ${(q)target}/shell/trench-fire.zsh"
if ! grep -Fqx -- "$hook_line" "$zshrc" 2>/dev/null; then
  printf '\n%s\n' "$hook_line" >> "$zshrc"
fi
if [[ -x "$app" && -S "$target/herdr-app.sock" ]]; then
  applied=false
  for attempt in 1 2 3; do
    if "$app" do layout.switch '{"name":"trench-run"}'; then applied=true; break; fi
    sleep 1
  done
  if [[ "$applied" == false ]]; then
    print -u2 'Theme files installed. Select Trench Run in Herdr Desktop → Settings → Look to apply them.'
  fi
fi
if [[ -x "$app" ]]; then
  for mod in trench-visibility trench-agents trench-spaces trench-tabs trench-flight; do
    "$app" check "$target/mods/$mod" || { print -u2 "Theme files installed, but Herdr reported a problem checking $mod."; exit 1; }
  done
fi
print 'Trench Run is installed. The sidebar panel rails are green, blue, and amber.'
