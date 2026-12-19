-- Asks GitHub for the latest release at start and then once a day (Config.UpdateCheck). Server only; one
-- GET to api.github.com with a generic user agent. Nothing about the server or players is sent.
Updates = { latest = nil }

local function settings()
    local s = Config.UpdateCheck
    local repo = type(s.repo) == 'string' and s.repo:match('^[%w%-_%.]+/[%w%-_%.]+$') or nil
    return s.enabled ~= false and repo
end

-- whether version a ("v1.1.0" or "1.1.0") is newer than b: dotted numbers, anything after a - or + ignored
function Updates.newer(a, b)
    local function parts(v)
        local out = {}
        for n in tostring(v):gsub('^v', ''):gsub('[%-+].*$', ''):gmatch('%d+') do out[#out + 1] = tonumber(n) end
        return out
    end
    local x, y = parts(a), parts(b)
    for i = 1, math.max(#x, #y) do
        if (x[i] or 0) ~= (y[i] or 0) then return (x[i] or 0) > (y[i] or 0) end
    end
    return false
end

-- status and body of the GitHub answer. A newer release is kept in Updates.latest, anything else clears it
function Updates.apply(status, body)
    if status ~= 200 or type(body) ~= 'string' then return end
    local ok, data = pcall(json.decode, body)
    if not ok or type(data) ~= 'table' or type(data.tag_name) ~= 'string' then return end
    local current = GetResourceMetadata(GetCurrentResourceName(), 'version', 0) or '0'
    if not Updates.newer(data.tag_name, current) then
        Updates.latest = nil
        return
    end
    local url = type(data.html_url) == 'string' and data.html_url:match('^https://github%.com/') and data.html_url
        or ('https://github.com/' .. tostring(settings()) .. '/releases/latest')
    local version = data.tag_name:gsub('^v', '')
    local first = not Updates.latest or Updates.latest.version ~= version
    Updates.latest = { version = version, current = current, url = url }
    if first then
        TriggerClientEvent('he:update', -1, Updates.latest) -- menus open right now show the badge at once
        print('^3[Quack-HandlingEditor] ' .. Text('Version %s is available (you have %s): %s', version, current, url) .. '^7')
    end
end

if type(CreateThread) == 'function' then
    CreateThread(function()
        Wait(15000) -- the server has other things to do at start
        while true do
            local repo = settings()
            if not repo then return end
            PerformHttpRequest('https://api.github.com/repos/' .. repo .. '/releases/latest', Updates.apply,
                'GET', '', { ['User-Agent'] = 'Quack-HandlingEditor-update-check', Accept = 'application/vnd.github+json' })
            Wait(24 * 3600000)
        end
    end)
end
