import sequelize from '../config/database.js';
import Role from './role.model.js';
import Permission from './permission.model.js';
import RolePermission from './rolePermission.model.js';
import Department from './department.model.js';
import User from './user.model.js';
import AuditLog from './auditLog.model.js';
import SchoolYear from './schoolYear.model.js';
import Unit from './unit.model.js';
import Supplier from './supplier.model.js';
import Room from './room.model.js';
import Warehouse from './warehouse.model.js';
import StorageLocation from './storageLocation.model.js';
import EquipmentCategory from './equipmentCategory.model.js';
import SupplyCategory from './supplyCategory.model.js';
import Equipment from './equipment.model.js';
import EquipmentHistory from './equipmentHistory.model.js';
import Supply from './supply.model.js';
import SupplyLot from './supplyLot.model.js';
import InventoryStock from './inventoryStock.model.js';
import StockTransaction from './stockTransaction.model.js';
import ImportReceipt from './importReceipt.model.js';
import ImportReceiptDetail from './importReceiptDetail.model.js';
import AllocationRequest from './allocationRequest.model.js';
import AllocationRequestDetail from './allocationRequestDetail.model.js';
import BorrowRequest from './borrowRequest.model.js';
import BorrowDetail from './borrowDetail.model.js';
import TransferReceipt from './transferReceipt.model.js';
import TransferDetail from './transferDetail.model.js';
import RepairRequest from './repairRequest.model.js';
import InventoryCheck from './inventoryCheck.model.js';
import InventoryCheckDetail from './inventoryCheckDetail.model.js';
import DisposalReceipt from './disposalReceipt.model.js';
import DisposalDetail from './disposalDetail.model.js';
import Notification from './notification.model.js';

// ==========================================
// 1. TÀI KHOẢN, VAI TRÒ, PHÂN QUYỀN & PHÒNG BAN
// ==========================================
Role.belongsToMany(Permission, {
  through: RolePermission,
  foreignKey: 'role_id',
  otherKey: 'permission_id',
  as: 'permissions',
});
Permission.belongsToMany(Role, {
  through: RolePermission,
  foreignKey: 'permission_id',
  otherKey: 'role_id',
  as: 'roles',
});
Role.hasMany(RolePermission, { foreignKey: 'role_id', as: 'rolePermissions' });
RolePermission.belongsTo(Role, { foreignKey: 'role_id', as: 'role' });
RolePermission.belongsTo(Permission, { foreignKey: 'permission_id', as: 'permission' });

Role.hasMany(User, { foreignKey: 'role_id', as: 'users' });
User.belongsTo(Role, { foreignKey: 'role_id', as: 'role' });

Department.hasMany(User, { foreignKey: 'department_id', as: 'employees' });
User.belongsTo(Department, { foreignKey: 'department_id', as: 'department' });

User.hasMany(AuditLog, { foreignKey: 'user_id', as: 'auditLogs' });
AuditLog.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

User.hasMany(Notification, { foreignKey: 'user_id', as: 'notifications' });
Notification.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

// ==========================================
// 2. DANH MỤC (PHÒNG HỌC, KHO, VỊ TRÍ, LOẠI TB)
// ==========================================
Department.hasMany(Room, { foreignKey: 'department_id', as: 'rooms' });
Room.belongsTo(Department, { foreignKey: 'department_id', as: 'department' });
Room.belongsTo(User, { foreignKey: 'manager_id', as: 'manager' });

Warehouse.belongsTo(User, { foreignKey: 'manager_id', as: 'manager' });
Warehouse.hasMany(StorageLocation, { foreignKey: 'warehouse_id', as: 'storageLocations' });
StorageLocation.belongsTo(Warehouse, { foreignKey: 'warehouse_id', as: 'warehouse' });

EquipmentCategory.belongsTo(EquipmentCategory, { foreignKey: 'parent_id', as: 'parent' });
EquipmentCategory.hasMany(EquipmentCategory, { foreignKey: 'parent_id', as: 'children' });

