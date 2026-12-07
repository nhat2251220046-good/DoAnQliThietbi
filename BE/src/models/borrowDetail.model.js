import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const BorrowDetail = sequelize.define(
  'BorrowDetail',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    borrow_request_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    equipment_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    condition_before: {
      type: DataTypes.ENUM('GOOD', 'FAIR', 'POOR', 'BROKEN'),
      defaultValue: 'GOOD',
    },
    condition_after: {
      type: DataTypes.ENUM('GOOD', 'FAIR', 'POOR', 'BROKEN'),
      allowNull: true,
    },
    is_damaged_or_lost: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    damage_note: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    returned_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  },
  {
    tableName: 'borrow_details',
  }
);

export default BorrowDetail;

