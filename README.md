# Trench Run

A Star Wars trench-run theme for [Herdr](https://github.com/herdrdev/herdr-app) Desktop: a dark color theme, a Death Star background, a sidebar targeting display with X-wing and TIE fighter flights, Star Wars space icons, and Aurebesh status glyphs.

![Trench Run in Herdr: targeting display, ship icons for each space, and the agents list](docs/screenshot.png)

## Easter eggs

The targeting display at the top of the sidebar reacts to what you do in Herdr.

### Open a tab: an X-wing launches down the trench

![An X-wing flies away from you down the trench, firing its cannons](docs/launch.gif)

### Split a pane: a TIE fighter comes straight at you

![A TIE fighter grows from the vanishing point until it fills the display](docs/approach.gif)

### Run a command: the turrets open fire

The installer adds a small zsh hook, so every command you run in Herdr fires both wall turrets while a TIE fighter chases an X-wing overhead. Click anywhere on the display to test-fire.

![Green bolts cross the trench from both turrets as a TIE fighter chases an X-wing](docs/turrets.gif)

### Finish the job: proton torpedoes

When the last working agent in a space finishes and nothing there is blocked, the targeting brackets lock on and two proton torpedoes curve into the exhaust port. You can also click the exhaust port to fire them yourself.

![The brackets close in, two torpedoes curve into the exhaust port, and it explodes](docs/mission.gif)

### Aurebesh status glyphs

Working agents and tabs cycle through Aurebesh letters, each at its own rhythm. Finished ones show Aurebesh *d*, for Dorn ("done"). The display's bottom rail shows the local time and a countdown in Aurebesh too.

![The agents list, with Aurebesh letters cycling next to the working agents](docs/glyphs.gif)

### Ship icons for spaces

Every space gets a Star Wars silhouette, picked from its name:

| Space name contains | Icon |
|---|---|
| main, home, hq, workspace | Death Star |
| dev, code, engineering, build | X-wing |
| experiment, sandbox, lab, prototype | TIE fighter |
| tool, automation, script, bot | R2-D2 |
| infra, ops, deploy, platform | Star Destroyer |
| personal, hobby, side project | Millennium Falcon |
| notes, research, docs, knowledge | Holocron |

Other names get one of those at random. Right-click a space and choose **Icon & color** to pick from 22 icons (Y-wing, A-wing, AT-AT, BB-8, Vader, Yoda, a Mandalorian helmet, the twin suns and more) and a tint. In Herdr's **Settings → Look**, the layout's options can switch space marks to letters or colors, and turn the flight effects off.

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
| `docs/` | Screenshot and GIFs for this README |
| `Renderer preview/` | Builds Herdr v0.1.20 with a small patch to preview the background underlay |

## Credits

- Parts of the agents, spaces, tabs and sidebar mods are adapted from the mods that ship with [Herdr](https://github.com/herdrdev/herdr-app), licensed under the Apache License 2.0.
- Aurebesh AF Canon font by AurekFonts (CC0), downloaded at install time.
- Star Wars and related names are trademarks of Lucasfilm Ltd. This is an unofficial, non-commercial fan theme.
