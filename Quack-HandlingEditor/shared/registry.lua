-- Handling parameter registry (shared by client, server validation, and sent to the NUI).
-- k=handling.meta tag/native field  t=float|int|vec3  live=editable at runtime via natives
-- recreate: nil | 'maybe' (community reports the change may not take effect until the vehicle is re-entered/respawned)
-- Defaults are NOT hardcoded: they are read from the actual vehicle (its real handling) when the editor opens.
-- Natives: Get/SetVehicleHandlingFloat|Int|Vector(vehicle, 'CHandlingData', field). Verified at runtime by read-back.

local function F(k, cat, min, max, step, unit, d, o)
    local r = { k = k, cat = cat, t = 'float', min = min, max = max, step = step, unit = unit, d = d, live = true }
    for a, b in pairs(o or {}) do r[a] = b end
    return r
end

Registry = {
    categories = {
        { id = 'body', label = 'Mass & Body' },
        { id = 'engine', label = 'Engine & Drivetrain' },
        { id = 'brakes', label = 'Brakes & Steering' },
        { id = 'traction', label = 'Traction' },
        { id = 'susp', label = 'Suspension' },
        { id = 'damage', label = 'Damage' },
        { id = 'fuel', label = 'Fuel & Oil' },
        { id = 'misc', label = 'Misc' },
    },
    fields = {
        F('fMass', 'body', 1, 50000, 10, 'kg', 'Vehicle mass.'),
        F('fInitialDragCoeff', 'body', 0, 120, 0.1, '', 'Air drag coefficient. Higher = lower top speed, more stability.'),
        F('fPercentSubmerged', 'body', 1, 100, 1, '%', 'Percent of the body submerged before the vehicle floats/sinks.'),
        { k = 'vecCentreOfMassOffset', cat = 'body', t = 'vec3', min = -2, max = 2, step = 0.01, unit = 'm', live = true, d = 'Centre of mass offset (x right, y forward, z up).' },
        { k = 'vecInertiaMultiplier', cat = 'body', t = 'vec3', min = 0, max = 10, step = 0.01, unit = 'x', live = true, d = 'Rotational inertia multiplier per axis.' },

        F('fDriveBiasFront', 'engine', 0, 1, 0.01, '', 'Drive split. 0 = RWD, 1 = FWD, 0.5 = AWD.', { recreate = 'maybe' }),
        { k = 'nInitialDriveGears', cat = 'engine', t = 'int', min = 1, max = 10, step = 1, unit = 'gears', live = true, recreate = 'maybe', d = 'Number of forward gears.' },
        F('fInitialDriveForce', 'engine', 0, 5, 0.005, '', 'Engine force multiplier (acceleration).'),
        F('fDriveInertia', 'engine', 0.01, 5, 0.01, '', 'Engine rev-up speed. Higher = quicker revs.'),
        F('fClutchChangeRateScaleUpShift', 'engine', 0.1, 20, 0.1, '', 'Upshift speed multiplier.'),
        F('fClutchChangeRateScaleDownShift', 'engine', 0.1, 20, 0.1, '', 'Downshift speed multiplier.'),
        F('fInitialDriveMaxFlatVel', 'engine', 10, 500, 1, 'km/h-ish', 'Top speed (handling units; ~ in-game top speed in km/h before drag).', { recreate = 'maybe' }),

        F('fBrakeForce', 'brakes', 0, 5, 0.01, '', 'Braking force multiplier.'),
        F('fBrakeBiasFront', 'brakes', 0, 1, 0.01, '', 'Brake distribution. 0 = rear only, 1 = front only.'),
        F('fHandBrakeForce', 'brakes', 0, 5, 0.01, '', 'Handbrake force multiplier.'),
        F('fSteeringLock', 'brakes', 10, 90, 0.5, 'deg', 'Maximum steering angle.'),

        F('fTractionCurveMax', 'traction', 0.1, 5, 0.01, '', 'Peak cornering grip. Do not set 0 (game substitutes a huge value).'),
        F('fTractionCurveMin', 'traction', 0.1, 5, 0.01, '', 'Grip when sliding. Keep below max.'),
        F('fTractionCurveLateral', 'traction', 0, 60, 0.1, 'deg', 'Slip angle at which lateral grip peaks.'),
        F('fTractionSpringDeltaMax', 'traction', 0, 1, 0.01, 'm', 'Max distance the car can be displaced by traction forces.'),
        F('fLowSpeedTractionLossMult', 'traction', 0, 5, 0.05, '', 'Traction loss at low speed (burnouts). Higher = more wheelspin.'),
        F('fCamberStiffnesss', 'traction', -5, 5, 0.01, '', 'Camber stiffness. (sic: Rockstar spells it with three s.)'),
        F('fTractionBiasFront', 'traction', 0, 1, 0.01, '', 'Grip distribution front/rear. 0.5 = even.'),
        F('fTractionLossMult', 'traction', 0, 5, 0.05, '', 'Traction loss on rough surfaces / when sliding.'),

        F('fSuspensionForce', 'susp', 0.1, 10, 0.05, '', 'Spring strength (1 / force = lower limit distance).'),
        F('fSuspensionCompDamp', 'susp', 0, 5, 0.01, '', 'Compression damping.'),
        F('fSuspensionReboundDamp', 'susp', 0, 5, 0.01, '', 'Rebound damping.'),
        F('fSuspensionUpperLimit', 'susp', -0.5, 0.5, 0.005, 'm', 'Max upward wheel travel.'),
        F('fSuspensionLowerLimit', 'susp', -0.5, 0.5, 0.005, 'm', 'Max downward wheel travel.'),
        F('fSuspensionRaise', 'susp', -0.5, 0.5, 0.005, 'm', 'Ride height adjustment.', { recreate = 'maybe' }),
        F('fSuspensionBiasFront', 'susp', 0, 1, 0.01, '', 'Spring/damping split front vs rear.'),
        F('fAntiRollBarForce', 'susp', 0, 5, 0.01, '', 'Anti-roll bar stiffness.'),
        F('fAntiRollBarBiasFront', 'susp', 0, 1, 0.01, '', 'Anti-roll bar front/rear split.'),
        F('fRollCentreHeightFront', 'susp', -1, 1, 0.005, 'm', 'Front roll centre height.'),
        F('fRollCentreHeightRear', 'susp', -1, 1, 0.005, 'm', 'Rear roll centre height.'),

        F('fCollisionDamageMult', 'damage', 0, 10, 0.05, 'x', 'Collision damage multiplier.'),
        F('fWeaponDamageMult', 'damage', 0, 10, 0.05, 'x', 'Weapon damage multiplier.'),
        F('fDeformationDamageMult', 'damage', 0, 10, 0.05, 'x', 'Body deformation multiplier.'),
        F('fEngineDamageMult', 'damage', 0, 10, 0.05, 'x', 'Engine damage multiplier.'),

        F('fPetrolTankVolume', 'fuel', 0, 1000, 1, 'L', 'Fuel tank capacity (leak rate scale).'),
        F('fOilVolume', 'fuel', 0, 100, 0.5, 'L', 'Oil capacity.'),

        -- Export-only: no runtime effect on physics, so it is written to XML only.
        { k = 'nMonetaryValue', cat = 'misc', t = 'int', min = 0, max = 100000000, step = 100, unit = '$', live = false, d = 'Insurance/monetary value. Not a physics value; export-only.' },
    },
}

