# Aerospace ERP — Permission & RBAC Flow

## Overview

The ERP uses a **Role-Based Access Control (RBAC)** system with three layers:
1. **Role Permissions** — assigned to a role, inherited by all users with that role
2. **User Permission Overrides** — per-user CRUD flags that fine-tune access beyond the role
3. **Module Access** — sidebar visibility based on whether the user has any permission in a module

---

## Database Schema

```
departments (id, name, slug, description, isActive)
    └── roles (id, name, slug, departmentId, isActive)
            └── role_permissions (roleId, permissionId)  [junction table]
            └── users (id, email, roleId, departmentId, isActive, ...)
                    └── user_permissions (userId, permissionId, canCreate, canView, canEdit, canDelete)
                    └── login_logs (userId, email, ipAddress, success, ...)

permissions (id, name, slug, module, description, isActive)
```

### Key Tables

| Table | Purpose | Soft Delete |
|-------|---------|-------------|
| `departments` | Organizational units | Yes (paranoid) |
| `roles` | Named permission sets, belong to a department | Yes (paranoid) |
| `permissions` | Individual access rights (e.g. `PURCHASE_ORDERS_VIEW`) | No |
| `role_permissions` | Maps roles → permissions | No |
| `user_permissions` | Per-user CRUD overrides on specific permissions | No |
| `users` | Accounts with email, role, department | Yes (paranoid) |

---

## Permission Slug Convention

All permissions follow: `{MODULE}_{ACTION}`

| Action | Meaning |
|--------|---------|
| `VIEW` | Can see list/detail pages |
| `CREATE` | Can create new records |
| `EDIT` | Can modify records, toggle status |
| `DELETE` | Can soft-delete records |

Examples:
- `PURCHASE_ORDERS_VIEW` — can view PO list and details
- `PURCHASE_ORDERS_CREATE` — can create new POs
- `USERS_EDIT` — can edit users, toggle status, reset passwords

### Special Module: `All`

A permission with `module = 'All'` grants **full system access** regardless of individual permissions. The slug `ALL_ACCESS` is added to the user's permission list.

---

## Authentication Flow

### 1. Login

```
POST /api/auth/login
  → verify email + password (Argon2id; legacy bcrypt verified then rehashed)
  → load user with role
  → getUserPermissions(userId):
      1. Check Redis cache (5-min TTL): perms:{userId}
      2. If miss: query role_permissions → get role slugs
      3. Query user_permissions → get user-specific slugs + CRUD flags
      4. Merge: [...roleSlugs, ...userSlugs]
      5. If any permission has module='All' → add ALL_ACCESS
      6. Cache to Redis
  → generateTokensWithPerms(user):
      JWT payload = { id, email, roleId, roleSlug, departmentId, permissions[], allAccess }
      accessToken (short-lived) + refreshToken (7 days)
  → log login to login_logs
```

### 2. Request Authentication (Every API Call)

```
Authorization: Bearer <accessToken>

auth-service middleware (authenticate):
  1. Verify JWT signature + expiry
  2. Load user from DB (check isActive)
  3. getUserPermissions(userId) — merges role + user permissions
  4. Check IP whitelist if enabled
  5. Set req.user = { id, email, roleId, roleSlug, departmentId, permissions[], allAccess, userActions{} }
```

### 3. Permission Enforcement

```
requirePermission('PURCHASE_ORDERS', 'VIEW')

auth-service middleware (rbac.middleware):
  1. If user has SYSTEM_ADMIN or ALL_ACCESS → allow immediately
  2. Check if slug ('PURCHASE_ORDERS_VIEW') is in req.user.permissions
  3. If action provided ('VIEW'), check userActions[slug].canView
  4. Allow/deny
```

---

## Cross-Service Permission Check

Other services (material, production, sales, etc.) use shared-utils `requirePermission`:

```
Gateway → material-service → requirePermission('PURCHASE_ORDERS_VIEW')

shared-utils requirePermission:
  1. Verify JWT (decode payload)
  2. If SYSTEM_ADMIN or ALL_ACCESS in JWT → allow immediately
  3. Call auth-service internal API:
     GET /internal/check-permission?userId=X&permission=Y&action=Z
  4. auth-service loads fresh permissions from DB
  5. Returns { hasPermission: boolean, permissions: string[] }
  6. If auth-service unreachable → fail closed (503)
```

---

## Frontend Permission Flow

### 1. On Login

```
authStore.user = { id, firstName, lastName, role, department, permissions[] }
authStore.permissions = ['PURCHASE_ORDERS_VIEW', 'PURCHASE_ORDERS_CREATE', ...]
```

### 2. Sidebar Visibility

