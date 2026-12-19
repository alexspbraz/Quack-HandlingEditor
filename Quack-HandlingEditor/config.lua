Config = {
    -- Every option has a line like "[default: x] advice". "Keep" means leave it unless you have a reason.
    -- opening the editor ----------------------------------------------------
    -- [default: 'handling'] Optional. Renaming resets players' key bindings.
    Command = 'handling',         -- chat command. Players' key bindings are saved under this name: renaming resets them
    -- [default: 'F7'] Optional. Change if another resource uses F7.
    Key = 'F7',                   -- default keybind (players can rebind in Settings > Key Bindings > FiveM)
    -- [default: 'handlingdump'] Set false on a live server if you do not use it.
    DumpCommand = 'handlingdump', -- prints the car's current values to F8; false = no such command

    -- who may use it --------------------------------------------------------
    -- [default: quackhandling.use / .manage] Keep. If you change them, change your add_ace lines too.
    Ace = {
        use = 'quackhandling.use',        -- open editor, live-edit own vehicle, list profiles
        manage = 'quackhandling.manage',  -- save/delete profiles, write export files (implies use)
    },
    -- 'auto' finds qbx_core, qb-core or es_extended; or force 'qbox', 'qb', 'esx', 'standalone'
    -- [default: 'auto'] Keep. Force one only if detection picks wrong.
    Framework = 'auto',
    -- allowed IN ADDITION to the aces. jobs: name = lowest grade. groups: ESX player group, or on
    -- QBCore / Qbox / standalone an ace permission of that name
    -- [default: empty] Set if mechanics or staff should get in by job or group.
    Access = {
        use = { jobs = {}, groups = {} },     -- e.g. jobs = { mechanic = 0 }
        manage = { jobs = {}, groups = {} },  -- e.g. groups = { 'admin' }
    },
    -- [default: false] Keep false. true only on a private test server.
    BypassPermission = false,     -- true = EVERY player may edit, save and delete. Test servers only
    -- how fast one player may send requests: 'burst' at once, then 'perSecond' (listing and
    -- exporting count as five). false = no limit
    -- [default: { burst = 40, perSecond = 10 }] Keep. false only on a test server.
    RateLimit = { burst = 40, perSecond = 10 },

    -- which vehicles --------------------------------------------------------
    -- [default: true] Keep.
    DriverOnly = true,            -- must be in the driver seat
    -- [default: empty] Set if some vehicle classes must not be tuned.
    BlockedClasses = {},          -- vehicle class numbers, e.g. { 15, 16, 18 } = helicopters, planes, emergency
    -- [default: empty] Set for particular cars, such as police.
    BlockedModels = {},           -- spawn names, e.g. { 'police', 'rhino' }
    -- [default: true] Keep on a live server. false keeps changes after leaving, for testing.
    RevertOnLeave = true,         -- restore original handling when the editor closes / you leave the vehicle
    -- handling name is not readable via any known native; default = model name uppercased.
    -- Override per model here if your handlingId differs from the model name.
    -- [default: empty] Add a car only if its handlingId differs from its model name.
    HandlingNames = { -- [model] = 'HANDLINGID'
    },
    -- narrow the allowed range of a value (sliders and checks). It can only tighten the built-in range
    -- [default: empty] Set to stop extreme values.
    Limits = {},                  -- { fInitialDriveForce = { max = 0.6 }, fMass = { min = 500, max = 10000 } }

    -- saving ----------------------------------------------------------------
    -- [default: 500] Keep.
    MaxProfiles = 500,
    -- [default: 'profiles.json'] Keep. If you change it, rename the file too.
    ProfilesFile = 'profiles.json',  -- in the resource folder; rename the file too if you change this
    -- [default: 'exports'] Keep. The folder must already exist.
    ExportFolder = 'exports',        -- the folder must already exist inside the resource folder
    -- [default: 100] Keep. Delete old files instead of raising it.
    MaxExportFiles = 100,            -- different .meta names; writing over one, or deleting files, is free
    -- [default: 10] Keep. Raise only for very large imports.
    MaxXmlStorageMB = 10,            -- original XML kept inside imported profiles, all together

    -- messages --------------------------------------------------------------
    -- [default: 'default'] Optional. Match what your server uses.
    Notifications = 'default',    -- 'default' (chat), 'framework' (ESX / QBCore / Qbox), 'ox' (ox_lib)
    -- [default: not set] Set only for your own notification system.
    -- Notify = function(text) exports.myNotify:send(text) end,  -- your own system; replaces the above
    -- the name of a file in the locales folder, without .lua ('pt-pt' is included). locales/en.lua lists
    -- every text: copy it to add a language
    -- [default: 'en'] Set to change language.
    Locale = 'en',
    -- single texts worded your way, on top of the language file: { ['Saved'] = 'Stored' }. The keys
    -- noPermission, noDriver, noVehicle and blocked set the four in-game messages
    -- [default: empty] Leave empty unless one text needs a different wording.
    Messages = {},

    -- updates ---------------------------------------------------------------
    -- at start and then once a day the server asks GitHub for the latest release and shows a badge when it
    -- is newer. Nothing about your server or players is sent
    -- [default: on] Keep. enabled = false turns it off; change repo for your own fork.
    UpdateCheck = { enabled = true, repo = 'alexspbraz/Quack-HandlingEditor' },

    -- menu ------------------------------------------------------------------
    -- [default: true] Keep. The menu reopens on the same tab with the same filters.
    RememberMenu = true,
    -- [default: 5] Keep. Overwrites, renames and deletes that Undo can take back. 0 = off.
    UndoSteps = 5,
    -- [default: 1.0] Optional. 0.9 to 1.2 suits most screens.
    UiScale = 1.0,                -- 0.9 smaller, 1.2 bigger
    -- [default: 'right'] Optional.
    UiSide = 'right',             -- 'right' or 'left'
    -- [default: '#ff7ac8'] Optional.
    UiAccent = '#ff7ac8',         -- accent colour, #rrggbb. Each player can pick another in the menu
    -- [default: '#2b0a1c'] Change together with UiAccent so text stays readable.
    UiAccentText = '#2b0a1c',     -- text on top of the accent colour
}
