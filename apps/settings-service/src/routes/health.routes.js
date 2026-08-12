const { Router } = require('express')
const router = Router()

router.get('/', (_req, res) => {
  res.json({ status: 'ok', service: 'settings-service', timestamp: new Date().toISOString() })
})

module.exports = router