const { hashPassword, verifyPassword, signToken, verifyToken, AppError, NotFoundError } = require('@aerospace/shared-utils')
const { config } = require('../config')
const { User, RolePermission, Permission, LoginLog, UserPermission } = require('../models')
const { Op } = require('sequelize')

class AuthService {
  async _enrichUser(user) {
    const profile = await User.findByPk(user.id, {
      include: [
        { association: 'department', attributes: ['id', 'name', 'slug'] },
        { association: 'role', attributes: ['id', 'name', 'slug'] },
      ],
    })
    if (!profile) throw new NotFoundError('User')
    const permissions = await this.getUserPermissions(user.id)
    return { ...this.sanitizeUser(profile), permissions, department: profile.department, role: profile.role }
  }

  async _logLogin(userId, email, method, meta = {}) {
    await LoginLog.create({
      userId,
      email,
      loginMethod: method,
      ipAddress: meta.ip || null,
      userAgent: meta.userAgent || null,
      success: true,
    })
  }

  async register(data, meta = {}) {
    const existing = await User.findOne({ where: { email: data.email } })
    if (existing) throw new AppError(409, 'Email already registered')

    const passwordHash = await hashPassword(data.password)
    let user = await User.create({ ...data, passwordHash })
    user = await User.findByPk(user.id, {
      include: [{ association: 'role', attributes: ['slug'] }],
    })
    await user.update({ lastLoginAt: new Date() })
    const tokens = await this.generateTokensWithPerms(user)
    const enriched = await this._enrichUser(user)
    await this._logLogin(user.id, user.email, 'register', meta)

    return { user: enriched, ...tokens }
  }

  async login(email, password, meta = {}) {
    const user = await User.findOne({
      where: { email },
      include: [{ association: 'role', attributes: ['slug'] }],
    })
    if (!user) {
      throw new AppError(401, 'Invalid email or password')
    }
    if (!user.isActive) throw new AppError(403, 'Account is deactivated')

    const valid = await verifyPassword(password, user.passwordHash)
    if (!valid) throw new AppError(401, 'Invalid email or password')

    await user.update({ lastLoginAt: new Date() })
    const tokens = await this.generateTokensWithPerms(user)
    const enriched = await this._enrichUser(user)
    await this._logLogin(user.id, user.email, 'password', meta)

    return { user: enriched, ...tokens }
  }

  async refreshAccessToken(refreshToken) {
    let decoded
    try {
      decoded = verifyToken(refreshToken, config.jwt.secret)
    } catch {
      throw new AppError(401, 'Invalid or expired refresh token')
    }

    if (decoded.type !== 'refresh') {
      throw new AppError(401, 'Invalid token type')
    }

    const user = await User.findByPk(decoded.id)
    if (!user || !user.isActive) {
      throw new AppError(401, 'User not found or inactive')
    }

    const profile = await User.findByPk(user.id, {
      include: [
        { association: 'department', attributes: ['id', 'name', 'slug'] },
        { association: 'role', attributes: ['id', 'name', 'slug'] },
      ],
    })

    const permissions = await this.getUserPermissions(user.id)
    const accessToken = signToken(
      { id: user.id, email: user.email, roleId: user.roleId, roleSlug: profile?.role?.slug || '', departmentId: user.departmentId, permissions, type: 'access' },
      config.jwt.secret,
      config.jwt.accessExpiresIn
    )

    return { accessToken }
  }

  async logout(userId, meta = {}) {
    const lastLog = await LoginLog.findOne({
      where: { userId, logoutAt: null },
      order: [['createdAt', 'DESC']],
    })
    if (lastLog) {
      await lastLog.update({ logoutAt: new Date() })
    }
    return { success: true }
  }