// ==========================================
// 3. THIẾT BỊ & LỊCH SỬ THIẾT BỊ
// ==========================================
EquipmentCategory.hasMany(Equipment, { foreignKey: 'category_id', as: 'equipments' });
Equipment.belongsTo(EquipmentCategory, { foreignKey: 'category_id', as: 'category' });

Unit.hasMany(Equipment, { foreignKey: 'unit_id', as: 'equipments' });
Equipment.belongsTo(Unit, { foreignKey: 'unit_id', as: 'unit' });

Supplier.hasMany(Equipment, { foreignKey: 'supplier_id', as: 'equipments' });
Equipment.belongsTo(Supplier, { foreignKey: 'supplier_id', as: 'supplier' });

SchoolYear.hasMany(Equipment, { foreignKey: 'school_year_id', as: 'equipments' });
Equipment.belongsTo(SchoolYear, { foreignKey: 'school_year_id', as: 'schoolYear' });

Warehouse.hasMany(Equipment, { foreignKey: 'warehouse_id', as: 'equipments' });
Equipment.belongsTo(Warehouse, { foreignKey: 'warehouse_id', as: 'warehouse' });

StorageLocation.hasMany(Equipment, { foreignKey: 'storage_location_id', as: 'equipments' });
Equipment.belongsTo(StorageLocation, { foreignKey: 'storage_location_id', as: 'storageLocation' });

Room.hasMany(Equipment, { foreignKey: 'room_id', as: 'equipments' });
Equipment.belongsTo(Room, { foreignKey: 'room_id', as: 'room' });

Department.hasMany(Equipment, { foreignKey: 'department_id', as: 'equipments' });
Equipment.belongsTo(Department, { foreignKey: 'department_id', as: 'department' });

User.hasMany(Equipment, { foreignKey: 'assigned_to', as: 'assignedEquipments' });
Equipment.belongsTo(User, { foreignKey: 'assigned_to', as: 'assignedUser' });

Equipment.hasMany(EquipmentHistory, { foreignKey: 'equipment_id', as: 'histories' });
EquipmentHistory.belongsTo(Equipment, { foreignKey: 'equipment_id', as: 'equipment' });
EquipmentHistory.belongsTo(User, { foreignKey: 'performed_by', as: 'performer' });
EquipmentHistory.belongsTo(User, { foreignKey: 'from_user_id', as: 'fromUser' });
EquipmentHistory.belongsTo(User, { foreignKey: 'to_user_id', as: 'toUser' });

// ==========================================
// 4. VẬT TƯ TIÊU HAO, LÔ HÀNG & TỒN KHO
// ==========================================
SupplyCategory.hasMany(Supply, { foreignKey: 'category_id', as: 'supplies' });
Supply.belongsTo(SupplyCategory, { foreignKey: 'category_id', as: 'category' });

Unit.hasMany(Supply, { foreignKey: 'unit_id', as: 'supplies' });
Supply.belongsTo(Unit, { foreignKey: 'unit_id', as: 'unit' });

Supply.hasMany(SupplyLot, { foreignKey: 'supply_id', as: 'lots' });
SupplyLot.belongsTo(Supply, { foreignKey: 'supply_id', as: 'supply' });
SupplyLot.belongsTo(Warehouse, { foreignKey: 'warehouse_id', as: 'warehouse' });
SupplyLot.belongsTo(StorageLocation, { foreignKey: 'storage_location_id', as: 'storageLocation' });
SupplyLot.belongsTo(Supplier, { foreignKey: 'supplier_id', as: 'supplier' });

