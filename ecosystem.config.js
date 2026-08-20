module.exports = {
  apps: [
    { name: 'gateway', cwd: './apps/gateway', script: 'src/server.js', env: { NODE_ENV: 'production' } },
    { name: 'auth', cwd: './apps/auth-service', script: 'src/server.js', env: { NODE_ENV: 'production' } },
    { name: 'file', cwd: './apps/file-service', script: 'src/server.js', env: { NODE_ENV: 'production' } },
    { name: 'material', cwd: './apps/material-service', script: 'src/server.js', env: { NODE_ENV: 'production' } },
    { name: 'sales', cwd: './apps/sales-service', script: 'src/server.js', env: { NODE_ENV: 'production' } },
    { name: 'engineering', cwd: './apps/engineering-service', script: 'src/server.js', env: { NODE_ENV: 'production' } },
    { name: 'production', cwd: './apps/production-service', script: 'src/server.js', env: { NODE_ENV: 'production' } },
    { name: 'maintenance', cwd: './apps/maintenance-service', script: 'src/server.js', env: { NODE_ENV: 'production' } },
    { name: 'quality', cwd: './apps/quality-service', script: 'src/server.js', env: { NODE_ENV: 'production' } },
    { name: 'settings', cwd: './apps/settings-service', script: 'src/server.js', env: { NODE_ENV: 'production' } },
  ],
}