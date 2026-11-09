const { authService } = require('../services')
const { sendSuccess } = require('@aerospace/shared-utils')

function meta(req) {
  return {
    ip: req.ip || req.connection?.remoteAddress || null,
    userAgent: req.headers['user-agent'] || null,
  }
}

class AuthController {
  async register(req, res, next) {
    try {
      const result = await authService.register(req.body, meta(req))
      sendSuccess(res, result, 'Registration successful', 201)
    } catch (error) { next(error) }
  }

  async login(req, res, next) {
    try {
      const { email, password } = req.body
      const result = await authService.login(email, password, meta(req))
      sendSuccess(res, result, 'Login successful')
    } catch (error) { next(error) }
  }

  async otpSend(req, res, next) {
    try {
      await authService.sendOtp(req.body.email)
      sendSuccess(res, null, 'OTP sent successfully')
    } catch (error) { next(error) }
  }

  async otpLogin(req, res, next) {
    try {
      const { email, otp } = req.body
      const result = await authService.otpLogin(email, otp, meta(req))
      sendSuccess(res, result, 'OTP login successful')
    } catch (error) { next(error) }
  }

  async changePassword(req, res, next) {
    try {
      const result = await authService.changePassword(req.body.changeToken, req.body.newPassword)
      sendSuccess(res, result, 'Password changed successfully')
    } catch (error) { next(error) }
  }

  async refreshToken(req, res, next) {
    try {
      const { refreshToken } = req.body
      const result = await authService.refreshAccessToken(refreshToken)
      sendSuccess(res, result, 'Token refreshed successfully')
    } catch (error) { next(error) }
  }

  async me(req, res, next) {
    try {
      const profile = await authService.getProfile(req.user.id)
      const permissions = await authService.getUserPermissions(req.user.id)
      sendSuccess(res, { ...profile, permissions })
    } catch (error) { next(error) }
  }

  async updateMe(req, res, next) {
    try {
      const profile = await authService.updateProfile(req.user.id, req.body)
      sendSuccess(res, profile, 'Profile updated')
    } catch (error) { next(error) }
  }

  async logout(req, res, next) {
    try {
      const result = await authService.logout(req.user.id, req.user.sid, req.body?.refreshToken, meta(req))
      sendSuccess(res, result, 'Logged out successfully')
    } catch (error) { next(error) }
  }

  async getLoginLogs(req, res, next) {
    try {
      const { date, departmentId, search, limit } = req.query
      const logs = await authService.getLoginLogs({ date, departmentId, search, limit })
      sendSuccess(res, logs)
    } catch (error) { next(error) }
  }

  async getTodayBirthdays(req, res, next) {
    try {
      const birthdays = await authService.getTodayBirthdays()
      sendSuccess(res, birthdays)
    } catch (error) { next(error) }
  }

  async getAbsentToday(req, res, next) {
    try {
      const absent = await authService.getAbsentToday()
      sendSuccess(res, absent)
    } catch (error) { next(error) }
  }

  async getLoggedInToday(req, res, next) {
    try {
      const loggedIn = await authService.getLoggedInToday()
      sendSuccess(res, loggedIn)
    } catch (error) { next(error) }
  }
}

module.exports = { AuthController, authController: new AuthController() }
