'use strict'

// GENERATED FROM MODELS — apps/auth-service/migrations/users
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.users') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('users', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      email: {
        type: Sequelize.STRING(500),
        allowNull: false,
      },
      password_hash: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },
      first_name: {
        type: Sequelize.STRING(500),
        allowNull: false,
      },
      last_name: {
        type: Sequelize.STRING(500),
        allowNull: false,
      },
      employee_code: { type: Sequelize.STRING(500) },
      level: { type: Sequelize.STRING(100) },
      department_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "departments", key: "id" },
        onDelete: "CASCADE",
        onUpdate: "CASCADE",
      },
      role_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "roles", key: "id" },
        onDelete: "CASCADE",
        onUpdate: "CASCADE",
      },
      is_active: {
        type: Sequelize.BOOLEAN,
        defaultValue: true,
      },
      is_verified: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
      },
      date_of_birth: { type: Sequelize.DATEONLY },
      avatar_url: { type: Sequelize.STRING(500) },
      about_me: { type: Sequelize.TEXT },
      last_login_at: { type: Sequelize.DATE },
      theme_mode: {
        type: Sequelize.STRING(20),
        defaultValue: "dark",
      },
      theme_color: {
        type: Sequelize.STRING(20),
        defaultValue: "gold",
      },
      allowed_ips: {
        type: Sequelize.JSONB,
        defaultValue: [],
      },
      ip_restriction_enabled: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
      },
      whatsapp_support_visible: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      deleted_at: { type: Sequelize.DATE }
    });

    await queryInterface.addIndex('users', ["email"], { name: "users_email", unique: true });
    await queryInterface.addIndex('users', ["employee_code"], { name: "users_employee_code", unique: true });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('users');
  },
};
