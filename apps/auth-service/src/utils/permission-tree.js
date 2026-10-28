const { Permission } = require('../models')

const TTL_MS = 60_000

let tree = null
let treeAt = 0

async function loadTree() {
  try {
    const headlines = await Permission.findAll({
      attributes: ['id', 'slug'],
      where: { scope: 'headline', isActive: true },
      include: [{ association: 'children', attributes: ['id', 'slug', 'isActive'] }],
    })

    const next = { byHeadlineSlug: {}, childToHeadline: {}, headlineIdToSlug: {} }
    for (const h of headlines) {
      const children = (h.children || []).filter((c) => c.isActive !== false)
      next.byHeadlineSlug[h.slug] = children.map((c) => c.slug)
      next.headlineIdToSlug[h.id] = h.slug
      for (const c of children) next.childToHeadline[c.slug] = h.slug
    }
    return next
  } catch (err) {
    console.error('[permission-tree] failed to load headline tree:', err?.message)
    return { byHeadlineSlug: {}, childToHeadline: {}, headlineIdToSlug: {} }
  }
}

async function getTree() {
  if (tree && Date.now() - treeAt < TTL_MS) return tree
  tree = await loadTree()
  treeAt = Date.now()
  return tree
}

async function expandSlugs(slugs) {
  if (!Array.isArray(slugs) || slugs.length === 0) return slugs
  const t = await getTree()
  if (Object.keys(t.byHeadlineSlug).length === 0) return slugs

  const out = new Set(slugs)
  for (const slug of slugs) {
    const children = t.byHeadlineSlug[slug]
    if (children) for (const child of children) out.add(child)
  }
  return [...out]
}

async function getHeadlineSlugFor(childSlug) {
  const t = await getTree()
  return t.childToHeadline[childSlug] || null
}

async function getChildrenOf(headlineSlug) {
  const t = await getTree()
  return t.byHeadlineSlug[headlineSlug] || []
}

function invalidatePermissionTree() {
  tree = null
  treeAt = 0
}

module.exports = { expandSlugs, getHeadlineSlugFor, getChildrenOf, invalidatePermissionTree }
