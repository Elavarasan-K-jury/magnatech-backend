const {
  hashPassword, verifyPassword, needsPasswordRehash, signToken, verifyToken, AppError, NotFoundError,
  redisSet, redisGet, redisDel,
  startExclusiveSession, isRefreshTokenActive, touchSessionAfterRefresh, revokeSession,
  revokeAllUserSessions, invalidateSessionVerdicts, decryptAssociations,
} = require('@aerospace/shared-utils')
const { config } = require('../config')
const { User, RolePermission, Permission, LoginLog, UserPermission, Plant, sequelize } = require('../models')
const { Op } = require('sequelize')
const { expandSlugs } = require('../utils/permission-tree')
const {
  checkLoginAllowed, recordLoginFailure, clearLoginFailures,
  consumeOtpSend, checkOtpVerifyAllowed, recordOtpVerifyFailure, clearOtpVerifyFailures,
} = require('../utils/authThrottle')
const { activityLogService } = require('./activityLog.service')
const { createPasswordChangeToken, consumePasswordChangeToken } = require('../utils/passwordChangeToken')
const { plantAssignmentService, plantAccessPayload } = require('./plantAssignment.service')
const { plantService } = require('./plant.service')

const OTP_TTL_SECONDS = 300
const PERMS_CACHE_TTL_SECONDS = 300

