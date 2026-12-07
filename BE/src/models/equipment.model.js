import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const Equipment = sequelize.define(
  'Equipment',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    equipment_code: {
      type: DataTypes.STRING(60),
      allowNull: false,
      unique: true,
    },
    name: {
      type: DataTypes.STRING(200),
      allowNull: false,
    },
    category_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    unit_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    supplier_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    school_year_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    serial_number: {
      type: DataTypes.STRING(100),
      allowNull: true,
      unique: true,
    },
    qr_code: {
      type: DataTypes.STRING(120),
      allowNull: true,
      unique: true,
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
    origin_country: {
      type: DataTypes.STRING(80),
      allowNull: true,
    },
    manufacture_year: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    purchase_date: {
      type: DataTypes.DATEONLY,
      allowNull: true,
    },
    commissioning_date: {
      type: DataTypes.DATEONLY,
      allowNull: true,
    },
    warranty_until: {
      type: DataTypes.DATEONLY,
      allowNull: true,
    },
    origin_price: {
      type: DataTypes.DECIMAL(15, 2),
      defaultValue: 0,
    },
    depreciation_years: {
      type: DataTypes.INTEGER,
      defaultValue: 5,
    },
    accumulated_depreciation: {
      type: DataTypes.DECIMAL(15, 2),
      defaultValue: 0,
    },
    residual_value: {
      type: DataTypes.DECIMAL(15, 2),
      defaultValue: 0,
    },
    status: {
      type: DataTypes.ENUM(
        'NEW',
        'AVAILABLE',
        'IN_USE',
        'BORROWED',
        'DAMAGED',
        'REPAIRING',
        'LIQUIDATED',
        'INACTIVE'
      ),
      defaultValue: 'AVAILABLE',
    },
    condition_status: {
      type: DataTypes.ENUM('GOOD', 'FAIR', 'POOR', 'BROKEN'),
      defaultValue: 'GOOD',
    },
    warehouse_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    storage_location_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    room_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    department_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    assigned_to: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    image_url: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    documents_json: {
      type: DataTypes.JSON,
      allowNull: true,
    },
    is_borrowable: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    tableName: 'equipments',
  }
);

export default Equipment;

