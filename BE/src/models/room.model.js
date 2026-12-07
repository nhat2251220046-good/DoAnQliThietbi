import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const Room = sequelize.define(
  'Room',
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
    building: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },
    floor: {
      type: DataTypes.INTEGER,
      defaultValue: 1,
    },
    room_type: {
      type: DataTypes.ENUM('CLASSROOM', 'LAB', 'COMPUTER_ROOM', 'OFFICE', 'LIBRARY', 'HALL', 'OTHER'),
      defaultValue: 'CLASSROOM',
    },
    capacity: {
      type: DataTypes.INTEGER,
      defaultValue: 40,
    },
    department_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    manager_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    status: {
      type: DataTypes.ENUM('ACTIVE', 'MAINTENANCE', 'CLOSED'),
      defaultValue: 'ACTIVE',
    },
    description: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
  },
  {
    tableName: 'rooms',
  }
);

export default Room;

