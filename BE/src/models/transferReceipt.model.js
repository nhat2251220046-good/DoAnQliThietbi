import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const TransferReceipt = sequelize.define(
  'TransferReceipt',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    transfer_code: {
      type: DataTypes.STRING(60),
      allowNull: false,
      unique: true,
    },
    from_warehouse_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    from_room_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    from_department_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    from_user_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    to_warehouse_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    to_room_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    to_department_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    to_user_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    reason: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM('PENDING', 'APPROVED', 'REJECTED', 'COMPLETED', 'CANCELLED'),
      defaultValue: 'PENDING',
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
    reject_reason: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    completed_by: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    completed_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    tableName: 'transfer_receipts',
  }
);

export default TransferReceipt;

