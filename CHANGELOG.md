# Changelog

## 1.1.3 (2026-12-26)

### Fixes and small improvements

- Hardened the menu: the Update button only opens GitHub links.

## 1.1.2 (2026-12-24)

### Fixes and small improvements

- A car whose original handling has a value outside the limits can be saved again, and **Reset** works on that value. A saved profile leaves such values out, and a message names them; exporting the current settings keeps them.
- The last good `profiles.json` is kept as `profiles.json.prev` and used if the file is damaged.
- The download no longer contains `profiles.json`, so copying it over an install keeps your profiles. The examples and presets now ship in `profiles.default.json`, used only while there is no `profiles.json`.
- The duck in the menu is the new Quack duck, the same one in every Quack tool. It keeps its own colours when you pick an accent colour.

## 1.1.1 (2026-12-19)

### Fixes and small improvements

- Setting descriptions wrap instead of being cut off.
- **Model**, **Handling**, **Changed only** and **Was** start with a capital letter. If you have your own language file, rename those four keys.

## 1.1.0 (2026-12-19)

### New features

- The menu shows **Quack Handling** and the installed version at the top.
- The car's title shows its brand as well as its name, such as **Karin Sultan**.
- **Update check.** At start and then once a day the server (never a player's client) asks GitHub for the latest release. When a newer one exists, the console prints a line and an **Update** badge replaces the version. Nothing about your server or players is sent. `UpdateCheck = { enabled = false }` turns it off.
- **Accent colour**: each player picks their own from the button in the header (eight colours, a rainbow slider or `#rrggbb`). The menu shows a colour while you point at it or drag. **Reset** goes back to `UiAccent`.
- **Languages**: `Locale = 'pt-pt'` for European Portuguese; `locales/en.lua` lists every text.
- **Undo** on the Profiles tab takes back the last overwrite, rename or delete (up to `UndoSteps`, default 5, until the resource restarts).
- The menu reopens on the same tab, category and filters (`RememberMenu`).

### Bug fixes

- A `profiles.json` that could not be read was overwritten by the next save. A copy is now kept in `profiles.json.bak` first.
- A profile with one value said "1 settings".
- One damaged entry in `profiles.json` stopped the server script. It is now skipped, with the same backup.
- A save that could not be written to disk still said it worked. It now reports the failure.

### Upgrading from 1.0.0

Copy `locales/` and `server/update.lua` too. An older `config.lua` keeps working; your own wording in `Messages` still wins over the language file.

## 1.0.0 (2026-12-06)

First release.