Supply.hasMany(InventoryStock, { foreignKey: 'supply_id', as: 'stocks' });
InventoryStock.belongsTo(Supply, { foreignKey: 'supply_id', as: 'supply' });
Warehouse.hasMany(InventoryStock, { foreignKey: 'warehouse_id', as: 'stocks' });
InventoryStock.belongsTo(Warehouse, { foreignKey: 'warehouse_id', as: 'warehouse' });
InventoryStock.belongsTo(StorageLocation, { foreignKey: 'storage_location_id', as: 'storageLocation' });

Supply.hasMany(StockTransaction, { foreignKey: 'supply_id', as: 'transactions' });
StockTransaction.belongsTo(Supply, { foreignKey: 'supply_id', as: 'supply' });
StockTransaction.belongsTo(Warehouse, { foreignKey: 'warehouse_id', as: 'warehouse' });
StockTransaction.belongsTo(SupplyLot, { foreignKey: 'lot_id', as: 'lot' });
StockTransaction.belongsTo(User, { foreignKey: 'performed_by', as: 'performer' });
StockTransaction.belongsTo(User, { foreignKey: 'approved_by', as: 'approver' });

// ==========================================
// 5. NHẬP KHO
// ==========================================
ImportReceipt.belongsTo(Supplier, { foreignKey: 'supplier_id', as: 'supplier' });
ImportReceipt.belongsTo(Warehouse, { foreignKey: 'warehouse_id', as: 'warehouse' });
ImportReceipt.belongsTo(SchoolYear, { foreignKey: 'school_year_id', as: 'schoolYear' });
ImportReceipt.belongsTo(User, { foreignKey: 'created_by', as: 'creator' });
ImportReceipt.belongsTo(User, { foreignKey: 'approved_by', as: 'approver' });
ImportReceipt.belongsTo(User, { foreignKey: 'received_by', as: 'receiver' });

ImportReceipt.hasMany(ImportReceiptDetail, { foreignKey: 'import_receipt_id', as: 'details' });
ImportReceiptDetail.belongsTo(ImportReceipt, { foreignKey: 'import_receipt_id', as: 'importReceipt' });
ImportReceiptDetail.belongsTo(EquipmentCategory, { foreignKey: 'equipment_category_id', as: 'equipmentCategory' });
ImportReceiptDetail.belongsTo(Equipment, { foreignKey: 'equipment_id', as: 'equipment' });
ImportReceiptDetail.belongsTo(Supply, { foreignKey: 'supply_id', as: 'supply' });
ImportReceiptDetail.belongsTo(Unit, { foreignKey: 'unit_id', as: 'unit' });
ImportReceiptDetail.belongsTo(StorageLocation, { foreignKey: 'storage_location_id', as: 'storageLocation' });

// ==========================================
// 6. XUẤT KHO & CẤP PHÁT
// ==========================================
AllocationRequest.belongsTo(Department, { foreignKey: 'department_id', as: 'department' });
AllocationRequest.belongsTo(Room, { foreignKey: 'room_id', as: 'room' });
AllocationRequest.belongsTo(Warehouse, { foreignKey: 'warehouse_id', as: 'warehouse' });
AllocationRequest.belongsTo(SchoolYear, { foreignKey: 'school_year_id', as: 'schoolYear' });
AllocationRequest.belongsTo(User, { foreignKey: 'requested_by', as: 'requester' });
AllocationRequest.belongsTo(User, { foreignKey: 'receiver_id', as: 'receiver' });
AllocationRequest.belongsTo(User, { foreignKey: 'approved_by', as: 'approver' });
AllocationRequest.belongsTo(User, { foreignKey: 'handed_over_by', as: 'handoverStaff' });

AllocationRequest.hasMany(AllocationRequestDetail, { foreignKey: 'allocation_request_id', as: 'details' });
AllocationRequestDetail.belongsTo(AllocationRequest, { foreignKey: 'allocation_request_id', as: 'allocationRequest' });
AllocationRequestDetail.belongsTo(Equipment, { foreignKey: 'equipment_id', as: 'equipment' });
AllocationRequestDetail.belongsTo(Supply, { foreignKey: 'supply_id', as: 'supply' });
AllocationRequestDetail.belongsTo(SupplyLot, { foreignKey: 'lot_id', as: 'lot' });

