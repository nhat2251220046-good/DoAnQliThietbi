import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const ImportReceiptDetail = sequelize.define(
  'ImportReceiptDetail',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    import_receipt_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    item_type: {
      type: DataTypes.ENUM('EQUIPMENT', 'SUPPLY'),
      allowNull: false,
    },
    equipment_category_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    equipment_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    supply_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    item_name: {
      type: DataTypes.STRING(200),
      allowNull: false,
    },
    unit_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    storage_location_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    brand: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    model: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    specifications: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    quantity_planned: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1,
    },
    quantity_actual: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1,
    },
    unit_price: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
      defaultValue: 0,
    },
    total_price: {
      type: DataTypes.DECIMAL(18, 2),
      allowNull: false,
      defaultValue: 0,
    },
    lot_number: {
      type: DataTypes.STRING(80),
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
    warranty_months: {
      type: DataTypes.INTEGER,
      defaultValue: 12,
    },
    depreciation_years: {
      type: DataTypes.INTEGER,
      defaultValue: 5,
    },
    serial_numbers_json: {
      type: DataTypes.JSON,
      allowNull: true,
    },
    condition_note: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
  },
  {
    tableName: 'import_receipt_details',
  }
);

export default ImportReceiptDetail;

