import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const InventoryCheck = sequelize.define(
  'InventoryCheck',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    check_code: {
      type: DataTypes.STRING(60),
      allowNull: false,
      unique: true,
    },
    title: {
      type: DataTypes.STRING(200),
      allowNull: false,
    },
    school_year_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    scope_type: {
      type: DataTypes.ENUM('ALL', 'WAREHOUSE', 'DEPARTMENT', 'ROOM', 'CATEGORY'),
      defaultValue: 'ALL',
    },
    warehouse_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    department_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    room_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    category_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    check_date: {
      type: DataTypes.DATEONLY,
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM('DRAFT', 'IN_PROGRESS', 'PENDING_APPROVAL', 'APPROVED', 'REJECTED'),
      defaultValue: 'IN_PROGRESS',
    },
    created_by: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    approved_by: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    approved_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    committee_members: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    summary_note: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    explanation_note: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    tableName: 'inventory_checks',
  }
);

export default InventoryCheck;

