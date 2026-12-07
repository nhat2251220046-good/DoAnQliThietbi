import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const SupplyLot = sequelize.define(
  'SupplyLot',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    lot_number: {
      type: DataTypes.STRING(80),
      allowNull: false,
    },
    supply_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    warehouse_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    storage_location_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    supplier_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    import_receipt_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    manufacturing_date: {
      type: DataTypes.DATEONLY,
      allowNull: true,
    },
    expiry_date: {
      type: DataTypes.DATEONLY,
      allowNull: true,
    },
    initial_quantity: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    remaining_quantity: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    unit_price: {
      type: DataTypes.DECIMAL(15, 2),
      defaultValue: 0,
    },
    status: {
      type: DataTypes.ENUM('AVAILABLE', 'DEPLETED', 'EXPIRED', 'LOCKED'),
      defaultValue: 'AVAILABLE',
    },
    notes: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
  },
  {
    tableName: 'supply_lots',
  }
);

export default SupplyLot;

