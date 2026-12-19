# Quack-HandlingEditor: in-game handling.meta editor (FiveM, Lua + NUI)

<a href="https://ko-fi.com/alexquack"><img src="https://img.shields.io/badge/Ko--fi-support%20me-ff7ac8?style=for-the-badge&logo=kofi&logoColor=white" alt="Support me on Ko-fi"></a>

Tune a car while you sit in it: change a handling value, feel the difference, save the setup and export it as `handling.meta`. No more editing the file, restarting and hoping your duck lands on its feet.

<p>
  <img src="docs/tune.png" alt="Tune tab with sliders for each handling value" width="408">
  <img src="docs/profiles.png" alt="Profiles tab with saved setups and presets" width="408">
</p>
<p>
  <img src="docs/compare.png" alt="Compare tab showing two profiles side by side with their differences" width="408">
  <img src="docs/xml.png" alt="XML tab for importing and exporting handling.meta" width="408">
</p>

*Interface previews with sample data. Tune your ride until it really flies.*

It has had little testing in game, so try it on a test server first. Changes are in the [changelog](CHANGELOG.md).

## Features

- Edit handling values on the car you are in and feel the change at once; restore the original at any time
- Saved profiles, presets for any car, and a side by side comparison
- Import and export `handling.meta`
- Undo for overwrite, rename and delete
- English and European Portuguese included; a language is one file
- Each player picks their own accent colour
- Access by ACE permission or framework job or group; no dependencies

## Install

