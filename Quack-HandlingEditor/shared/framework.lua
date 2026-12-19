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
    Locale = 'en', RememberMenu = true, UndoSteps = 5,
})
Config.UpdateCheck = type(Config.UpdateCheck) == 'table' and Config.UpdateCheck or {}
defaults(Config.UpdateCheck, { enabled = true, repo = 'alexspbraz/Quack-HandlingEditor' })
Config.Messages = type(Config.Messages) == 'table' and Config.Messages or {}

-- Every text is keyed by its English wording. Config.Locale picks locales/<name>.lua ('en' is built in)
-- and a line in Config.Messages wins over the file.
Texts = {}
local function loadLocale()
    local name = Config.Locale
    if type(name) == 'string' and name ~= '' and name ~= 'en' then
        local file = 'locales/' .. name .. '.lua'
        local code = name:match('^[%w_%-]+$') and LoadResourceFile(GetCurrentResourceName(), file)
        local chunk = code and load(code, file, 't', {})
        local ok, list = pcall(chunk or error)
        if ok and type(list) == 'table' then Texts = list
        else print('[Quack-HandlingEditor] ' .. file .. ' not found or not readable: English is used') end
    end
    for k, v in pairs(Config.Messages) do Texts[k] = v end
end
loadLocale()

function Text(text, ...)
    local custom = Texts[text]
    if type(custom) == 'string' then
        local ok, out = pcall(string.format, custom, ...)
        if ok then return out end
    end
    return string.format(text, ...)
end

-- the four in-game messages older config.lua files set by name: a wording of your own is kept, the shipped
-- English follows the language
local named = {
    noPermission = 'You do not have permission.', noDriver = 'Sit in the driver seat of a vehicle first.',
    noVehicle = 'Sit in a vehicle first.', blocked = 'This vehicle cannot be edited.',
}
function Message(key)
    local own = Config.Messages[key]
    if type(own) == 'string' and own ~= named[key] then return own end
    return Text(named[key])
end
