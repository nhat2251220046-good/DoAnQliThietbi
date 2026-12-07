import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const InventoryCheckDetail = sequelize.define(
  'InventoryCheckDetail',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    inventory_check_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    item_type: {
      type: DataTypes.ENUM('EQUIPMENT', 'SUPPLY'),
      allowNull: false,
    },
    equipment_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    supply_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    warehouse_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    system_quantity: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1,
    },
    actual_quantity: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1,
    },
    difference_quantity: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    system_status: {
      type: DataTypes.STRING(40),
      allowNull: true,
    },
    actual_status: {
      type: DataTypes.STRING(40),
      allowNull: true,
    },
    system_room_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    actual_room_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    discrepancy_type: {
      type: DataTypes.ENUM('MATCH', 'SURPLUS', 'SHORTAGE', 'WRONG_LOCATION', 'DAMAGED'),
      defaultValue: 'MATCH',
    },
    checked_by: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    checked_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    note: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
  },
  {
    tableName: 'inventory_check_details',
  }
);

export default InventoryCheckDetail;