// ==========================================
// 7. MƯỢN - TRẢ THIẾT BỊ
// ==========================================
BorrowRequest.belongsTo(User, { foreignKey: 'borrower_id', as: 'borrower' });
BorrowRequest.belongsTo(Department, { foreignKey: 'department_id', as: 'department' });
BorrowRequest.belongsTo(Room, { foreignKey: 'room_id', as: 'room' });
BorrowRequest.belongsTo(SchoolYear, { foreignKey: 'school_year_id', as: 'schoolYear' });
BorrowRequest.belongsTo(User, { foreignKey: 'approved_by', as: 'approver' });
BorrowRequest.belongsTo(User, { foreignKey: 'handed_over_by', as: 'handoverStaff' });
BorrowRequest.belongsTo(User, { foreignKey: 'returned_to', as: 'returnReceiver' });

BorrowRequest.hasMany(BorrowDetail, { foreignKey: 'borrow_request_id', as: 'details' });
BorrowDetail.belongsTo(BorrowRequest, { foreignKey: 'borrow_request_id', as: 'borrowRequest' });
BorrowDetail.belongsTo(Equipment, { foreignKey: 'equipment_id', as: 'equipment' });

// ==========================================
// 8. ĐIỀU CHUYỂN THIẾT BỊ
// ==========================================
TransferReceipt.belongsTo(Warehouse, { foreignKey: 'from_warehouse_id', as: 'fromWarehouse' });
TransferReceipt.belongsTo(Room, { foreignKey: 'from_room_id', as: 'fromRoom' });
TransferReceipt.belongsTo(Department, { foreignKey: 'from_department_id', as: 'fromDepartment' });
TransferReceipt.belongsTo(User, { foreignKey: 'from_user_id', as: 'fromUser' });
TransferReceipt.belongsTo(Warehouse, { foreignKey: 'to_warehouse_id', as: 'toWarehouse' });
TransferReceipt.belongsTo(Room, { foreignKey: 'to_room_id', as: 'toRoom' });
TransferReceipt.belongsTo(Department, { foreignKey: 'to_department_id', as: 'toDepartment' });
TransferReceipt.belongsTo(User, { foreignKey: 'to_user_id', as: 'toUser' });
TransferReceipt.belongsTo(User, { foreignKey: 'created_by', as: 'creator' });
TransferReceipt.belongsTo(User, { foreignKey: 'approved_by', as: 'approver' });
TransferReceipt.belongsTo(User, { foreignKey: 'completed_by', as: 'completer' });

TransferReceipt.hasMany(TransferDetail, { foreignKey: 'transfer_receipt_id', as: 'details' });
TransferDetail.belongsTo(TransferReceipt, { foreignKey: 'transfer_receipt_id', as: 'transferReceipt' });
TransferDetail.belongsTo(Equipment, { foreignKey: 'equipment_id', as: 'equipment' });

// ==========================================
// 9. SỬA CHỮA & BẢO TRÌ
// ==========================================
Equipment.hasMany(RepairRequest, { foreignKey: 'equipment_id', as: 'repairRequests' });
RepairRequest.belongsTo(Equipment, { foreignKey: 'equipment_id', as: 'equipment' });
RepairRequest.belongsTo(User, { foreignKey: 'reported_by', as: 'reporter' });
RepairRequest.belongsTo(User, { foreignKey: 'assigned_to', as: 'assignee' });
RepairRequest.belongsTo(User, { foreignKey: 'accepted_by', as: 'acceptor' });

