const { Router } = require('express')
const router = Router()

router.get('/', (_req, res) => {
  res.json({ status: 'ok', service: 'engineering-service', timestamp: new Date().toISOString() })
})

module.exports = router
