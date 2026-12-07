import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const BorrowRequest = sequelize.define(
  'BorrowRequest',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    borrow_code: {
      type: DataTypes.STRING(60),
      allowNull: false,
      unique: true,
    },
    borrower_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    department_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    room_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    school_year_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    purpose: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    borrow_date: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    expected_return_date: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    actual_return_date: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    extension_requested_date: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    extension_reason: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    extension_status: {
      type: DataTypes.ENUM('NONE', 'PENDING', 'APPROVED', 'REJECTED'),
      defaultValue: 'NONE',
    },
    status: {
      type: DataTypes.ENUM(
        'PENDING',
        'APPROVED',
        'REJECTED',
        'BORROWING',
        'RETURNED',
        'OVERDUE',
        'CANCELLED'
      ),
      defaultValue: 'PENDING',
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
    handed_over_by: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    handed_over_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    accessories_note: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    returned_to: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    return_note: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    tableName: 'borrow_requests',
  }
);

export default BorrowRequest;

