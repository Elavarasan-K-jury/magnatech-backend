module.exports = {
  apps: [
    { name: 'gateway', cwd: './apps/gateway', script: 'src/server.js', env_production: { NODE_ENV: 'production', PORT: 5000 } },
    { name: 'auth-service', cwd: './apps/auth-service', script: 'src/server.js', env_production: { NODE_ENV: 'production' } },
    { name: 'file-service', cwd: './apps/file-service', script: 'src/server.js', env_production: { NODE_ENV: 'production' } },
    { name: 'material-service', cwd: './apps/material-service', script: 'src/server.js', env_production: { NODE_ENV: 'production' } },
    { name: 'sales-service', cwd: './apps/sales-service', script: 'src/server.js', env_production: { NODE_ENV: 'production' } },
    { name: 'engineering-service', cwd: './apps/engineering-service', script: 'src/server.js', env_production: { NODE_ENV: 'production' } },
    { name: 'production-service', cwd: './apps/production-service', script: 'src/server.js', env_production: { NODE_ENV: 'production' } },
    { name: 'maintenance-service', cwd: './apps/maintenance-service', script: 'src/server.js', env_production: { NODE_ENV: 'production' } },
    { name: 'quality-service', cwd: './apps/quality-service', script: 'src/server.js', env_production: { NODE_ENV: 'production' } },
    { name: 'settings-service', cwd: './apps/settings-service', script: 'src/server.js', env_production: { NODE_ENV: 'production' } },
    { name: 'training-service', cwd: './apps/training-service', script: 'src/server.js', env_production: { NODE_ENV: 'production' } },
    { name: 'notification-service', cwd: './apps/notification-service', script: 'src/server.js', env_production: { NODE_ENV: 'production' } },
  ],
}