  async getLoginLogs({ date, departmentId, search, limit: rawLimit } = {}) {
    const limit = Math.min(parseInt(rawLimit, 10) || 500, 1000)
    const where = {}
    const userWhere = {}

    if (date) {
      const d = new Date(date)
      const start = new Date(d.getFullYear(), d.getMonth(), d.getDate())
      const end = new Date(start.getTime() + 86400000)
      where.createdAt = { [Op.gte]: start, [Op.lt]: end }
    }
    if (departmentId) where['$user.departmentId$'] = departmentId
    if (search) {
      userWhere[Op.or] = [
        { firstName: { [Op.iLike]: `%${search}%` } },
        { lastName: { [Op.iLike]: `%${search}%` } },
        { email: { [Op.iLike]: `%${search}%` } },
        { employeeCode: { [Op.iLike]: `%${search}%` } },
      ]
    }

    const logs = await LoginLog.findAll({
      where,
      include: [
        {
          association: 'user',
          attributes: ['firstName', 'lastName', 'email', 'employeeCode', 'departmentId'],
          where: Object.keys(userWhere).length > 0 ? userWhere : undefined,
          include: [{ association: 'department', attributes: ['id', 'name', 'slug'] }],
        },
      ],
      order: [['createdAt', 'DESC']],
      limit,
    })
    return logs.map((l) => ({
      id: l.id,
      userId: l.userId,
      email: l.email,
      ipAddress: l.ipAddress,
      userAgent: l.userAgent,
      loginMethod: l.loginMethod,
      createdAt: l.createdAt,
      logoutAt: l.logoutAt,
      user: l.user,
    }))
  }

  async getTodayBirthdays() {
    const now = new Date()
    const month = now.getMonth() + 1
    const day = now.getDate()
    const pad = (n) => n.toString().padStart(2, '0')
    const pattern = `%-${pad(month)}-${pad(day)}`

    const users = await User.findAll({
      where: {
        dateOfBirth: { [Op.ne]: null },
        isActive: true,
      },
      include: [
        { association: 'department', attributes: ['id', 'name', 'slug'] },
        { association: 'role', attributes: ['id', 'name', 'slug'] },
      ],
    })

    return users
      .filter((u) => {
        const dob = new Date(u.dateOfBirth)
        return dob.getMonth() === now.getMonth() && dob.getDate() === now.getDate()
      })
      .map((u) => this.sanitizeUser(u))
  }

  async getAbsentToday() {
    const todayStart = new Date()
    todayStart.setHours(0, 0, 0, 0)

    const users = await User.findAll({
      where: {
        isActive: true,
        [Op.or]: [
          { lastLoginAt: null },
          { lastLoginAt: { [Op.lt]: todayStart } },
        ],
      },
      include: [
        { association: 'department', attributes: ['id', 'name', 'slug'] },
        { association: 'role', attributes: ['id', 'name', 'slug'] },
      ],
    })

    return users.map((u) => this.sanitizeUser(u))
  }

  async getLoggedInToday() {
    const todayStart = new Date()
    todayStart.setHours(0, 0, 0, 0)

    const users = await User.findAll({
      where: {
        isActive: true,
        lastLoginAt: { [Op.gte]: todayStart },
      },
      include: [
        { association: 'department', attributes: ['id', 'name', 'slug'] },
        { association: 'role', attributes: ['id', 'name', 'slug'] },
      ],
      order: [['lastLoginAt', 'DESC']],
    })

    return users.map((u) => this.sanitizeUser(u))
  }

  async getProfile(userId) {
    const user = await User.findByPk(userId, {
      include: [
        { association: 'department', attributes: ['id', 'name', 'slug'] },
        { association: 'role', attributes: ['id', 'name', 'slug'] },
      ],
    })
    if (!user) throw new NotFoundError('User')
    const permissions = await this.getUserPermissions(userId)
    return { ...this.sanitizeUser(user), permissions, department: user.department, role: user.role }
  }

