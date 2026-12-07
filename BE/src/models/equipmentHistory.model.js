import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const EquipmentHistory = sequelize.define(
  'EquipmentHistory',
  {
    id: {
      type: DataTypes.BIGINT,
      primaryKey: true,
      autoIncrement: true,
    },
    equipment_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    event_type: {
      type: DataTypes.ENUM(
        'IMPORT',
        'ALLOCATE',
        'RECALL',
        'BORROW',
        'RETURN',
        'TRANSFER',
        'REPAIR',
        'MAINTENANCE',
        'INVENTORY_CHECK',
        'LIQUIDATE',
        'STATUS_CHANGE'
      ),
      allowNull: false,
    },
    reference_code: {
      type: DataTypes.STRING(60),
      allowNull: true,
    },
    reference_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    from_status: {
      type: DataTypes.STRING(40),
      allowNull: true,
    },
    to_status: {
      type: DataTypes.STRING(40),
      allowNull: true,
    },
    from_location: {
      type: DataTypes.STRING(200),
      allowNull: true,
    },
    to_location: {
      type: DataTypes.STRING(200),
      allowNull: true,
    },
    from_user_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    to_user_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    performed_by: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    event_date: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    tableName: 'equipment_histories',
  }
);

export default EquipmentHistory;

