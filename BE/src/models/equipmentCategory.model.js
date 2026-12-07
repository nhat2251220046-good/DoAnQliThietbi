import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const EquipmentCategory = sequelize.define(
  'EquipmentCategory',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    code: {
      type: DataTypes.STRING(50),
      allowNull: false,
      unique: true,
    },
    name: {
      type: DataTypes.STRING(150),
      allowNull: false,
    },
    parent_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    default_depreciation_years: {
      type: DataTypes.INTEGER,
      defaultValue: 5,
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
    tableName: 'equipment_categories',
  }
);

export default EquipmentCategory;

