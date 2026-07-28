const { sendError } = require('@aerospace/shared-utils')

const validateZod = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body)
  if (!result.success) {
    const messages = result.error.issues.map((e) => `${e.path.join('.')}: ${e.message}`).join(', ')
    return sendError(res, messages, 400)
  }
  req.body = result.data
  next()
}

module.exports = { validateZod }