function refreshTokenTtlSeconds() {
  const raw = config.jwt.refreshExpiresIn || '7d'
  const match = String(raw).match(/^(\d+)([smhd])?$/)
  if (!match) return 7 * 24 * 3600
  const n = parseInt(match[1], 10)
  const unit = match[2] || 'd'
  if (unit === 's') return n
  if (unit === 'm') return n * 60
  if (unit === 'h') return n * 3600
  return n * 24 * 3600
}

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
    const allPlants = config.features?.multiLevelOrg === false
      ? false
      : (permissions.includes('ALL_ACCESS') || profile.role?.slug === 'system-admin')
    const plantAccess = await this.getPlantAccessForClaims(user.id, allPlants)
    return {
      ...this.sanitizeUser(profile),
      permissions,
      department: profile.department,
      role: profile.role,
      ...plantAccessPayload(plantAccess),
      allPlants,
    }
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
    const tokens = await this.generateTokensWithPerms(user, meta)
    const enriched = await this._enrichUser(user)
    await this._logLogin(user.id, user.email, 'register', meta)

    return { user: enriched, ...tokens }
  }

  async _migratePasswordHashIfNeeded(user, password) {
    if (!needsPasswordRehash(user.passwordHash)) return user.passwordHash

    let affected = 0
    let migratedHash
    try {
      migratedHash = await hashPassword(password)
      const result = await User.update(
        { passwordHash: migratedHash },
        { where: { id: user.id, passwordHash: user.passwordHash } }
      )
      affected = Array.isArray(result) ? result[0] : result
    } catch (err) {
      console.error(`[auth] Password hash migration failed for user ${user.id}: ${err.name}`)
      throw new AppError(503, 'Authentication temporarily unavailable')
    }

    if (affected > 0) return migratedHash

    let latest
    try {
      latest = await User.findByPk(user.id, { attributes: ['passwordHash'] })
    } catch (err) {
      console.error(`[auth] Password hash re-read failed for user ${user.id}: ${err.name}`)
      throw new AppError(503, 'Authentication temporarily unavailable')
    }

    if (!latest || !latest.passwordHash) {
      throw new AppError(401, 'Invalid email or password')
    }

    const stillValid = await verifyPassword(password, latest.passwordHash)
    if (!stillValid) {
      throw new AppError(401, 'Invalid email or password')
    }

    return latest.passwordHash
  }

  async _forcedPasswordChangeResult(user, meta, method, passwordHash = user.passwordHash) {
    const enriched = await this._enrichUser(user)
    const { token, expiresIn } = await createPasswordChangeToken({ id: user.id, passwordHash })
    await this._logLogin(user.id, user.email, method, meta)
    return {
      user: enriched,
      mustChangePassword: true,
      changeToken: token,
      changeTokenExpiresIn: expiresIn,
    }
  }

  async login(email, password, meta = {}) {
    await checkLoginAllowed(email)

    const user = await User.findOne({
      where: { email },
      include: [{ association: 'role', attributes: ['slug'] }],
    })
    if (!user || !user.isActive) {
      await recordLoginFailure(email)
      await activityLogService.recordLoginFailure({
        userId: user?.id || null,
        meta,
        reason: user ? 'inactive_user' : 'unknown_user',
      })
      throw new AppError(401, 'Invalid email or password')
    }

    const valid = await verifyPassword(password, user.passwordHash)
    if (!valid) {
      await recordLoginFailure(email)
      await activityLogService.recordLoginFailure({ userId: user.id, meta, reason: 'invalid_password' })
      throw new AppError(401, 'Invalid email or password')
    }

    const verifiedPasswordHash = await this._migratePasswordHashIfNeeded(user, password)

    await user.update({ lastLoginAt: new Date() })
    await clearLoginFailures(email)
    if (user.mustChangePassword) {
      return this._forcedPasswordChangeResult(user, meta, 'password', verifiedPasswordHash)
    }

    const tokens = await this.generateTokensWithPerms(user, meta, { expectedPasswordHash: verifiedPasswordHash })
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

    if (!decoded.sid) {
      throw new AppError(401, 'Session expired, please login again')
    }

    // DB-backed session check: revoked (kicked by a newer login / logout) or expired → reject
    const valid = await isRefreshTokenActive(sequelize, refreshToken, decoded.sid)
    if (!valid) {
      throw new AppError(401, 'Refresh token revoked or expired')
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
    const allAccess = permissions.includes('ALL_ACCESS')
    const allPlants = config.features?.multiLevelOrg === false
      ? false
      : (allAccess || profile?.role?.slug === 'system-admin')
    const plantAccess = await this.getPlantAccessForClaims(user.id, allPlants)
    const accessToken = signToken(
      { id: user.id, email: user.email, roleId: user.roleId, roleSlug: profile?.role?.slug || '', departmentId: user.departmentId, permissions, allAccess, plantIds: plantAccess.plantIds, primaryPlantId: plantAccess.primaryPlantId, allPlants, plantCodes: Object.fromEntries((plantAccess.plants || []).map((plant) => [plant.id, plant.code])), orgMode: config.features?.multiLevelOrg === false ? 'single' : 'multi', sid: decoded.sid, type: 'access' },
      config.jwt.secret,
      config.jwt.accessExpiresIn
    )

    await touchSessionAfterRefresh(sequelize, decoded.sid, accessToken)

    return { accessToken }
  }

  async logout(userId, sid, refreshToken, meta = {}) {
    if (sid) {
      await revokeSession(sequelize, sid)
    }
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
    await decryptAssociations(logs)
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

  async getPlantAccessForClaims(userId, allPlants) {
    // Single-facility mode: every user, including admins, resolves to one
    // hidden default plant. This keeps plant_id scoping intact.
    if (config.features?.multiLevelOrg === false) {
      const plant = await plantService.ensureDefaultPlant()
      return {
        plants: plant ? [plant] : [],
        plantIds: plant ? [plant.id] : [],
        primaryPlantId: plant?.id || null,
        assignments: [],
        scheduledAssignments: [],
      }
    }

    const plantAccess = await plantAssignmentService.getUserPlantAccess(userId)
    if (!allPlants) return plantAccess
    const plants = await Plant.findAll({ where: { isActive: true }, order: [['name', 'ASC']] })
    const primaryPlantId = plantAccess.primaryPlantId
      || plants.find((plant) => plant.isHeadquarters)?.id
      || plants[0]?.id
      || null
    return { ...plantAccess, plants, plantIds: plants.map((plant) => plant.id), primaryPlantId }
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
    const allPlants = config.features?.multiLevelOrg === false
      ? false
      : (permissions.includes('ALL_ACCESS') || user.role?.slug === 'system-admin')
    const plantAccess = await this.getPlantAccessForClaims(userId, allPlants)
    return {
      ...this.sanitizeUser(user),
      permissions,
      department: user.department,
      role: user.role,
      ...plantAccessPayload(plantAccess),
      allPlants,
    }
  }

  async getUserPermissions(userId) {
    const cacheKey = `perms:${userId}`
    try {
      const cached = await redisGet(cacheKey)
      if (cached) return JSON.parse(cached)
    } catch { /* ignore */ }

    const user = await User.findByPk(userId, {
      attributes: ['roleId'],
      include: [{ association: 'role', attributes: ['slug', 'isActive'] }],
    })
    if (!user) throw new NotFoundError('User')

    const roleActive = user.role ? user.role.isActive !== false : false

    const rolePermissions = roleActive ? await RolePermission.findAll({
      where: { roleId: user.roleId },
      include: [{ association: 'permission', attributes: ['slug', 'module'], where: { isActive: true }, required: true }],
    }) : []

    const roleSlugs = rolePermissions.map((rp) => rp.permission.slug)
    const allAccess = rolePermissions.some((rp) => rp.permission.module === 'All')

    const userPerms = await UserPermission.findAll({
      where: { userId },
      include: [{ association: 'permission', attributes: ['slug', 'module'], where: { isActive: true }, required: true }],
    })

    const actionBySuffix = { VIEW: 'canView', CREATE: 'canCreate', EDIT: 'canEdit', DELETE: 'canDelete' }
    const deniedUserSlugs = new Set()
    const grantedUserSlugs = []
    for (const up of userPerms) {
      const match = up.permission.slug.match(/_(VIEW|CREATE|EDIT|DELETE)$/)
      if (match && !up[actionBySuffix[match[1]]]) {
        deniedUserSlugs.add(up.permission.slug)
      } else {
        grantedUserSlugs.push(up.permission.slug)
      }
    }
    const userAllAccess = allAccess || userPerms.some((up) => up.permission.module === 'All')

    // Every employee can see their own assigned trainings (My Trainings) by default.
    // All other Training pages (Categories, Items, Plans, Assign Training,
    // Competency, External, Skill Matrix) require an explicit permission grant.
    const DEFAULT_TRAINING_VIEW = ['TRAINING_ASSIGNMENT_VIEW']

    let slugs = [...new Set([...roleSlugs, ...grantedUserSlugs, ...DEFAULT_TRAINING_VIEW])]
    slugs = await expandSlugs(slugs)
    if (!userAllAccess && !slugs.includes('SYSTEM_ADMIN')) {
      slugs = slugs.filter((slug) => !deniedUserSlugs.has(slug))
    }
    if (userAllAccess) slugs = [...new Set([...slugs, 'ALL_ACCESS'])]

    try {
      await redisSet(cacheKey, JSON.stringify(slugs), PERMS_CACHE_TTL_SECONDS)
    } catch { /* ignore */ }

    return slugs
  }

  async sendOtp(email) {
    await consumeOtpSend(email)

    const user = await User.findOne({ where: { email } })
    // Never reveal whether the address exists or is active.
    if (!user || !user.isActive) return true

    const otp = '282828'
    await redisSet(`otp:${email}`, otp, OTP_TTL_SECONDS)
    console.log(`[OTP] ${email} -> ${otp} (valid ${OTP_TTL_SECONDS}s)`)
    return true
  }

  async otpLogin(email, otp, meta = {}) {
    await checkOtpVerifyAllowed(email)

    const stored = await redisGet(`otp:${email}`)
    if (!stored || stored !== String(otp)) {
      await recordOtpVerifyFailure(email)
      await activityLogService.recordLoginFailure({ meta, reason: 'invalid_otp' })
      throw new AppError(401, 'Invalid or expired OTP')
    }
    await clearOtpVerifyFailures(email)
    await redisDel(`otp:${email}`)

    const user = await User.findOne({
      where: { email },
      include: [{ association: 'role', attributes: ['slug'] }],
    })
    if (!user || !user.isActive) {
      await recordLoginFailure(email)
      await activityLogService.recordLoginFailure({
        userId: user?.id || null,
        meta,
        reason: user ? 'inactive_user' : 'unknown_user',
      })
      throw new AppError(401, 'Invalid email or password')
    }

    await user.update({ lastLoginAt: new Date() })
    if (user.mustChangePassword) {
      return this._forcedPasswordChangeResult(user, meta, 'otp')
    }

    const tokens = await this.generateTokensWithPerms(user, meta, { expectedPasswordHash: user.passwordHash })
    const enriched = await this._enrichUser(user)
    await this._logLogin(user.id, user.email, 'otp', meta)

    return { user: enriched, ...tokens }
  }

  async changePassword(changeToken, newPassword) {
    const pending = await consumePasswordChangeToken(changeToken)
    if (!pending) {
      throw new AppError(401, 'Password change session expired, please login again')
    }

    const passwordHash = await hashPassword(newPassword)
    const transaction = await sequelize.transaction()
    let sessionIds = []
    try {
      sessionIds = await revokeAllUserSessions(sequelize, pending.userId, { transaction })
      const user = await User.findByPk(pending.userId, { transaction })
      if (
        !user ||
        !user.isActive ||
        !user.mustChangePassword ||
        user.passwordHash !== pending.passwordHash
      ) {
        throw new AppError(401, 'Password change session expired, please login again')
      }

      await User.update(
        { passwordHash, mustChangePassword: false },
        { where: { id: user.id }, transaction }
      )
      await transaction.commit()
    } catch (err) {
      await transaction.rollback().catch(() => {})
      throw err
    }

    try {
      await invalidateSessionVerdicts(sessionIds)
    } catch (err) {
      console.error(`[auth] Session cache invalidation failed for user ${pending.userId}: ${err.name}`)
      throw new AppError(503, 'Password changed but session cache invalidation failed; login again')
    }

    return { success: true }
  }

  async generateTokensWithPerms(user, meta = {}, { expectedPasswordHash } = {}) {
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
    const allPlants = config.features?.multiLevelOrg === false
      ? false
      : (allAccess || roleSlug === 'system-admin')
    const plantAccess = await this.getPlantAccessForClaims(user.id, allPlants)
    const payload = {
      id: user.id,
      email: user.email,
      roleId: user.roleId,
      roleSlug,
      departmentId: user.departmentId,
      permissions,
      allAccess,
      plantIds: plantAccess.plantIds,
      primaryPlantId: plantAccess.primaryPlantId,
      allPlants,
      plantCodes: Object.fromEntries((plantAccess.plants || []).map((plant) => [plant.id, plant.code])),
      orgMode: config.features?.multiLevelOrg === false ? 'single' : 'multi',
    }

    const sid = require('crypto').randomUUID()
    const accessToken = signToken(
      { ...payload, sid, type: 'access' },
      config.jwt.secret,
      config.jwt.accessExpiresIn
    )
    const refreshToken = signToken(
      { id: user.id, sid, type: 'refresh' },
      config.jwt.secret,
      config.jwt.refreshExpiresIn
    )

    await startExclusiveSession(sequelize, {
      sid,
      userId: user.id,
      accessToken,
      refreshToken,
      ipAddress: meta.ip || null,
      userAgent: meta.userAgent || null,
      ttlSeconds: refreshTokenTtlSeconds(),
      expectedPasswordHash,
    })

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
      level: user.level || undefined,
      departmentId: user.departmentId,
      department: user.department || undefined,
      roleId: user.roleId,
      role: user.role || undefined,
      roleSlug: user.role?.slug || '',
      isActive: user.isActive,
      isVerified: user.isVerified,
      mustChangePassword: user.mustChangePassword ?? false,
      dateOfBirth: user.dateOfBirth || undefined,
      avatarUrl: user.avatarUrl || undefined,
      aboutMe: user.aboutMe || undefined,
      lastLoginAt: user.lastLoginAt || undefined,
      whatsappSupportVisible: user.whatsappSupportVisible ?? false,
      themeMode: user.themeMode || 'dark',
      themeColor: user.themeColor || 'gold',
    }
  }
}

module.exports = { AuthService, authService: new AuthService() }