```tsx
// Each sidebar item has a modulePrefix
{ href: '/dashboard/material-management/purchase-orders', modulePrefix: 'MATERIAL_PO' }

// Visibility check
const visible = isSuperAdmin() || hasModuleAccess('MATERIAL_PO')

// hasModuleAccess checks if any permission slug starts with the modulePrefix
// e.g. 'PURCHASE_ORDERS_VIEW'.startsWith('PURCHASE_ORDERS') → true
```

### 3. Page-Level Permission Gating

```tsx
const can = useAuthStore((s) => s.can)

// Button visibility
{can('PURCHASE_ORDERS_CREATE') && <Button onClick={openCreate}>Add PO</Button>}

// Row action visibility
{can('PURCHASE_ORDERS_EDIT') && <button onClick={openEdit}><Pencil /></button>}
{can('PURCHASE_ORDERS_DELETE') && <button onClick={openDelete}><Trash2 /></button>}
{can('PURCHASE_ORDERS_VIEW') && <button onClick={openView}><Eye /></button>}
```

### 4. User Permission Overrides (Granular CRUD)

On the User Detail page (`/dashboard/users/[id]`), admins can override role permissions:

```tsx
// Per-permission CRUD flags
{
  permissionId: "abc-123",
  canCreate: true,   // Can create records
  canView: true,      // Can view records
  canEdit: false,     // Cannot edit records
  canDelete: false    // Cannot delete records
}
```

This overrides the role-level permission for that specific user.

---

