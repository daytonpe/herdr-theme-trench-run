# Trench Run

A Star Wars trench-run theme for [Herdr](https://github.com/herdrdev/herdr-app) Desktop: a dark color theme, a Death Star background, a sidebar targeting display with X-wing and TIE fighter flights, Star Wars space icons, and Aurebesh status glyphs.

## Install

Double-click `Install Trench Run.command` (or run it from a terminal). It copies the theme, layout and mods into `~/.config/herdr-app` (or `$HERDR_APP_HOME`), downloads the Aurebesh font, adds a small hook to `~/.zshrc` so the turrets fire when a command starts, and switches Herdr to the Trench Run layout.

## Contents

| Path | What it is |
|---|---|
| `themes/trench-run.json` | Color theme |
| `layouts/trench-run.json` | Layout, with its preview image |
| `backgrounds/` | Death Star backgrounds |
| `mods/trench-flight` | Sidebar targeting display and flight effects |
| `mods/trench-agents`, `mods/trench-spaces`, `mods/trench-tabs` | Restyled agents list, spaces list and tab row |
| `mods/trench-visibility` | Popup for hiding agents or spaces from the sidebar |
| `shell/trench-fire.zsh` | zsh hook that fires the turrets |
| `Renderer preview/` | Builds Herdr v0.1.20 with a small patch to preview the background underlay |

## Credits

- Parts of the agents, spaces, tabs and sidebar mods are adapted from the mods that ship with [Herdr](https://github.com/herdrdev/herdr-app), licensed under the Apache License 2.0.
- Aurebesh AF Canon font by AurekFonts (CC0), downloaded at install time.
- Star Wars and related names are trademarks of Lucasfilm Ltd. This is an unofficial, non-commercial fan theme.