Registry.byKey = {}
for _, f in ipairs(Registry.fields) do Registry.byKey[f.k] = f end

-- Validate one value against its registry entry. Returns normalized value or nil, err.
function Registry.validate(f, v)
    local function num(x)
        if type(x) ~= 'number' or x ~= x or x == math.huge or x == -math.huge then return nil end
        if x < f.min or x > f.max then return nil end
        return x
    end
    if f.t == 'vec3' then
        if type(v) ~= 'table' then return nil, 'vec3 expected' end
        local o = {}
        for _, a in ipairs({ 'x', 'y', 'z' }) do
            o[a] = num(v[a])
            if o[a] == nil then return nil, 'out of range' end
        end
        return o
    end
    local n = num(v)
    if n == nil then return nil, 'out of range' end
    if f.t == 'int' then n = math.floor(n + 0.5) end
    return n
end

-- Config.Limits only tightens: the built-in range stays the outer bound
for k, limit in pairs(Config and Config.Limits or {}) do
    local f = Registry.byKey[k]
    if f then
        local low, high = math.max(f.min, limit.min or f.min), math.min(f.max, limit.max or f.max)
        if low <= high then f.min, f.max = low, high
        else print(('[Quack-HandlingEditor] Config.Limits.%s leaves no allowed value, ignored'):format(k)) end
    else
        print(('[Quack-HandlingEditor] Config.Limits: unknown value %s'):format(tostring(k)))
    end
end