## Data Flow Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                        LOGIN                                │
│  email + password → Argon2id/bcrypt verify → load user+role │
│  → getUserPermissions() → merge role + user perms           │
│  → JWT { id, permissions[], allAccess }                     │
└──────────────────────────┬──────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────┐
│                     API REQUEST                              │
│  Authorization: Bearer <jwt>                                │
│  → authenticate middleware: verify JWT, load permissions     │
│  → req.user = { id, permissions[], userActions{} }          │
└──────────────────────────┬──────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────┐
│                  PERMISSION CHECK                            │
│  requirePermission('MODULE', 'ACTION')                      │
│  → Check SYSTEM_ADMIN or ALL_ACCESS → allow                 │
│  → Check slug in permissions[] → allow/deny                 │
│  → Check userActions[slug][canCreate/View/Edit/Delete]      │
└──────────────────────────┬──────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────┐
│                  FRONTEND GATING                             │
│  can('MODULE_ACTION') → show/hide buttons, rows, pages      │
│  hasModuleAccess('MODULE') → show/hide sidebar items        │
└─────────────────────────────────────────────────────────────┘
```

---

## Default Roles & Permissions

### Seeded Departments
| Name | Slug |
|------|------|
| Engineering | engineering |
| Manufacturing | manufacturing |
| Quality | quality |
| Supply Chain | supply-chain |
| Commercial | commercial |
| Administration | administration |

### Seeded Roles
| Name | Slug | Department | Access Level |
|------|------|-----------|-------------|
| System Admin | system-admin | Administration | ALL (module='All') |
| Chief Engineer | chief-engineer | Engineering | Engineering + Quality modules |
| Shop Floor Supervisor | shop-floor-supervisor | Manufacturing | Production + Maintenance modules |
| QA Inspector | qa-inspector | Quality | Quality module |
| Procurement Officer | procurement-officer | Supply Chain | Material Management module |
| Program Manager | program-manager | Commercial | Sales + Engineering modules |

### Seeded Users
| Email | Password | Role |
|-------|----------|------|
| sanjay.m@jurysoft.com | SuperAdmin@123 | System Admin |
| alice@aerospace.com | Temp@123456 | Chief Engineer |
| bob@aerospace.com | Temp@123456 | Shop Floor Supervisor |
| carol@aerospace.com | Temp@123456 | QA Inspector |
| dave@aerospace.com | Temp@123456 | Procurement Officer |
| eve@aerospace.com | Temp@123456 | Program Manager |

---

## RBAC Management Pages

| Page | URL | Capabilities |
|------|-----|-------------|
| Users | `/dashboard/users` | Create, edit, delete, toggle, reset password, manage permission overrides |
| Departments | `/dashboard/departments` | Create, edit, delete, toggle |
| Roles | `/dashboard/roles` | Create, edit, delete, toggle, assign permissions |
| Permissions | `/dashboard/permissions` | Create, edit, delete, toggle, filter by module |

---

## API Endpoints Reference

### Auth Service (port 4001, via gateway `/api/v1/auth`)

| Method | Path | Permission | Description |
|--------|------|------------|-------------|
| POST | `/auth/login` | None | Login with email + password |
| POST | `/auth/register` | None | Register new user |
| GET | `/auth/me` | Auth only | Get current user + permissions |
| PUT | `/auth/me` | Auth only | Update own profile |
| POST | `/auth/logout` | Auth only | Logout |
| GET | `/auth/login-logs` | Auth only | View login audit trail |

### User Management

| Method | Path | Permission | Description |
|--------|------|------------|-------------|
| GET | `/users` | `USERS_VIEW` | List users (paginated) |
| POST | `/users` | `USERS_CREATE` | Create user |
| GET | `/users/:id` | `USERS_VIEW` | Get user by ID |
| PUT | `/users/:id` | `USERS_EDIT` | Update user |
| DELETE | `/users/:id` | `USERS_DELETE` | Soft delete user |
| PATCH | `/users/:id/status` | `USERS_EDIT` | Toggle active/inactive |
| PATCH | `/users/:id/role` | `USERS_EDIT` | Change role |
| PATCH | `/users/:id/department` | `USERS_EDIT` | Change department |
| PATCH | `/users/:id/reset-password` | `USERS_EDIT` | Reset password |
| GET | `/users/:id/permissions` | `USERS_VIEW` | Get role-based permissions |
| GET | `/users/:id/permission-actions` | `USERS_VIEW` | Get user permission CRUD overrides |
| PUT | `/users/:id/permissions` | `USERS_EDIT` | Update permission overrides |

### Role Management

| Method | Path | Permission | Description |
|--------|------|------------|-------------|
| GET | `/roles` | `ROLES_VIEW` | List all roles |
| POST | `/roles` | `ROLES_CREATE` | Create role |
| GET | `/roles/:id` | `ROLES_VIEW` | Get role by ID |
| PUT | `/roles/:id` | `ROLES_EDIT` | Update role + permissions |
| DELETE | `/roles/:id` | `ROLES_DELETE` | Delete role |
| PATCH | `/roles/:id/status` | `ROLES_EDIT` | Toggle active/inactive |

### Permission Management

| Method | Path | Permission | Description |
|--------|------|------------|-------------|
| GET | `/permissions` | `PERMISSIONS_VIEW` | List all permissions |
| POST | `/permissions` | `PERMISSIONS_CREATE` | Create permission |
| GET | `/permissions/modules` | `PERMISSIONS_VIEW` | List distinct module names |
| GET | `/permissions/modules-with-actions` | `PERMISSIONS_VIEW` | Modules grouped with permissions |
| GET | `/permissions/:id` | `PERMISSIONS_VIEW` | Get permission by ID |
| PUT | `/permissions/:id` | `PERMISSIONS_EDIT` | Update permission |
| DELETE | `/permissions/:id` | `PERMISSIONS_DELETE` | Delete permission |
| PATCH | `/permissions/:id/status` | `PERMISSIONS_EDIT` | Toggle active/inactive |

### Department Management

| Method | Path | Permission | Description |
|--------|------|------------|-------------|
| GET | `/departments` | `DEPARTMENTS_VIEW` | List all departments |
| POST | `/departments` | `DEPARTMENTS_CREATE` | Create department |
| GET | `/departments/:id` | `DEPARTMENTS_VIEW` | Get department by ID |
| PUT | `/departments/:id` | `DEPARTMENTS_EDIT` | Update department |
| DELETE | `/departments/:id` | `DEPARTMENTS_DELETE` | Delete department |
| PATCH | `/departments/:id/status` | `DEPARTMENTS_EDIT` | Toggle active/inactive |

---

## Security Features

| Feature | Implementation |
|---------|---------------|
| Password hashing | Argon2id (m=19456 KiB, t=2, p=1); bcrypt cost 10 verified only for legacy migration |
| JWT tokens | Short-lived access + 7-day refresh |
| Refresh token rotation | New refresh token on each refresh |
| IP whitelisting | Per-user IP restriction |
| Encryption | AES-256-GCM for PII (names, employee codes) |
| Login audit trail | IP, user agent, method, timestamps |
| Fail-closed | Auth-service unreachable → deny access |
| Permission caching | Redis, 5-min TTL |
| Soft delete | Users, roles, departments preserved |
| Duplicate prevention | Unique constraints on email, slug |

---

## Cache Invalidation

Permissions are cached in Redis with key `perms:{userId}` (5-min TTL). When a role's permissions or a user's overrides change, the cache is invalidated:

```js
// After updating role permissions
await redisDel(`perms:${userId}`)  // for each user with that role

// After updating user permission overrides
await redisDel(`perms:${userId}`)
```

JWT tokens embed permissions at login time. Users must re-login to pick up permission changes (or wait for token refresh).
