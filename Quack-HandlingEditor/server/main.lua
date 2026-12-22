local RES = GetCurrentResourceName()
local FILE = Config.ProfilesFile
local profiles = {} -- id -> profile

local function decode(raw)
    local ok, data = pcall(json.decode, raw)
    return ok and type(data) == 'table' and data or nil
end

local function load()
    local raw = LoadResourceFile(RES, FILE)
    -- the shipped presets, only while there is no profiles file: a file that exists is never replaced
    local data = decode(raw or LoadResourceFile(RES, 'profiles.default.json') or '[]')
    local bad = not data
    if bad then -- a write that was cut off: fall back to the copy made before it
        data = decode(LoadResourceFile(RES, FILE .. '.prev') or '[]')
        if data and #data > 0 then print(('^3[%s] %s is damaged: loaded %s.prev^7'):format(RES, FILE, FILE)) end
    end
    for _, p in ipairs(data or {}) do
        if type(p) == 'table' and type(p.id) == 'string' and type(p.name) == 'string' and type(p.values) == 'table' then
            profiles[p.id] = p
        else bad = true end
    end
    if bad and raw and raw ~= '' then -- keep the original: the next save writes over it
        SaveResourceFile(RES, FILE .. '.bak', raw, -1)
        print(('^1[%s] %s has entries that could not be read. A copy is in %s.bak^7'):format(RES, FILE, FILE))
    end
