import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const StockTransaction = sequelize.define(
  'StockTransaction',
  {
    id: {
      type: DataTypes.BIGINT,
      primaryKey: true,
      autoIncrement: true,
    },
    transaction_code: {
      type: DataTypes.STRING(60),
      allowNull: false,
      unique: true,
    },
    warehouse_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    supply_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    lot_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    transaction_type: {
      type: DataTypes.ENUM(
        'IMPORT',
        'EXPORT',
        'TRANSFER_OUT',
        'TRANSFER_IN',
        'ADJUSTMENT',
        'INVENTORY_DIFF'
      ),
      allowNull: false,
    },
    quantity_change: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    quantity_before: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    quantity_after: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    unit_price: {
      type: DataTypes.DECIMAL(15, 2),
      defaultValue: 0,
    },
    reference_type: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },
    reference_code: {
      type: DataTypes.STRING(60),
      allowNull: true,
    },
    reference_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    reason: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    performed_by: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    approved_by: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    transaction_date: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    tableName: 'stock_transactions',
  }
);

export default StockTransaction;

