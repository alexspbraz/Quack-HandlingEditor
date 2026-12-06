-- Jobs and groups from the framework. Server only; uses Framework.name() from shared/framework.lua.

-- server: job name, job grade, ESX group
local function character(src, name)
    if name == 'esx' then
        local p = exports['es_extended']:getSharedObject().GetPlayerFromId(src)
        if p then return p.job and p.job.name, p.job and p.job.grade, p.getGroup() end
    elseif name == 'qb' or name == 'qbox' then
        local p
        if name == 'qbox' then p = exports.qbx_core:GetPlayer(src)
        else p = exports['qb-core']:GetCoreObject().Functions.GetPlayer(src) end
        local job = p and p.PlayerData.job
        if job then return job.name, job.grade and job.grade.level end
    end
end

-- server: access = { jobs = { police = 0 }, groups = { 'admin' } }. Any error means "no".
-- ESX groups are the player's group; elsewhere a group is an ace permission of that name.
function Framework.allowed(src, access)
    if not access then return false end
    local jobs, groups = access.jobs or {}, access.groups or {}
    if not next(jobs) and not next(groups) then return false end
    local name = Framework.name()
    local ok, job, grade, group = pcall(character, src, name)
    if not ok then
        print(('^3[%s] could not read the %s player: %s^7'):format(GetCurrentResourceName(), name, tostring(job)))
        job, grade, group = nil, nil, nil
    end
    for _, g in ipairs(groups) do
        if (name == 'esx' and group == g) or (name ~= 'esx' and IsPlayerAceAllowed(src, g)) then return true end
    end
    local least = job and jobs[job]
    return least ~= nil and least ~= false and (tonumber(grade) or 0) >= least
end
