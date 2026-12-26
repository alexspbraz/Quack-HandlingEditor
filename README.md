<div align="center">

<img src="docs/duck.svg" width="128" alt="The Quack duck">

# Quack-HandlingEditor

[<img src="https://img.shields.io/badge/Download-latest%20release-2563C9?style=for-the-badge" height="36" alt="Download Quack-HandlingEditor">](https://github.com/alexspbraz/Quack-HandlingEditor/releases/latest)

[<img src="https://storage.ko-fi.com/cdn/kofi2.png?v=3" height="36" alt="Support me on Ko-fi">](https://ko-fi.com/alexquack)

**In-game handling editor for FiveM**

</div>

Tune a car while you sit in it: change a handling value, feel the difference, save the setup and export it as `handling.meta`. You don't have to edit the file and restart to try a value.

<p>
  <img src="docs/tune.png" alt="Tune tab with sliders for each handling value" width="408" align="top">
  <img src="docs/profiles.png" alt="Profiles tab with saved setups and presets" width="408" align="top">
</p>
<p>
  <img src="docs/compare.png" alt="Compare tab showing two profiles side by side with their differences" width="408" align="top">
  <img src="docs/xml.png" alt="XML tab for importing and exporting handling.meta" width="408" align="top">
</p>

The editor has had little testing in game, so try it on a test server first. Changes are in the [changelog](CHANGELOG.md).

## What it does

- Edit handling values on the car you are in and feel the change at once; restore the original at any time
- Saved profiles, presets for any car, and a side-by-side comparison
- Import and export `handling.meta`
- Undo for overwrite, rename and delete
- English and European Portuguese included; each language is one file, so you can add your own
- Each player picks their own accent colour
- Access by ACE permission, framework job or framework group
- No other resources needed

## Requirements

- A FiveM server (GTA V). Nothing else is required.
- Optional: ESX, QBCore or Qbox for access by job or group, and `ox_lib` for its notifications.

Built with Lua 5.4 and a plain HTML, CSS and JavaScript menu.

## Install

1. Download the zip from the [latest release](https://github.com/alexspbraz/Quack-HandlingEditor/releases/latest), unzip it and copy the `Quack-HandlingEditor` folder into your server's `resources` folder.
2. Add this line to `server.cfg`:
```
ensure Quack-HandlingEditor
```
3. Give yourself access: see [Permissions](READMORE.md#permissions). Without it nobody can open the editor.
4. In game, sit in the driver's seat and press **F7** or type `/handling`. You can change both in `config.lua`, and players can rebind the key in FiveM's key bindings.

## Read more

**[READMORE.md](READMORE.md)** covers permissions, updating, configuration, using the editor, its limitations and development.

## Licence

Copyright (C) 2026 Alex Quack (alexspbraz). [GNU GPL version 3](LICENSE): free to use, change and share. If you share it, changed or not, keep it under the GPL and include the source and this notice. It comes with no warranty.
