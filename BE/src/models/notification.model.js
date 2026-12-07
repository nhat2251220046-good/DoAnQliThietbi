import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const Notification = sequelize.define(
  'Notification',
  {
    id: {
      type: DataTypes.BIGINT,
      primaryKey: true,
      autoIncrement: true,
    },
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    title: {
      type: DataTypes.STRING(200),
      allowNull: false,
    },
    message: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    notification_type: {
      type: DataTypes.ENUM(
        'NEW_REQUEST',
        'APPROVAL_RESULT',
        'OVERDUE_BORROW',
        'LOW_STOCK',
        'MAINTENANCE_DUE',
        'INVENTORY_CHECK',
        'SYSTEM'
      ),
      defaultValue: 'SYSTEM',
    },
    reference_type: {
      type: DataTypes.STRING(60),
      allowNull: true,
    },
    reference_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    is_read: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    read_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  },
  {
    tableName: 'notifications',
  }
);

export default Notification;

