import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const DisposalDetail = sequelize.define(
  'DisposalDetail',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    disposal_receipt_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    equipment_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    reason: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    current_condition: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    original_value: {
      type: DataTypes.DECIMAL(15, 2),
      defaultValue: 0,
    },
    residual_value: {
      type: DataTypes.DECIMAL(15, 2),
      defaultValue: 0,
    },
    recovered_amount: {
      type: DataTypes.DECIMAL(15, 2),
      defaultValue: 0,
    },
    notes: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
  },
  {
    tableName: 'disposal_details',
  }
);

export default DisposalDetail;

