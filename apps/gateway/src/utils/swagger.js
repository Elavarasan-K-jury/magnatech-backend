const axios = require('axios')

function prefixKeys(obj, prefix) {
  if (!obj) return {}
  const result = {}
  for (const [key, value] of Object.entries(obj)) {
    result[`${prefix}_${key}`] = value
  }
  return result
}

function collectTags(specs) {
  const seen = new Set()
  const tags = []
  for (const spec of specs) {
    if (!spec || !spec.paths) continue
    for (const pathItem of Object.values(spec.paths)) {
      for (const method of ['get', 'post', 'put', 'patch', 'delete']) {
        const op = pathItem[method]
        if (op && op.tags) {
          for (const t of op.tags) {
            if (!seen.has(t)) {
              seen.add(t)
              tags.push(t)
            }
          }
        }
      }
    }
  }
  return tags
}

function rewriteRefs(obj, prefix) {
  if (!obj || typeof obj !== 'object') return
  for (const key of Object.keys(obj)) {
    if (key === '$ref' && typeof obj[key] === 'string') {
      const parts = obj[key].split('/')
      const schemaName = parts[parts.length - 1]
      parts[parts.length - 1] = `${prefix}_${schemaName}`
      obj[key] = parts.join('/')
    } else if (typeof obj[key] === 'object') {
      rewriteRefs(obj[key], prefix)
    }
  }
}

async function buildMergedSpec(services, gatewayPort) {
  const results = await Promise.allSettled(
    services.map(s =>
      axios.get(`http://localhost:${s.port}/api-docs.json`, { timeout: 3000 })
        .then(res => ({ name: s.name, spec: res.data }))
        .catch(err => {
          console.warn(`[gateway] Failed to fetch spec from ${s.name} (port ${s.port}): ${err.message}`)
          return { name: s.name, spec: null }
        })
    )
  )

  const specs = results.map(r => (r.value || r).spec).filter(Boolean)

  const merged = {
    openapi: '3.0.0',
    info: {
      title: 'Aerospace ERP API Gateway',
      version: '1.0.0',
      description: 'Unified API gateway combining all microservice endpoints.',
    },
    servers: [{ url: `http://localhost:${gatewayPort}`, description: 'Gateway' }],
    tags: collectTags(specs).map(name => ({ name, description: `${name} endpoints` })),
    paths: {},
    components: {
      securitySchemes: {
        bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      },
      schemas: {},
    },
  }

  for (const result of results) {
    const { name, spec } = result.value || result
    if (!spec || !spec.paths) continue

    for (const [path, pathItem] of Object.entries(spec.paths)) {
      const prefixed = `/api/v1${path.startsWith('/') ? '' : '/'}${path}`
      const itemCopy = JSON.parse(JSON.stringify(pathItem))
      rewriteRefs(itemCopy, name)
      if (!merged.paths[prefixed]) {
        merged.paths[prefixed] = {}
      }
      Object.assign(merged.paths[prefixed], itemCopy)
    }

    if (spec.components && spec.components.schemas) {
      Object.assign(merged.components.schemas, prefixKeys(spec.components.schemas, name))
    }
  }

  return merged
}

module.exports = { buildMergedSpec, rewriteRefs, prefixKeys, collectTags }
