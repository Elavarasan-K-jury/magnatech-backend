const { buildMergedSpec, rewriteRefs, prefixKeys, collectTags } = require('../utils/swagger')

describe('rewriteRefs', () => {
  it('should rewrite $ref with prefix', () => {
    const obj = { schema: { $ref: '#/components/schemas/User' } }
    rewriteRefs(obj, 'auth-service')
    expect(obj.schema.$ref).toBe('#/components/schemas/auth-service_User')
  })

  it('should rewrite nested $ref pointers', () => {
    const obj = {
      items: { $ref: '#/components/schemas/Item' },
      properties: {
        user: { $ref: '#/components/schemas/Profile' },
      },
    }
    rewriteRefs(obj, 'file')
    expect(obj.items.$ref).toBe('#/components/schemas/file_Item')
    expect(obj.properties.user.$ref).toBe('#/components/schemas/file_Profile')
  })

  it('should rewrite deeply nested $ref', () => {
    const obj = {
      allOf: [
        { $ref: '#/components/schemas/Base' },
        {
          properties: {
            nested: { $ref: '#/components/schemas/Nested' },
          },
        },
      ],
    }
    rewriteRefs(obj, 'svc')
    expect(obj.allOf[0].$ref).toBe('#/components/schemas/svc_Base')
    expect(obj.allOf[1].properties.nested.$ref).toBe('#/components/schemas/svc_Nested')
  })

  it('should skip non-object values', () => {
    const obj = { type: 'object', description: 'test', nullable: true }
    rewriteRefs(obj, 'auth')
    expect(obj.type).toBe('object')
    expect(obj.description).toBe('test')
    expect(obj.nullable).toBe(true)
  })

  it('should handle null and undefined gracefully', () => {
    expect(() => rewriteRefs(null, 'auth')).not.toThrow()
    expect(() => rewriteRefs(undefined, 'auth')).not.toThrow()
  })

  it('should handle empty object', () => {
    const obj = {}
    rewriteRefs(obj, 'auth')
    expect(obj).toEqual({})
  })

  it('should rewrite $ref in arrays', () => {
    const obj = {
      oneOf: [
        { $ref: '#/components/schemas/TypeA' },
        { $ref: '#/components/schemas/TypeB' },
      ],
    }
    rewriteRefs(obj, 'svc')
    expect(obj.oneOf[0].$ref).toBe('#/components/schemas/svc_TypeA')
    expect(obj.oneOf[1].$ref).toBe('#/components/schemas/svc_TypeB')
  })
})

describe('prefixKeys', () => {
  it('should prefix all keys', () => {
    const result = prefixKeys({ User: { type: 'object' }, Profile: { type: 'object' } }, 'auth-service')
    expect(result).toEqual({
      'auth-service_User': { type: 'object' },
      'auth-service_Profile': { type: 'object' },
    })
  })

  it('should return empty object for null input', () => {
    expect(prefixKeys(null)).toEqual({})
  })

  it('should return empty object for undefined input', () => {
    expect(prefixKeys(undefined)).toEqual({})
  })

  it('should handle empty input object', () => {
    expect(prefixKeys({}, 'auth')).toEqual({})
  })
})

describe('collectTags', () => {
  it('should collect unique tags from all specs', () => {
    const specs = [
      { paths: { '/users': { get: { tags: ['Users'] }, post: { tags: ['Users', 'Admin'] } } } },
      { paths: { '/files': { get: { tags: ['Files'] }, post: { tags: ['Files'] } } } },
    ]
    const result = collectTags(specs)
    expect(result).toEqual(['Users', 'Admin', 'Files'])
  })

  it('should deduplicate tags across specs', () => {
    const specs = [
      { paths: { '/a': { get: { tags: ['Auth', 'Admin'] } } } },
      { paths: { '/b': { get: { tags: ['Auth', 'Files'] } } } },
    ]
    const result = collectTags(specs)
    expect(result).toEqual(['Auth', 'Admin', 'Files'])
  })

  it('should return empty array for specs with no paths', () => {
    const specs = [{ noPaths: true }]
    expect(collectTags(specs)).toEqual([])
  })

  it('should skip operations with no tags', () => {
    const specs = [
      { paths: { '/test': { get: { summary: 'test' } } } },
    ]
    expect(collectTags(specs)).toEqual([])
  })

  it('should skip null/undefined specs gracefully', () => {
    const specs = [null, undefined, { paths: { '/x': { get: { tags: ['X'] } } } }]
    const result = collectTags(specs)
    expect(result).toEqual(['X'])
  })

  it('should handle empty specs array', () => {
    expect(collectTags([])).toEqual([])
  })
})
