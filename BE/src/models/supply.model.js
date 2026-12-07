import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const Supply = sequelize.define(
  'Supply',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    supply_code: {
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
    specifications: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    brand: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    standard_price: {
      type: DataTypes.DECIMAL(15, 2),
      defaultValue: 0,
    },
    min_stock_level: {
      type: DataTypes.INTEGER,
      defaultValue: 10,
    },
    has_expiry: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    image_url: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
  },
  {
    tableName: 'supplies',
  }
);

export default Supply;