  async getUserPermissions(userId) {
    const user = await User.findByPk(userId, { attributes: ['roleId'] })
    if (!user) throw new NotFoundError('User')

    const rolePermissions = await RolePermission.findAll({
      where: { roleId: user.roleId },
      include: [{ association: 'permission', attributes: ['slug', 'module'] }],
    })

    const roleSlugs = rolePermissions.map((rp) => rp.permission.slug)
    const allAccess = rolePermissions.some((rp) => rp.permission.module === 'All')

    const userPerms = await UserPermission.findAll({
      where: { userId },
      include: [{ association: 'permission', attributes: ['slug', 'module'] }],
    })

    const userSlugs = userPerms.map((up) => up.permission.slug)
    const userAllAccess = allAccess || userPerms.some((up) => up.permission.module === 'All')

    let slugs = [...new Set([...roleSlugs, ...userSlugs])]
    if (userAllAccess) slugs = [...new Set([...slugs, 'ALL_ACCESS'])]

    return slugs
  }

  async otpLogin(email, meta = {}) {
    const user = await User.findOne({
      where: { email },
      include: [{ association: 'role', attributes: ['slug'] }],
    })
    if (!user) throw new AppError(401, 'Invalid email')
    if (!user.isActive) throw new AppError(403, 'Account is deactivated')

    await user.update({ lastLoginAt: new Date() })
    const tokens = await this.generateTokensWithPerms(user)
    const enriched = await this._enrichUser(user)
    await this._logLogin(user.id, user.email, 'otp', meta)

    return { user: enriched, ...tokens }
  }

  generateTokens(user) {
    const payload = { id: user.id, email: user.email, roleId: user.roleId, roleSlug: user.role?.slug || '', departmentId: user.departmentId }

    const accessToken = signToken(
      { ...payload, type: 'access' },
      config.jwt.secret,
      config.jwt.accessExpiresIn
    )

    const refreshToken = signToken(
      { id: user.id, type: 'refresh' },
      config.jwt.secret,
      config.jwt.refreshExpiresIn
    )

    return { accessToken, refreshToken }
  }

  async generateTokensWithPerms(user) {
    const permissions = await this.getUserPermissions(user.id)
    let roleSlug = user.role?.slug
    if (!roleSlug) {
      const profile = await User.findByPk(user.id, {
        attributes: [],
        include: [{ association: 'role', attributes: ['slug'] }],
      })
      roleSlug = profile?.role?.slug || ''
    }
    const allAccess = permissions.includes('ALL_ACCESS')
    const payload = { id: user.id, email: user.email, roleId: user.roleId, roleSlug, departmentId: user.departmentId, permissions, allAccess }

    const accessToken = signToken(
      { ...payload, type: 'access' },
      config.jwt.secret,
      config.jwt.accessExpiresIn
    )

    const refreshToken = signToken(
      { id: user.id, type: 'refresh' },
      config.jwt.secret,
      config.jwt.refreshExpiresIn
    )

    return { accessToken, refreshToken }
  }

  async updateProfile(userId, data) {
    const user = await User.findByPk(userId, {
      include: [
        { association: 'department', attributes: ['id', 'name', 'slug'] },
        { association: 'role', attributes: ['id', 'name', 'slug'] },
      ],
    })
    if (!user) throw new NotFoundError('User')

    const updates = {}
    if (data.firstName !== undefined) updates.firstName = data.firstName
    if (data.lastName !== undefined) updates.lastName = data.lastName
    if (data.employeeCode !== undefined) updates.employeeCode = data.employeeCode
    if (data.dateOfBirth !== undefined) updates.dateOfBirth = data.dateOfBirth
    if (data.avatarUrl !== undefined) updates.avatarUrl = data.avatarUrl
    if (data.aboutMe !== undefined) updates.aboutMe = data.aboutMe

    await user.update(updates)
    return this.getProfile(userId)
  }

  sanitizeUser(user) {
    return {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      employeeCode: user.employeeCode,
      departmentId: user.departmentId,
      department: user.department || undefined,
      roleId: user.roleId,
      role: user.role || undefined,
      roleSlug: user.role?.slug || '',
      isActive: user.isActive,
      isVerified: user.isVerified,
      dateOfBirth: user.dateOfBirth || undefined,
      avatarUrl: user.avatarUrl || undefined,
      aboutMe: user.aboutMe || undefined,
      lastLoginAt: user.lastLoginAt || undefined,
    }
  }
}

module.exports = { AuthService, authService: new AuthService() }
