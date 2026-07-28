const { sendError } = require('@aerospace/shared-utils')

const validateZod = (schema, source = 'body') => {
  return (req, res, next) => {
    const result = schema.safeParse(req[source])
    if (!result.success) {
      const messages = result.error.issues.map((e) => `${e.path.join('.')}: ${e.message}`).join('; ')
      return sendError(res, messages, 400)
    }
    req[source] = result.data
    next()
  }
}

module.exports = { validateZod }
