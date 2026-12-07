import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const TransferDetail = sequelize.define(
  'TransferDetail',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    transfer_receipt_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    equipment_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    condition_before: {
      type: DataTypes.ENUM('GOOD', 'FAIR', 'POOR', 'BROKEN'),
      defaultValue: 'GOOD',
    },
    condition_after: {
      type: DataTypes.ENUM('GOOD', 'FAIR', 'POOR', 'BROKEN'),
      defaultValue: 'GOOD',
    },
    notes: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
  },
  {
    tableName: 'transfer_details',
  }
);

export default TransferDetail;

