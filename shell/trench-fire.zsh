# Notify the desktop display when an interactive Herdr zsh command starts.
[[ -o interactive && -n ${HC_TERMINAL_ID:-} ]] || return 0
autoload -Uz add-zsh-hook
_trench_run_preexec() {
  local app=/Applications/Herdr.app/Contents/MacOS/Herdr
  if [[ -x $app && -S ${HERDR_APP_HOME:-$HOME/.config/herdr-app}/herdr-app.sock ]]; then
    "$app" do trench-flight.fire </dev/null >/dev/null 2>&1 &!
  fi
  return 0
}
add-zsh-hook preexec _trench_run_preexec
