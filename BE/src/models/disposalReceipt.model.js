import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const DisposalReceipt = sequelize.define(
  'DisposalReceipt',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    disposal_code: {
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
    disposal_method: {
      type: DataTypes.ENUM('SALE', 'DESTRUCTION', 'DONATION', 'OTHER'),
      defaultValue: 'SALE',
    },
    total_original_value: {
      type: DataTypes.DECIMAL(18, 2),
      defaultValue: 0,
    },
    total_residual_value: {
      type: DataTypes.DECIMAL(18, 2),
      defaultValue: 0,
    },
    total_recovered_amount: {
      type: DataTypes.DECIMAL(18, 2),
      defaultValue: 0,
    },
    status: {
      type: DataTypes.ENUM('PENDING', 'APPROVED', 'REJECTED', 'COMPLETED'),
      defaultValue: 'PENDING',
    },
    proposed_by: {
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
    completed_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    council_members: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    reason: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    tableName: 'disposal_receipts',
  }
);

export default DisposalReceipt;

