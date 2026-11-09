const { Router } = require('express')
const { authController } = require('../controllers')
const { authenticate, validateZod, requirePermission } = require('../middleware')
const { RegisterInput, LoginInput, OtpSendInput, OtpVerifyInput, RefreshTokenInput, UpdateProfileInput, ChangePasswordInput } = require('../schemas')

const router = Router()

router.post('/register', validateZod(RegisterInput), authController.register)
router.post('/login', validateZod(LoginInput), authController.login)
router.post('/otp-send', validateZod(OtpSendInput), authController.otpSend)
router.post('/otp-login', validateZod(OtpVerifyInput), authController.otpLogin)
router.post('/change-password', validateZod(ChangePasswordInput), authController.changePassword)
router.post('/refresh-token', validateZod(RefreshTokenInput), authController.refreshToken)
router.get('/me', authenticate, authController.me)
router.put('/me', authenticate, validateZod(UpdateProfileInput), authController.updateMe)
router.post('/logout', authenticate, authController.logout)
router.get('/login-logs', authenticate, requirePermission('AUDIT_LOGS_VIEW'), authController.getLoginLogs)
router.get('/today-birthdays', authenticate, authController.getTodayBirthdays)
router.get('/absent-today', authenticate, authController.getAbsentToday)
router.get('/logged-in-today', authenticate, authController.getLoggedInToday)

module.exports = router
