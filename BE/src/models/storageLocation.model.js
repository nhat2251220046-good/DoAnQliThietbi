import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const StorageLocation = sequelize.define(
  'StorageLocation',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    warehouse_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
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
    zone: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },
    shelf: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },
    bin: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },
    description: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
  },
  {
    tableName: 'storage_locations',
  }
);

export default StorageLocation;