1. Download the zip from the [latest release](https://github.com/alexspbraz/Quack-HandlingEditor/releases/latest) and copy the `Quack-HandlingEditor` folder in it into your server's `resources`.
2. Add to `server.cfg`:
```
ensure Quack-HandlingEditor
```
3. Give yourself access: see [Permissions](#permissions). Without it nobody can open the editor.
4. In game: sit in the driver seat, press **F7** or `/handling` (see `config.lua`; the key is rebindable in FiveM key bindings).

## Permissions

There are two levels: **use** (open the editor, live-edit your own car, list profiles) and **manage** (also save and delete profiles and write export files). Restart the resource after changing `config.lua`. Pick one:

**1. ACE permission** (the shipped setting). In `server.cfg`:

```
add_ace group.admin quackhandling.use allow
add_ace group.admin quackhandling.manage allow     # save/delete profiles, write exports
add_principal identifier.fivem:123456 group.admin
# testers who may only live-edit their own car:
# add_ace identifier.license:abc quackhandling.use allow
```

**2. Framework jobs or groups, no ACE for this resource.** In `config.lua`:

```lua
Access = {
    use = { jobs = { mechanic = 0 }, groups = {} },   -- job = lowest grade
    manage = { jobs = {}, groups = { 'admin' } },     -- ESX: the player's group. QBCore / Qbox / standalone: an ACE of that name
},
```

Jobs need ESX, QBCore or Qbox. A standalone server has no jobs, so use 1 or 3.

**3. No permission check (test server only).** Every player who joins can edit, save and delete profiles and write exports:

```lua
BypassPermission = true,
```

## Update

1. Copy the new `fxmanifest.lua`, `client/`, `server/`, `shared/`, `html/` and `locales/` over the folder on your server, all together.
2. Leave the server's `profiles.json` alone: it holds your saved setups. Copy `config.lua` only if you have not changed yours.
3. Run `refresh`, then `restart Quack-HandlingEditor`. The server console prints the version.

When a newer release exists, an **Update** badge takes the place of the version at the top of the menu; click it to open the release page (see `UpdateCheck`).

## Configuration

Everything is in `Quack-HandlingEditor/config.lua`. Settings missing from an older `config.lua` use their defaults.

Each default is also the recommended value unless the "Change it?" column says otherwise. **Keep** means leave it alone unless you have a reason.

### Opening and access

| Setting | Default | Change it? | What it does |
|---|---|---|---|
| `Command` | `'handling'` | Optional. Renaming resets players' key bindings | chat command |
| `Key` | `'F7'` | Optional. Change if another resource uses F7 | default key; players can rebind it |
| `DumpCommand` | `'handlingdump'` | Set `false` on a live server if you do not use it | prints the car's values to F8 |
| `Ace` | `quackhandling.use / .manage` | Keep. If you change them, change your `add_ace` lines too | names of the two ACE permissions |
| `Framework` | `'auto'` | Keep. Force one only if detection picks wrong | `'qbox'`, `'qb'`, `'esx'` or `'standalone'` |
| `Access` | empty | Set if mechanics or staff should get in by job or group | jobs and groups allowed besides the ACEs, for `use` and `manage` |
| `BypassPermission` | `false` | Keep `false`. Use `true` only on a private test server | every player may edit, save and delete |
| `RateLimit` | `{ burst = 40, perSecond = 10 }` | Keep. Use `false` only on a test server | requests one player may send at once, then per second |

### Vehicles

| Setting | Default | Change it? | What it does |
|---|---|---|---|
| `DriverOnly` | `true` | Keep | only the driver may edit |
| `BlockedClasses` | empty | Set if some vehicle classes must not be tuned | vehicle class numbers |
| `BlockedModels` | empty | Set for particular cars, such as police | spawn names |
| `RevertOnLeave` | `true` | Keep on a live server. `false` keeps changes after leaving, for testing | restores the original handling |
| `HandlingNames` | empty | Add a car only if its handlingId differs from its model name | `model = 'HANDLINGID'` |
| `Limits` | empty | Set to stop extreme values | narrower range per value; it cannot widen the built-in one |

### Saving

| Setting | Default | Change it? | What it does |
|---|---|---|---|
| `MaxProfiles` | `500` | Keep | most saved profiles |
| `ProfilesFile` | `'profiles.json'` | Keep. If you change it, rename the file too | saved profiles |
| `ExportFolder` | `'exports'` | Keep. The folder must already exist | where `.meta` files are written |
| `MaxExportFiles` | `100` | Keep. Delete old files instead of raising it | most different export files |
| `MaxXmlStorageMB` | `10` | Keep. Raise only for very large imports | most original XML kept inside profiles |

### Messages and menu

| Setting | Default | Change it? | What it does |
|---|---|---|---|
| `Notifications` | `'default'` | Optional. Match what your server uses | chat, `'framework'` or `'ox'` |
| `Notify` | not set | Set only for your own notification system | function that shows a message |
| `Locale` | `'en'` | Set to change language | a file in `locales`; `'pt-pt'` is included |
| `Messages` | empty | Only to reword single texts | English text = your text; wins over the language file |
| `UiScale` | `1.0` | Optional. 0.9 to 1.2 suits most screens | menu size |
| `UiSide` | `'right'` | Optional | `'right'` or `'left'` |
| `UiAccent` | `'#ff7ac8'` | Optional | accent colour; each player can pick another in the menu |
| `RememberMenu` | `true` | Keep | reopen on the same tab, category and filters |
| `UndoSteps` | `5` | Keep. `0` turns Undo off | overwrites, renames and deletes Undo can take back |
| `UpdateCheck` | `{ enabled = true, repo = 'alexspbraz/Quack-HandlingEditor' }` | Keep | asks GitHub once a day for a newer release and shows a badge; sends nothing about your server |
| `UiAccentText` | `'#2b0a1c'` | Change together with `UiAccent` so text stays readable | text colour on the accent |

## Using it

No need to wing it, each tab does one job.

- The title shows the car's brand and name. Under it are the spawn name (`model`) and the handling name, which you can change.
- **Tune**: pick a category, search, or show only what you changed. Changes apply to your car instantly and are read back; a row says so if the game did not apply one. `export only` rows are stored for the XML. **Test drive** (the menu key) hands the controls back with your changes still on; press it again to edit.
- The original values are the ones read from the car the first time you opened the editor on it. **Restore original** and each row's **Reset** put them back. With `RevertOnLeave`, closing the editor or leaving the car restores it.
- **Profiles**: save as new or load. Under **More** you can overwrite, rename (type the new name in the box), duplicate or delete (click twice). Profiles are stored in `profiles.json` with the model and handling name. The file ships with two examples for the Sultan and seven presets for any car.
- **Compare**: put the original, the current values or any profile side by side with another.
- **Colour**: the round button in the header sets your own accent colour.
- **Undo** (Profiles tab) takes back the last overwrite, rename or delete.
- **XML**: paste or choose a `handling.meta` to import every `CHandlingData` item as a profile, or export the current settings or the ticked profiles. Copy the result, or save it to `exports/<name>.meta` on the server.

## Limitations

Straight from the duck's bill, so read these:

- The editor uses `Get/SetVehicleHandlingFloat|Int|Vector(vehicle, "CHandlingData", field)`. These natives affect that one vehicle, run on the client and are not saved, so the changes vanish when the car is respawned. Use Export to make them permanent.
- Not every field name and range has been checked in game. If a field does not exist on your build, the menu shows `NOT applied by game`. Fields marked "may require re-entering" (gears, top speed, ride height, drive bias) may not take effect on a car that has already spawned.
- Live edits happen on the client. The server checks permission before the editor opens and before anything is saved, deleted or exported, but no FiveM script can stop a modified client from calling the handling natives itself.
- No native exposes the handling name, so it defaults to the model name. Override it in `HandlingNames` in `config.lua`, or edit it in the menu header.
- Flags (`strModelFlags` etc.) and `SubHandlingData` (cars, bikes, flying and so on) cannot be edited. Import and export keep them as they are, along with comments inside items. Wrapper elements outside `<HandlingData>` are rebuilt as the standard `CHandlingDataMgr/HandlingData`.
- The server limits how fast one player can send requests (`RateLimit`), and caps what can pile up: `MaxProfiles` profiles, `MaxXmlStorageMB` of preserved XML in them and `MaxExportFiles` export files of up to 2 MB.

## Support

<div align="center">

### 🦆 Did this save you time? Toss the duck a crumb

A tip helps me keep gobbling bugs and hatching features.

<a href="https://ko-fi.com/alexquack"><img src="https://img.shields.io/badge/Ko--fi-support%20me-ff7ac8?style=for-the-badge&logo=kofi&logoColor=white" alt="Support me on Ko-fi"></a>

**This script is free and I don't sell it.** A tip is a voluntary gift, not payment for the script. It gets you nothing in return: no download, extra features, early access or priority support.

</div>

## License

Copyright (C) 2026 Alex Quack (alexspbraz). [GNU GPL version 3](LICENSE): free to use, change and share. If you share it or a changed version, it stays under the GPL, with source and this notice. It comes with no warranty.
