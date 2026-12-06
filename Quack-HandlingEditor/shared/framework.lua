-- Optional framework support: jobs and groups that may use the resource, and framework notifications.
-- The framework is looked up when needed, because it may start after this resource.
Framework = {}

local order = { { 'qbox', 'qbx_core' }, { 'qb', 'qb-core' }, { 'esx', 'es_extended' } } -- qbox first: it also answers as qb-core

function Framework.name()
    local want = Config.Framework or 'auto'
    if want ~= 'auto' then return want end
    for _, f in ipairs(order) do
        if GetResourceState(f[2]) == 'started' then return f[1] end
    end
    return 'standalone'
end

-- client: true when the message was handed to ox_lib or the framework
function Framework.notify(text)
    local style = Config.Notifications or 'default'
    if style == 'ox' and GetResourceState('ox_lib') == 'started' then
        TriggerEvent('ox_lib:notify', { description = text })
        return true
    end
    if style ~= 'framework' then return false end
    local name = Framework.name()
    if name == 'esx' then TriggerEvent('esx:showNotification', text)
    elseif name == 'qb' then exports['qb-core']:Notify(text)
    elseif name == 'qbox' then exports.qbx_core:Notify(text)
    else return false end
    return true
end

-- settings missing from a config.lua kept from an older version get these
local function defaults(into, from)
    for k, v in pairs(from) do
        if into[k] == nil then into[k] = v end
    end
end
defaults(Config, {
    Command = 'handling', Key = 'F7', DumpCommand = 'handlingdump', Framework = 'auto', Access = {}, RateLimit = { burst = 40, perSecond = 10 }, BypassPermission = false,
    Notifications = 'default', DriverOnly = true, BlockedClasses = {}, BlockedModels = {}, Limits = {},
    ProfilesFile = 'profiles.json', ExportFolder = 'exports', MaxExportFiles = 100, MaxXmlStorageMB = 10,
    RevertOnLeave = true, HandlingNames = {}, MaxProfiles = 500,
    Ace = { use = 'quackhandling.use', manage = 'quackhandling.manage' },
    UiScale = 1.0, UiSide = 'right', UiAccent = '#ff7ac8', UiAccentText = '#2b0a1c',
})
Config.Messages = Config.Messages or {}
defaults(Config.Messages, {
    noPermission = 'You do not have permission.', noDriver = 'Sit in the driver seat of a vehicle first.',
    noVehicle = 'Sit in a vehicle first.', blocked = 'This vehicle cannot be edited.',
})
