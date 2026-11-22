const { resolvePlantContext, isOrgModeCompatible, getPlantCode, getPlantSqlFilter, runWithPlantContext } = require('../plantContext')

describe('resolvePlantContext', () => {
  const assigned = { plantIds: ['p1', 'p2'], primaryPlantId: 'p2', plantCodes: { p1: 'PL01', p2: 'PL02' } }

  it('uses the explicit plant when assigned', () => {
    const ctx = resolvePlantContext({ ...assigned, requestedPlantId: 'p1' })
    expect(ctx).toMatchObject({ plantId: 'p1', plantCode: 'PL01', allPlants: false, error: null })
  })

  it('rejects an unassigned plant for normal users', () => {
    const ctx = resolvePlantContext({ ...assigned, requestedPlantId: 'p3' })
    expect(ctx.error).toBeTruthy()
    expect(ctx.plantId).toBeNull()
  })

  it('defaults to the primary plant', () => {
    const ctx = resolvePlantContext(assigned)
    expect(ctx.plantId).toBe('p2')
    expect(ctx.plantCode).toBe('PL02')
  })

  it('allows all-plants access only for privileged users', () => {
    expect(resolvePlantContext({ ...assigned, requestedPlantId: 'all' }).error).toBeTruthy()
    const ctx = resolvePlantContext({ ...assigned, allPlants: true, requestedPlantId: 'all' })
    expect(ctx).toMatchObject({ plantId: null, allPlants: true, error: null })
  })

  it('defaults all-plants users without assignments to the all view', () => {
    const ctx = resolvePlantContext({ allPlants: true })
    expect(ctx).toMatchObject({ plantId: null, allPlants: true, error: null })
  })

  it('single-plant mode ignores explicit and all-plant selections', () => {
    const explicit = resolvePlantContext({ ...assigned, requestedPlantId: 'p1', singlePlant: true })
    expect(explicit).toMatchObject({ plantId: 'p2', plantCode: 'PL02', allPlants: false, error: null })

    const all = resolvePlantContext({ ...assigned, allPlants: true, requestedPlantId: 'all', singlePlant: true })
    expect(all).toMatchObject({ plantId: 'p2', plantCode: 'PL02', allPlants: false, error: null })
  })

  it('single-plant mode falls back to the first assigned plant', () => {
    const ctx = resolvePlantContext({
      plantIds: ['p1', 'p2'], plantCodes: { p1: 'PL01' }, singlePlant: true,
    })
    expect(ctx).toMatchObject({ plantId: 'p1', plantCode: 'PL01', allPlants: false, error: null })
  })
})

describe('isOrgModeCompatible', () => {
  const multi = { multiLevelOrg: true }
  const single = { multiLevelOrg: false }

  it('accepts tokens minted under the current mode', () => {
    expect(isOrgModeCompatible({ orgMode: 'multi' }, multi)).toBe(true)
    expect(isOrgModeCompatible({ orgMode: 'single' }, single)).toBe(true)
  })

  it('rejects tokens minted under the other mode', () => {
    expect(isOrgModeCompatible({ orgMode: 'multi' }, single)).toBe(false)
    expect(isOrgModeCompatible({ orgMode: 'single' }, multi)).toBe(false)
  })

  it('accepts legacy tokens only in multi-plant mode', () => {
    expect(isOrgModeCompatible({}, multi)).toBe(true)
    expect(isOrgModeCompatible({}, single)).toBe(false)
  })
})

describe('getPlantSqlFilter', () => {
  it('scopes raw SQL to the active plant', () => {
    const filter = runWithPlantContext({ plantId: 'p1', allPlants: false }, () => getPlantSqlFilter('i.plant_id'))
    expect(filter.clause).toBe(' AND i.plant_id = :plantScopeId')
    expect(filter.replacements).toEqual({ plantScopeId: 'p1' })
  })

  it('does not scope all-plants or background queries', () => {
    expect(runWithPlantContext({ allPlants: true }, () => getPlantSqlFilter())).toEqual({ clause: '', replacements: {} })
    expect(getPlantSqlFilter()).toEqual({ clause: '', replacements: {} })
  })

  it('uses an impossible uuid when no plant is selected', () => {
    const filter = runWithPlantContext({ plantId: null, allPlants: false }, () => getPlantSqlFilter())
    expect(filter.replacements.plantScopeId).toBe('00000000-0000-0000-0000-000000000000')
  })
})

describe('getPlantCode', () => {
  it('returns the normalized active plant code', () => {
    expect(runWithPlantContext({ plantCode: ' main ' }, () => getPlantCode())).toBe('MAIN')
  })

  it('returns null without a concrete plant', () => {
    expect(getPlantCode()).toBeNull()
    expect(runWithPlantContext({ allPlants: true }, () => getPlantCode())).toBeNull()
  })
})
