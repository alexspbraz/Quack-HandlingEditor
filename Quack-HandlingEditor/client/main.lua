local open, perms, veh = false, nil, nil
local driving = false -- menu stays on screen but the game has the controls
local originals = {}  -- vehicle entity -> { key = originalValue }  (captured once per vehicle)
local originalModel = {}
local pending, rpcId = {}, 0
local CLASS = 'CHandlingData'

local function getNative(t) return t == 'int' and GetVehicleHandlingInt or t == 'vec3' and GetVehicleHandlingVector or GetVehicleHandlingFloat end
local function setNative(t) return t == 'int' and SetVehicleHandlingInt or t == 'vec3' and SetVehicleHandlingVector or SetVehicleHandlingFloat end

local function read(v, f)
    local r = getNative(f.t)(v, CLASS, f.k)
    if f.t == 'vec3' then return { x = r.x, y = r.y, z = r.z } end
    return r
end

local function same(f, a, b)
    if f.t == 'vec3' then return same({ t = 'float' }, a.x, b.x) and same({ t = 'float' }, a.y, b.y) and same({ t = 'float' }, a.z, b.z) end
    return math.abs(a - b) <= 1e-3 * math.max(1, math.abs(a), math.abs(b))
end

-- Applies a validated value to ONLY the tracked vehicle. Returns 'applied' | 'export' | 'failed'.
local function apply(f, value)
    if not f.live then return 'export' end
    local v = value
    if f.t == 'vec3' then v = vector3(value.x + 0.0, value.y + 0.0, value.z + 0.0)
    elseif f.t == 'float' then v = value + 0.0 end -- a Lua integer passed to a float native is misread
    setNative(f.t)(veh, CLASS, f.k, v)
    local got = read(veh, f)
    if same(f, got, value) then return 'applied' end
    print(('[Quack-HandlingEditor] rejected %s: sent %s, game has %s'):format(f.k, json.encode(value), json.encode(got)))
    return 'failed'
end

local function readAll(v)
    local o = {}
    for _, f in ipairs(Registry.fields) do
        if f.live then o[f.k] = read(v, f) end
    end
    return o
end

local function revert()
    if veh and DoesEntityExist(veh) and originals[veh] then
        for k, val in pairs(originals[veh]) do apply(Registry.byKey[k], val) end
    end
end

local function close()
    if not open then return end
    open, driving = false, false
    SetNuiFocus(false, false)
    SendNUIMessage({ type = 'close' })
    if Config.RevertOnLeave then revert() end
    veh = nil
end

local function request(name, data)
    rpcId = rpcId + 1
    local id, p = rpcId, promise.new()
    pending[id] = p
    TriggerLatentServerEvent('he:rpc', 1000000, id, name, data) -- latent: exports can be large
    SetTimeout(8000, function() if pending[id] == p then pending[id] = nil; p:resolve({ false, 'timeout' }) end end)
    return table.unpack(Citizen.Await(p))
end

RegisterNetEvent('he:rpcResult', function(id, ok, res)
    local p = pending[id]
    if p then pending[id] = nil; p:resolve({ ok, res }) end
end)

local function vehicleInfo(v)
    local hash = GetEntityModel(v)
    local name = GetDisplayNameFromVehicleModel(hash)
    -- add-on cars without a display name would otherwise all share one model key
    if name == 'CARNOTFOUND' then
        local ok, arch = pcall(function() return GetEntityArchetypeName(v) end)
        name = ok and arch and arch ~= '' and arch or ('hash_%x'):format(hash & 0xffffffff)
    end
    local model = name:lower()
    local label = GetLabelText(name)
    label = label ~= 'NULL' and label or model
    -- the brand, when the car has one (many add-on cars do not)
    local make = GetMakeNameFromVehicleModel(hash)
    local brand = make and make ~= '' and make ~= 'CARNOTFOUND' and GetLabelText(make) or 'NULL'
    return {
        model = model,
        display = brand ~= 'NULL' and (brand .. ' ' .. label) or label,
        handlingName = (Config.HandlingNames[model] or model):upper(),
    }
end

local function say(text)
    if Config.Notify then return Config.Notify(text) end
    if Framework.notify(text) then return end
    TriggerEvent('chat:addMessage', { args = { 'HandlingEditor', text } })
end

local function blocked(v)
    local class = GetVehicleClass(v)
    for _, c in ipairs(Config.BlockedClasses) do
        if c == class then return true end
    end
    local model = GetEntityModel(v)
    for _, name in ipairs(Config.BlockedModels) do
        if GetHashKey(name) == model then return true end
    end
    return false
