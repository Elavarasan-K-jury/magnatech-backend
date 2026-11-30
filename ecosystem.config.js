module.exports = {
  apps: [
    { name: 'gateway', cwd: './apps/gateway', script: 'src/server.js', env_production: { NODE_ENV: 'production', PORT: 5000 }, restart_delay: 2000, kill_timeout: 5000 },
    { name: 'auth-service', cwd: './apps/auth-service', script: 'src/server.js', env_production: { NODE_ENV: 'production' }, restart_delay: 5000, kill_timeout: 5000 },
    { name: 'file-service', cwd: './apps/file-service', script: 'src/server.js', env_production: { NODE_ENV: 'production' }, restart_delay: 8000, kill_timeout: 5000 },
    { name: 'material-service', cwd: './apps/material-service', script: 'src/server.js', env_production: { NODE_ENV: 'production' }, restart_delay: 5000, kill_timeout: 5000 },
    { name: 'sales-service', cwd: './apps/sales-service', script: 'src/server.js', env_production: { NODE_ENV: 'production' }, restart_delay: 8000, kill_timeout: 5000 },
    { name: 'engineering-service', cwd: './apps/engineering-service', script: 'src/server.js', env_production: { NODE_ENV: 'production' }, restart_delay: 8000, kill_timeout: 5000 },
    { name: 'production-service', cwd: './apps/production-service', script: 'src/server.js', env_production: { NODE_ENV: 'production' }, restart_delay: 8000, kill_timeout: 5000 },
    { name: 'maintenance-service', cwd: './apps/maintenance-service', script: 'src/server.js', env_production: { NODE_ENV: 'production' }, restart_delay: 8000, kill_timeout: 5000 },
    { name: 'quality-service', cwd: './apps/quality-service', script: 'src/server.js', env_production: { NODE_ENV: 'production' }, restart_delay: 8000, kill_timeout: 5000 },
    { name: 'settings-service', cwd: './apps/settings-service', script: 'src/server.js', env_production: { NODE_ENV: 'production' }, restart_delay: 8000, kill_timeout: 5000 },
    { name: 'training-service', cwd: './apps/training-service', script: 'src/server.js', env_production: { NODE_ENV: 'production' }, restart_delay: 8000, kill_timeout: 5000 },
    { name: 'notification-service', cwd: './apps/notification-service', script: 'src/server.js', env_production: { NODE_ENV: 'production' }, restart_delay: 8000, kill_timeout: 5000 },
    { name: 'design-service', cwd: './apps/design-service', script: 'src/server.js', env_production: { NODE_ENV: 'production' }, restart_delay: 8000, kill_timeout: 5000 },
  ],
}
