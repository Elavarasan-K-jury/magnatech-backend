'use strict'

// GENERATED FROM MODELS — apps/auth-service/migrations/user_permissions
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.user_permissions') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('user_permissions', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      user_id: {
        type: Sequelize.UUID,
        allowNull: false,
        unique: "user_permissions_permissionId_userId_unique",
        references: { model: "users", key: "id" },
        onDelete: "CASCADE",
        onUpdate: "CASCADE",
      },
      permission_id: {
        type: Sequelize.UUID,
        allowNull: false,
        unique: "user_permissions_permissionId_userId_unique",
        references: { model: "permissions", key: "id" },
        onDelete: "CASCADE",
        onUpdate: "CASCADE",
      },
      can_create: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
      },
      can_view: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
      },
      can_edit: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
      },
      can_delete: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      deleted_at: { type: Sequelize.DATE }
    });

    await queryInterface.addConstraint('user_permissions', { type: 'unique', fields: ["user_id", "permission_id"], name: 'user_permissions_user_id_permission_id_key' });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('user_permissions');
  },
};