end

RegisterNetEvent('he:authResult', function(p)
    perms = p
    if not p.use then
        return say(Message('noPermission'))
    end
    local ped = PlayerPedId()
    local v = GetVehiclePedIsIn(ped, false)
    if v == 0 or (Config.DriverOnly and GetPedInVehicleSeat(v, -1) ~= ped) then
        return say(Message(Config.DriverOnly and 'noDriver' or 'noVehicle'))
    end
    if blocked(v) then return say(Message('blocked')) end
    veh = v
    -- entity handles get reused, so recapture when a different model holds this one
    local hash = GetEntityModel(v)
    if not originals[v] or originalModel[v] ~= hash then originals[v], originalModel[v] = readAll(v), hash end
    open, driving = true, false
    SetNuiFocus(true, true)
    SendNUIMessage({
        -- data only: Registry also holds a function, which JSON cannot encode
        type = 'open', key = Config.Key, registry = { categories = Registry.categories, fields = Registry.fields }, perms = p, vehicle = vehicleInfo(v),
        original = originals[v], current = readAll(v),
        ui = { scale = Config.UiScale, side = Config.UiSide, accent = Config.UiAccent, accentText = Config.UiAccentText },
        version = GetResourceMetadata(GetCurrentResourceName(), 'version', 0), update = p.update,
        messages = Texts, remember = Config.RememberMenu ~= false,
    })
end)

local function toggle()
    if open and driving then
        driving = false
        SetNuiFocus(true, true)
        SendNUIMessage({ type = 'focus' })
    elseif open then close() else TriggerServerEvent('he:auth') end
end
RegisterCommand(Config.Command, toggle, false)
RegisterKeyMapping(Config.Command, Text('Toggle handling editor'), 'keyboard', Config.Key)

RegisterNetEvent('he:update', function(update) SendNUIMessage({ type = 'update', update = update }) end)

-- Diagnostic: print what the game actually holds, to compare with the car's handling.meta.
if Config.DumpCommand then
    RegisterCommand(Config.DumpCommand, function()
        local v = GetVehiclePedIsIn(PlayerPedId(), false)
        if v == 0 then return print('[Quack-HandlingEditor] get in a vehicle first') end
        print('[Quack-HandlingEditor] model ' .. GetDisplayNameFromVehicleModel(GetEntityModel(v)))
        local values = readAll(v)
        for _, f in ipairs(Registry.fields) do
            if f.live then print(('%s = %s'):format(f.k, json.encode(values[f.k]))) end
        end
    end, false)
end

-- Close if the player leaves the vehicle (so edits never silently target a different car).
CreateThread(function()
    while true do
        Wait(open and 500 or 2000)
        if open and (not DoesEntityExist(veh) or GetVehiclePedIsIn(PlayerPedId(), false) ~= veh) then close() end
    end
end)

AddEventHandler('onResourceStop', function(r)
    if r == GetCurrentResourceName() and open then close() end
end)

-- NUI callbacks. All payloads are untrusted: validated against the registry.
RegisterNUICallback('drive', function(_, cb)
    if open then driving = true; SetNuiFocus(false, false) end
    cb({})
end)

RegisterNUICallback('close', function(_, cb) close(); cb({}) end)

RegisterNUICallback('apply', function(d, cb)
    local res = {}
    if open and veh and type(d) == 'table' and type(d.values) == 'table' then
        for k, v in pairs(d.values) do
            local f = Registry.byKey[k]
            local nv = f and Registry.validate(f, v)
            local stock = f and originals[veh] and originals[veh][k]
            if nv == nil and stock ~= nil and type(v) == type(stock) and same(f, stock, v) then nv = stock end -- Reset to the car's own value
            if nv == nil then print(('[Quack-HandlingEditor] rejected %s: %s outside allowed range'):format(tostring(k), json.encode(v))) end
            res[k] = nv ~= nil and apply(f, nv) or 'failed'
        end
    end
    cb(res)
end)

RegisterNUICallback('restore', function(_, cb)
    revert()
    cb({ current = veh and readAll(veh) or {} })
end)

RegisterNUICallback('rpc', function(d, cb)
    if type(d) ~= 'table' or type(d.name) ~= 'string' then return cb({ ok = false, res = 'bad request' }) end
    local ok, res = request(d.name, d.data)
    cb({ ok = ok, res = res })
end)
