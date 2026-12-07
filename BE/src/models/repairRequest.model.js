import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const RepairRequest = sequelize.define(
  'RepairRequest',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    repair_code: {
      type: DataTypes.STRING(60),
      allowNull: false,
      unique: true,
    },
    request_type: {
      type: DataTypes.ENUM('REPAIR', 'MAINTENANCE'),
      defaultValue: 'REPAIR',
    },
    equipment_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    reported_by: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    assigned_to: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    vendor_name: {
      type: DataTypes.STRING(150),
      allowNull: true,
    },
    vendor_phone: {
      type: DataTypes.STRING(30),
      allowNull: true,
    },
    fault_category: {
      type: DataTypes.ENUM(
        'HARDWARE',
        'SOFTWARE',
        'PHYSICAL_DAMAGE',
        'OPERATION_ERROR',
        'PERIODIC_MAINTENANCE'
      ),
      defaultValue: 'HARDWARE',
    },
    priority: {
      type: DataTypes.ENUM('LOW', 'MEDIUM', 'HIGH', 'URGENT'),
      defaultValue: 'MEDIUM',
    },
    issue_description: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    images_json: {
      type: DataTypes.JSON,
      allowNull: true,
    },
    status: {
      type: DataTypes.ENUM(
        'NEW',
        'RECEIVED',
        'IN_PROGRESS',
        'WAITING_ACCEPTANCE',
        'COMPLETED',
        'UNREPAIRABLE',
        'CANCELLED'
      ),
      defaultValue: 'NEW',
    },
    labor_cost: {
      type: DataTypes.DECIMAL(15, 2),
      defaultValue: 0,
    },
    parts_cost: {
      type: DataTypes.DECIMAL(15, 2),
      defaultValue: 0,
    },
    service_cost: {
      type: DataTypes.DECIMAL(15, 2),
      defaultValue: 0,
    },
    total_cost: {
      type: DataTypes.DECIMAL(15, 2),
      defaultValue: 0,
    },
    solution_description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    replaced_parts: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    scheduled_date: {
      type: DataTypes.DATEONLY,
      allowNull: true,
    },
    next_maintenance_date: {
      type: DataTypes.DATEONLY,
      allowNull: true,
    },
    completed_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    accepted_by: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    accepted_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    condition_after_repair: {
      type: DataTypes.ENUM('GOOD', 'FAIR', 'POOR', 'BROKEN'),
      allowNull: true,
    },
    acceptance_note: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    tableName: 'repair_requests',
  }
);

export default RepairRequest;

