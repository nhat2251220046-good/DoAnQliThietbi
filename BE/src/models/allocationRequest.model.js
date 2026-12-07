import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const AllocationRequest = sequelize.define(
  'AllocationRequest',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    request_code: {
      type: DataTypes.STRING(60),
      allowNull: false,
      unique: true,
    },
    request_type: {
      type: DataTypes.ENUM('EQUIPMENT', 'SUPPLY', 'MIXED'),
      defaultValue: 'MIXED',
    },
    department_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    room_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    warehouse_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    school_year_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    requested_by: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    receiver_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    reason: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM('PENDING', 'APPROVED', 'REJECTED', 'HANDED_OVER', 'RECALLED', 'CANCELLED'),
      defaultValue: 'PENDING',
    },
    approved_by: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    approved_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    reject_reason: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    handed_over_by: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    handed_over_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    handover_note: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    tableName: 'allocation_requests',
  }
);

export default AllocationRequest;