// ==========================================
// 10. KIỂM KÊ
// ==========================================
InventoryCheck.belongsTo(SchoolYear, { foreignKey: 'school_year_id', as: 'schoolYear' });
InventoryCheck.belongsTo(Warehouse, { foreignKey: 'warehouse_id', as: 'warehouse' });
InventoryCheck.belongsTo(Department, { foreignKey: 'department_id', as: 'department' });
InventoryCheck.belongsTo(Room, { foreignKey: 'room_id', as: 'room' });
InventoryCheck.belongsTo(EquipmentCategory, { foreignKey: 'category_id', as: 'category' });
InventoryCheck.belongsTo(User, { foreignKey: 'created_by', as: 'creator' });
InventoryCheck.belongsTo(User, { foreignKey: 'approved_by', as: 'approver' });

InventoryCheck.hasMany(InventoryCheckDetail, { foreignKey: 'inventory_check_id', as: 'details' });
InventoryCheckDetail.belongsTo(InventoryCheck, { foreignKey: 'inventory_check_id', as: 'inventoryCheck' });
InventoryCheckDetail.belongsTo(Equipment, { foreignKey: 'equipment_id', as: 'equipment' });
InventoryCheckDetail.belongsTo(Supply, { foreignKey: 'supply_id', as: 'supply' });
InventoryCheckDetail.belongsTo(Warehouse, { foreignKey: 'warehouse_id', as: 'warehouse' });
InventoryCheckDetail.belongsTo(Room, { foreignKey: 'system_room_id', as: 'systemRoom' });
InventoryCheckDetail.belongsTo(Room, { foreignKey: 'actual_room_id', as: 'actualRoom' });
InventoryCheckDetail.belongsTo(User, { foreignKey: 'checked_by', as: 'checker' });

// ==========================================
// 11. THANH LÝ TÀI SẢN
// ==========================================
DisposalReceipt.belongsTo(SchoolYear, { foreignKey: 'school_year_id', as: 'schoolYear' });
DisposalReceipt.belongsTo(User, { foreignKey: 'proposed_by', as: 'proposer' });
DisposalReceipt.belongsTo(User, { foreignKey: 'approved_by', as: 'approver' });

DisposalReceipt.hasMany(DisposalDetail, { foreignKey: 'disposal_receipt_id', as: 'details' });
DisposalDetail.belongsTo(DisposalReceipt, { foreignKey: 'disposal_receipt_id', as: 'disposalReceipt' });
DisposalDetail.belongsTo(Equipment, { foreignKey: 'equipment_id', as: 'equipment' });

export {
  sequelize,
  Role,
  Permission,
  RolePermission,
  Department,
  User,
  AuditLog,
  SchoolYear,
  Unit,
  Supplier,
  Room,
  Warehouse,
  StorageLocation,
  EquipmentCategory,
  SupplyCategory,
  Equipment,
  EquipmentHistory,
  Supply,
  SupplyLot,
  InventoryStock,
  StockTransaction,
  ImportReceipt,
  ImportReceiptDetail,
  AllocationRequest,
  AllocationRequestDetail,
  BorrowRequest,
  BorrowDetail,
  TransferReceipt,
  TransferDetail,
  RepairRequest,
  InventoryCheck,
  InventoryCheckDetail,
  DisposalReceipt,
  DisposalDetail,
  Notification,
};

export default {
  sequelize,
  Role,
  Permission,
  RolePermission,
  Department,
  User,
  AuditLog,
  SchoolYear,
  Unit,
  Supplier,
  Room,
  Warehouse,
  StorageLocation,
  EquipmentCategory,
  SupplyCategory,
  Equipment,
  EquipmentHistory,
  Supply,
  SupplyLot,
  InventoryStock,
  StockTransaction,
  ImportReceipt,
  ImportReceiptDetail,
  AllocationRequest,
  AllocationRequestDetail,
  BorrowRequest,
  BorrowDetail,
  TransferReceipt,
  TransferDetail,
  RepairRequest,
  InventoryCheck,
  InventoryCheckDetail,
  DisposalReceipt,
  DisposalDetail,
  Notification,
};

