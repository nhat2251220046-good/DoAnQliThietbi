import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const AllocationRequestDetail = sequelize.define(
  'AllocationRequestDetail',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    allocation_request_id: {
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
    lot_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    quantity_requested: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1,
    },
    quantity_approved: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1,
    },
    quantity_issued: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    condition_on_handover: {
      type: DataTypes.ENUM('GOOD', 'FAIR', 'POOR', 'BROKEN'),
      defaultValue: 'GOOD',
    },
    is_recalled: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    recalled_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    condition_on_recall: {
      type: DataTypes.ENUM('GOOD', 'FAIR', 'POOR', 'BROKEN'),
      allowNull: true,
    },
    notes: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
  },
  {
    tableName: 'allocation_request_details',
  }
);

export default AllocationRequestDetail;