end
local function persist()
    local list = {}
    for _, p in pairs(profiles) do list[#list + 1] = p end
    table.sort(list, function(a, b) return a.name:lower() < b.name:lower() end)
    local before = LoadResourceFile(RES, FILE)
    if before and decode(before) then SaveResourceFile(RES, FILE .. '.prev', before, -1) end -- never a damaged one
    if not SaveResourceFile(RES, FILE, json.encode(list), -1) then
        print(('^1[%s] could not write %s: changes will be lost at restart^7'):format(RES, FILE))
        return false
    end
    return true
end
load()
print(('[Quack-HandlingEditor] version %s loaded'):format(GetResourceMetadata(RES, 'version', 0)))

local function granted(src, level) return IsPlayerAceAllowed(src, Config.Ace[level]) or Framework.allowed(src, Config.Access[level]) end
local function can(src, level)
    if Config.BypassPermission then return true end
    return granted(src, level) or (level == 'use' and granted(src, 'manage'))
end
if Config.BypassPermission then print('^3[Quack-HandlingEditor] permission check OFF: every player can edit and delete profiles^7') end

local function cleanStr(s, max, pat)
    if type(s) ~= 'string' then return nil end
    s = s:gsub('[%c]', '')
    if not utf8.len(s) then s = s:gsub('[\128-\255]', '?') end -- broken bytes could stop every later save
    local cut = utf8.offset(s, max + 1) -- max characters, never half of one
    if cut then s = s:sub(1, cut - 1) end
    if s == '' or (pat and not s:match(pat)) then return nil end
    return s
end

local function srcTotal(skip)
    local n = 0
    for id, p in pairs(profiles) do
        if id ~= skip then n = n + #(p.src or '') end
    end
    return n
end

-- the profiles as they were before each overwrite, rename or delete, newest last (memory only)
local history = {}
local function remember(before)
    history[#history + 1] = before
    while #history > Config.UndoSteps do table.remove(history, 1) end
end

local function count()
    local n = 0
    for _ in pairs(profiles) do n = n + 1 end
    return n
end

-- the export files written so far. At the limit, ones deleted from disk are forgotten
local function roomForExport(path)
    local raw = GetResourceKvpString('exports')
    local seen = raw and json.decode(raw) or {}
    for _, other in ipairs(seen) do
        if other == path then return true end -- writing over a file adds nothing
    end
    if #seen >= Config.MaxExportFiles then
        local kept = {}
        for _, other in ipairs(seen) do
            if LoadResourceFile(RES, other) then kept[#kept + 1] = other end
        end
        seen = kept
        if #seen >= Config.MaxExportFiles then return false end
    end
    seen[#seen + 1] = path
    SetResourceKvp('exports', json.encode(seen))
    return true
end

local function newId() return ('%x%x'):format(os.time(), math.random(0, 0xffffff)) end

-- Validate untrusted profile from a client. Returns clean profile or nil, err.
function ValidateProfile(p, existing)
    if type(p) ~= 'table' then return nil, 'bad payload' end
    local name = cleanStr(p.name, 64)
    local model = cleanStr(p.model, 64, '^[%w_]+$')
    local hname = cleanStr(p.handlingName, 64, '^[%w_]+$')
    if not name then return nil, 'invalid name' end
    if not model then return nil, 'invalid model' end
    if not hname then return nil, 'invalid handling name' end
    if type(p.values) ~= 'table' then return nil, 'values missing' end
    local values = {}
    for k, v in pairs(p.values) do
        local f = Registry.byKey[k]
        if not f then return nil, Text('unknown field %s', tostring(k)) end
        local nv, err = Registry.validate(f, v)
        if nv == nil then return nil, Text('%s: %s', k, Text(err)) end
        values[k] = nv
    end
    local src
    if p.src ~= nil then
        if type(p.src) ~= 'string' or #p.src > 200000 then return nil, 'src too large' end
        if not utf8.len(p.src) then return nil, 'src is not valid text' end
        src = p.src -- opaque XML text preserved for export; only ever parsed client-side as text, never executed
    end
    return { id = existing and existing.id or newId(), name = name, model = model:lower(), handlingName = hname:upper(), values = values, src = src, updated = os.time() }
end

local handlers = {
    list = function(src)
        local out = {}
        for _, p in pairs(profiles) do out[#out + 1] = p end
        return true, out
    end,
    save = function(src, d)
        if type(d) ~= 'table' then return false, 'bad payload' end
        local existing
        if d.id ~= nil then
            existing = profiles[d.id]
            if type(d.id) ~= 'string' or not existing then return false, 'unknown profile' end
        end
        if not existing and count() >= Config.MaxProfiles then return false, 'profile limit reached' end
        local p, err = ValidateProfile(d, existing)
        if not p then return false, err end
        if p.src and srcTotal(p.id) + #p.src > Config.MaxXmlStorageMB * 1000000 then return false, 'profile storage full: delete some profiles' end
        profiles[p.id] = p
        if not persist() then profiles[p.id] = existing; return false, 'write failed' end
        if existing then remember(existing) end
        return true, p
    end,
    delete = function(src, d)
        if type(d) ~= 'table' or type(d.id) ~= 'string' or not profiles[d.id] then return false, 'unknown profile' end
        local gone = profiles[d.id]
        profiles[d.id] = nil
        if not persist() then profiles[d.id] = gone; return false, 'write failed' end
        remember(gone)
        return true
    end,
    undo = function()
        local p = history[#history]
        if not p then return false, 'nothing to undo' end
        if not profiles[p.id] and count() >= Config.MaxProfiles then return false, 'profile limit reached' end
        if p.src and srcTotal(p.id) + #p.src > Config.MaxXmlStorageMB * 1000000 then return false, 'profile storage full: delete some profiles' end
        local now = profiles[p.id]
        profiles[p.id] = p
        if not persist() then profiles[p.id] = now; return false, 'write failed' end
        history[#history] = nil
        return true, p.name
    end,
    export = function(src, d) -- writes <Config.ExportFolder>/<name>.meta inside the resource folder
        if type(d) ~= 'table' or type(d.xml) ~= 'string' or #d.xml > 2000000 then return false, 'bad payload' end
        local name = cleanStr(d.name, 48, '^[%w_%-]+$')
        if not name then return false, 'invalid file name (letters, digits, _ -)' end
        local path = ('%s/%s.meta'):format(Config.ExportFolder, name)
        if not roomForExport(path) then return false, Text('export limit reached: reuse a name or delete files in %s', Config.ExportFolder) end
        if not SaveResourceFile(RES, path, d.xml, -1) then return false, 'write failed' end
        return true, path
    end,
}
local needs = { list = 'use', save = 'manage', delete = 'manage', export = 'manage', undo = 'manage' }

-- Config.RateLimit, per player
local buckets = {}
local function allow(src, cost)
    local limit = Config.RateLimit
    if not limit then return true end
    local burst, per = limit.burst or 40, limit.perSecond or 10
    cost = math.min(cost, burst) -- a small burst must not shut the heavy requests out for good
    local now = GetGameTimer()
    local b = buckets[src] or { left = burst, at = now }
    buckets[src] = b
    b.left, b.at = math.min(burst, b.left + (now - b.at) * per / 1000), now
    if b.left < cost then return false end
    b.left = b.left - cost
    return true
end
local cost = { list = 5, export = 5 } -- the heavy ones

RegisterNetEvent('he:auth', function()
    local src = source
    if not allow(src, 1) then return end
    TriggerClientEvent('he:authResult', src, { use = can(src, 'use'), manage = can(src, 'manage'), update = Updates and Updates.latest or nil })
end)

RegisterNetEvent('he:rpc', function(id, name, data)
    local src = source
    if type(id) ~= 'number' or type(name) ~= 'string' or not handlers[name] then return end
    local ok, res
    if not allow(src, cost[name] or 1) then
        ok, res = false, 'slow down'
    elseif not can(src, needs[name]) then
        ok, res = false, 'permission denied'
    else
        local s, a, b = pcall(handlers[name], src, data)
        if s then ok, res = a, b else ok, res = false, 'server error' end
    end
    TriggerLatentClientEvent('he:rpcResult', src, 1000000, id, ok, res) -- latent: the profile list can be large
end)
