const { Router } = require('express')
const authRoutes = require('./auth.routes')
const healthRoutes = require('./health.routes')
const roleRoutes = require('./role.routes')
const permissionRoutes = require('./permission.routes')
const departmentRoutes = require('./department.routes')
const userRoutes = require('./user.routes')
const adminRoutes = require('./admin.routes')
const ipWhitelistRoutes = require('./ip-whitelist.routes')
const performanceRoutes = require('./performance.routes')

const router = Router()

router.use('/auth', authRoutes)
router.use('/health', healthRoutes)
router.use('/roles', roleRoutes)
router.use('/permissions', permissionRoutes)
router.use('/departments', departmentRoutes)
router.use('/users', userRoutes)
router.use('/admin', adminRoutes)
router.use('/security', ipWhitelistRoutes)
router.use('/performance', performanceRoutes)

module.exports = router
