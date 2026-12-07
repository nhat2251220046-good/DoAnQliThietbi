import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const ImportReceipt = sequelize.define(
  'ImportReceipt',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    receipt_code: {
      type: DataTypes.STRING(60),
      allowNull: false,
      unique: true,
    },
    import_type: {
      type: DataTypes.ENUM('EQUIPMENT', 'SUPPLY', 'MIXED'),
      defaultValue: 'MIXED',
    },
    source_type: {
      type: DataTypes.ENUM('SUPPLIER', 'TRANSFER', 'SPONSOR', 'OTHER', 'PURCHASE', 'ALLOCATED', 'SPONSORED', 'RETURNED'),
      defaultValue: 'SUPPLIER',
    },
    supplier_id: {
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
    invoice_number: {
      type: DataTypes.STRING(80),
      allowNull: true,
    },
    invoice_date: {
      type: DataTypes.DATEONLY,
      allowNull: true,
    },
    contract_number: {
      type: DataTypes.STRING(80),
      allowNull: true,
    },
    delivery_person: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    total_amount: {
      type: DataTypes.DECIMAL(18, 2),
      defaultValue: 0,
    },
    attachments_json: {
      type: DataTypes.JSON,
      allowNull: true,
    },
    status: {
      type: DataTypes.ENUM('DRAFT', 'PENDING', 'APPROVED', 'REJECTED', 'COMPLETED', 'CANCELLED'),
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
    received_by: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    received_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    tableName: 'import_receipts',
  }
);

export default ImportReceipt;

