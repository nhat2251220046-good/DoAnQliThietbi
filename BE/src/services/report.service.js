import { Op, fn, col } from 'sequelize';
import {
  Equipment,
  EquipmentCategory,
  Department,
  Room,
  Warehouse,
  Supply,
  SupplyCategory,
  InventoryStock,
  SupplyLot,
  ImportReceipt,
  Supplier,
  AllocationRequest,
  BorrowRequest,
  RepairRequest,
  InventoryCheck,
  InventoryCheckDetail,
  DisposalReceipt,
  User,
} from '../models/index.js';
import SupplyService from './supply.service.js';

export class ReportService {
  /**
   * Số liệu tổng hợp công khai phục vụ Landing Page (không yêu cầu đăng nhập)
   */
  static async getPublicSummary() {
    const [
      totalEquipments,
      totalSupplies,
      totalRooms,
      totalWarehouses,
      totalDepartments,
      assetValuation,
      totalUsers,
    ] = await Promise.all([
      Equipment.count({ where: { status: { [Op.notIn]: ['LIQUIDATED', 'INACTIVE'] } } }),
      Supply.count({ where: { is_active: true } }),
      Room.count({ where: { status: 'ACTIVE' } }),
      Warehouse.count({ where: { is_active: true } }),
      Department.count({ where: { is_active: true } }),
      Equipment.findOne({
        where: { status: { [Op.notIn]: ['LIQUIDATED', 'INACTIVE'] } },
        attributes: [
          [fn('SUM', col('origin_price')), 'total_origin_price'],
          [fn('SUM', col('residual_value')), 'total_residual_value'],
        ],
        raw: true,
      }),
      User.count({ where: { status: 'ACTIVE' } }),
    ]);

    return {
      totalEquipments,
      totalSupplies,
      totalRooms,
      totalWarehouses,
      totalDepartments,
      totalUsers,
      totalOriginPrice: Number(assetValuation?.total_origin_price || 0),
      totalResidualValue: Number(assetValuation?.total_residual_value || 0),
    };
  }

  /**
   * BC01, BC02, BC03, BC04, BC05: Dashboard tổng quan & Thống kê thiết bị theo trạng thái, loại, phòng ban, giá trị tài sản
   */
  static async getDashboardOverview(query = {}, user = null) {
    const eqWhere = {};
    const isScopedRole = user && ['TEACHER', 'DEPARTMENT_HEAD'].includes(user.roleCode);

    if (isScopedRole) {
      const orConds = [{ assigned_to: user.id }];
      if (user.department_id) {
        orConds.push({ department_id: user.department_id });
      }
      eqWhere[Op.or] = orConds;
    } else if (query.department_id) {
      eqWhere.department_id = query.department_id;
    }
    if (query.warehouse_id) eqWhere.warehouse_id = query.warehouse_id;
    if (query.category_id) eqWhere.category_id = query.category_id;
    if (query.school_year_id) eqWhere.school_year_id = query.school_year_id;

    // 1. BC01 & BC03: Tổng quan thiết bị theo trạng thái
    const byStatus = await Equipment.findAll({
      where: eqWhere,
      attributes: [
        'status',
        [fn('COUNT', col('id')), 'count'],
        [fn('SUM', col('origin_price')), 'total_origin_price'],
        [fn('SUM', col('residual_value')), 'total_residual_value'],
      ],
      group: ['status'],
      raw: true,
    });

    // 2. BC02: Thiết bị theo nhóm/loại thiết bị
    const byCategory = await Equipment.findAll({
      where: eqWhere,
      attributes: [
        'category_id',
        [fn('COUNT', col('Equipment.id')), 'count'],
        [fn('SUM', col('origin_price')), 'total_origin_price'],
        [fn('SUM', col('residual_value')), 'total_residual_value'],
      ],
      include: [
        {
          model: EquipmentCategory,
          as: 'category',
          attributes: ['code', 'name'],
        },
      ],
      group: ['category_id', 'category.id'],
    });

    // 3. BC04: Thiết bị theo phòng ban / bộ môn
    const byDepartment = await Equipment.findAll({
      where: eqWhere,
      attributes: [
        'department_id',
        [fn('COUNT', col('Equipment.id')), 'count'],
        [fn('SUM', col('origin_price')), 'total_origin_price'],
      ],
      include: [
        {
          model: Department,
          as: 'department',
          attributes: ['code', 'name'],
        },
      ],
      group: ['department_id', 'department.id'],
    });

    // 4. BC05: Tổng giá trị tài sản & khấu hao
    const assetValuation = await Equipment.findOne({
      where: {
        ...eqWhere,
        status: { [Op.notIn]: ['LIQUIDATED', 'INACTIVE'] },
      },
      attributes: [
        [fn('COUNT', col('id')), 'active_equipment_count'],
        [fn('SUM', col('origin_price')), 'total_origin_price'],
        [fn('SUM', col('accumulated_depreciation')), 'total_accumulated_depreciation'],
        [fn('SUM', col('residual_value')), 'total_residual_value'],
      ],
      raw: true,
    });

    // 5. Các yêu cầu đang chờ duyệt & cảnh báo nhanh
    const allocPendingWhere = { status: 'PENDING' };
    const borrowPendingWhere = { status: 'PENDING' };
    const overdueWhere = {
      [Op.or]: [
        { status: 'OVERDUE' },
        { status: 'BORROWING', expected_return_date: { [Op.lt]: new Date() } },
      ],
    };
    const repairOpenWhere = {
      status: { [Op.in]: ['NEW', 'RECEIVED', 'IN_PROGRESS', 'WAITING_ACCEPTANCE'] },
    };

    if (isScopedRole) {
      const allocScope = [{ requested_by: user.id }, { receiver_id: user.id }];
      const borrowScope = [{ borrower_id: user.id }];
      if (user.department_id) {
        allocScope.push({ department_id: user.department_id });
        borrowScope.push({ department_id: user.department_id });
      }
      allocPendingWhere[Op.and] = [{ [Op.or]: allocScope }];
      borrowPendingWhere[Op.and] = [{ [Op.or]: borrowScope }];
      overdueWhere[Op.and] = [{ [Op.or]: borrowScope }];
      repairOpenWhere.reported_by = user.id;
    }

    const [
      pendingImports,
      pendingAllocations,
      pendingBorrows,
      overdueBorrows,
      openRepairs,
      lowStockAlerts,
    ] = await Promise.all([
      isScopedRole ? 0 : ImportReceipt.count({ where: { status: 'PENDING' } }),
      AllocationRequest.count({ where: allocPendingWhere }),
      BorrowRequest.count({ where: borrowPendingWhere }),
      BorrowRequest.count({ where: overdueWhere }),
      RepairRequest.count({ where: repairOpenWhere }),
      SupplyService.getLowStockAlerts(),
    ]);

    return {
      assetValuation: {
        active_equipment_count: Number(assetValuation?.active_equipment_count || 0),
        total_origin_price: Number(assetValuation?.total_origin_price || 0),
        total_accumulated_depreciation: Number(assetValuation?.total_accumulated_depreciation || 0),
        total_residual_value: Number(assetValuation?.total_residual_value || 0),
      },
      equipmentsByStatus: byStatus,
      equipmentsByCategory: byCategory,
      equipmentsByDepartment: byDepartment,
      pendingCounters: {
        pendingImports,
        pendingAllocations,
        pendingBorrows,
        overdueBorrows,
        openRepairs,
        lowStockCount: lowStockAlerts.length,
      },
      lowStockPreview: lowStockAlerts.slice(0, 10),
    };
  }

  /**
   * BC06, BC07, BC08, BC09: Báo cáo Nhập kho, Xuất kho / Cấp phát và Tồn kho vật tư
   */
  static async getInventoryAndWarehouseReport(query = {}) {
    const dateFilter = {};
    if (query.from_date || query.to_date) {
      if (query.from_date) dateFilter[Op.gte] = new Date(query.from_date);
      if (query.to_date) dateFilter[Op.lte] = new Date(`${query.to_date}T23:59:59`);
    }

    const importWhere = {};
    if (query.warehouse_id) importWhere.warehouse_id = query.warehouse_id;
    if (query.supplier_id) importWhere.supplier_id = query.supplier_id;
    if (Object.keys(dateFilter).length) importWhere.created_at = dateFilter;

    // BC06: Tổng hợp phiếu nhập kho
    const importSummary = await ImportReceipt.findAll({
      where: importWhere,
      attributes: [
        'status',
        [fn('COUNT', col('ImportReceipt.id')), 'receipt_count'],
        [fn('SUM', col('total_amount')), 'total_amount'],
      ],
      group: ['status'],
      raw: true,
    });

    const importsBySupplier = await ImportReceipt.findAll({
      where: { ...importWhere, status: 'COMPLETED' },
      attributes: [
        'supplier_id',
        [fn('COUNT', col('ImportReceipt.id')), 'receipt_count'],
        [fn('SUM', col('total_amount')), 'total_amount'],
      ],
      include: [{ model: Supplier, as: 'supplier', attributes: ['code', 'name'] }],
      group: ['supplier_id', 'supplier.id'],
    });

    // BC07 & BC09: Tổng hợp xuất kho / cấp phát theo đơn vị
    const allocationWhere = {};
    if (query.warehouse_id) allocationWhere.warehouse_id = query.warehouse_id;
    if (query.department_id) allocationWhere.department_id = query.department_id;
    if (Object.keys(dateFilter).length) allocationWhere.created_at = dateFilter;

    const allocationsByDepartment = await AllocationRequest.findAll({
      where: allocationWhere,
      attributes: [
        'department_id',
        'status',
        [fn('COUNT', col('AllocationRequest.id')), 'request_count'],
      ],
      include: [{ model: Department, as: 'department', attributes: ['code', 'name'] }],
      group: ['department_id', 'status', 'department.id'],
    });

    // BC08: Báo cáo tồn kho hiện tại theo kho, vật tư và lô
    const stockWhere = {};
    if (query.warehouse_id) stockWhere.warehouse_id = query.warehouse_id;

    const currentStocks = await InventoryStock.findAll({
      where: stockWhere,
      include: [
        {
          model: Supply,
          as: 'supply',
          attributes: ['id', 'supply_code', 'name', 'standard_price', 'min_stock_level'],
          include: [{ model: SupplyCategory, as: 'category', attributes: ['name'] }],
        },
        { model: Warehouse, as: 'warehouse', attributes: ['id', 'code', 'name'] },
      ],
    });

    const activeLots = await SupplyLot.findAll({
      where: {
        ...(query.warehouse_id ? { warehouse_id: query.warehouse_id } : {}),
        remaining_quantity: { [Op.gt]: 0 },
      },
      include: [
        { model: Supply, as: 'supply', attributes: ['supply_code', 'name'] },
        { model: Warehouse, as: 'warehouse', attributes: ['code', 'name'] },
      ],
      order: [['expiry_date', 'ASC']],
    });

    return {
      importSummary,
      importsBySupplier,
      allocationsByDepartment,
      currentStocks,
      activeLots,
    };
  }

  /**
   * BC10, BC11, BC12, BC13: Báo cáo Mượn trả, Sửa chữa, Kiểm kê và Thanh lý
   */
  static async getOperationsReport(query = {}) {
    // BC10: Báo cáo mượn trả & quá hạn
    const borrowStats = await BorrowRequest.findAll({
      attributes: ['status', [fn('COUNT', col('id')), 'count']],
      group: ['status'],
      raw: true,
    });

    const overdueBorrowsList = await BorrowRequest.findAll({
      where: {
        [Op.or]: [
          { status: 'OVERDUE' },
          { status: 'BORROWING', expected_return_date: { [Op.lt]: new Date() } },
        ],
      },
      limit: 20,
      order: [['expected_return_date', 'ASC']],
    });

    // BC11: Báo cáo sửa chữa và chi phí
    const repairStats = await RepairRequest.findAll({
      attributes: [
        'status',
        'fault_category',
        [fn('COUNT', col('id')), 'repair_count'],
        [fn('SUM', col('labor_cost')), 'total_labor_cost'],
        [fn('SUM', col('parts_cost')), 'total_parts_cost'],
        [fn('SUM', col('service_cost')), 'total_service_cost'],
        [fn('SUM', col('total_cost')), 'grand_total_cost'],
      ],
      group: ['status', 'fault_category'],
      raw: true,
    });

    // BC12: Báo cáo kết quả và chênh lệch kiểm kê
    const inventoryCheckStats = await InventoryCheckDetail.findAll({
      attributes: [
        'discrepancy_type',
        [fn('COUNT', col('id')), 'item_count'],
      ],
      group: ['discrepancy_type'],
      raw: true,
    });

    const recentChecks = await InventoryCheck.findAll({
      limit: 10,
      order: [['check_date', 'DESC']],
    });

    // BC13: Báo cáo thanh lý và giá trị thu hồi
    const disposalStats = await DisposalReceipt.findAll({
      attributes: [
        'status',
        'disposal_method',
        [fn('COUNT', col('id')), 'receipt_count'],
        [fn('SUM', col('total_original_value')), 'sum_original_value'],
        [fn('SUM', col('total_residual_value')), 'sum_residual_value'],
        [fn('SUM', col('total_recovered_amount')), 'sum_recovered_amount'],
      ],
      group: ['status', 'disposal_method'],
      raw: true,
    });

    return {
      borrowReport: {
        statsByStatus: borrowStats,
        overdueBorrowsList,
      },
      repairReport: {
        statsByStatusAndFault: repairStats,
      },
      inventoryCheckReport: {
        discrepancyBreakdown: inventoryCheckStats,
        recentChecks,
      },
      disposalReport: {
        statsByMethod: disposalStats,
      },
    };
  }

  /**
   * BC14: Xuất dữ liệu báo cáo chuẩn hóa (JSON/Tabular cho Excel/PDF) theo loại báo cáo & bộ lọc (QĐ12)
   */
  static async exportReportData(query = {}) {
    const reportType = query.report_type || 'EQUIPMENTS';

    if (reportType === 'EQUIPMENTS') {
      const where = {};
      if (query.status) where.status = query.status;
      if (query.department_id) where.department_id = query.department_id;
      if (query.warehouse_id) where.warehouse_id = query.warehouse_id;
      if (query.category_id) where.category_id = query.category_id;

      const rows = await Equipment.findAll({
        where,
        include: [
          { model: EquipmentCategory, as: 'category', attributes: ['name'] },
          { model: Department, as: 'department', attributes: ['name'] },
          { model: Room, as: 'room', attributes: ['code', 'name'] },
          { model: Warehouse, as: 'warehouse', attributes: ['code', 'name'] },
        ],
        order: [['equipment_code', 'ASC']],
      });

      return {
        reportType: 'DANH SÁCH VÀ GIÁ TRỊ THIẾT BỊ TRƯỜNG HỌC',
        exportedAt: new Date(),
        totalRows: rows.length,
        columns: [
          'Mã thiết bị',
          'Tên thiết bị',
          'Số Serial',
          'Loại thiết bị',
          'Trạng thái',
          'Tình trạng',
          'Vị trí / Phòng',
          'Đơn vị quản lý',
          'Nguyên giá (VNĐ)',
          'Giá trị còn lại (VNĐ)',
        ],
        rows: rows.map((r) => ({
          equipment_code: r.equipment_code,
          name: r.name,
          serial_number: r.serial_number,
          category: r.category?.name || '',
          status: r.status,
          condition_status: r.condition_status,
          location: r.room?.name || r.warehouse?.name || '',
          department: r.department?.name || '',
          origin_price: Number(r.origin_price || 0),
          residual_value: Number(r.residual_value || 0),
        })),
      };
    }

    if (reportType === 'STOCKS') {
      const { currentStocks } = await ReportService.getInventoryAndWarehouseReport(query);
      return {
        reportType: 'BÁO CÁO TỒN KHO VẬT TƯ TIÊU HAO',
        exportedAt: new Date(),
        totalRows: currentStocks.length,
        rows: currentStocks,
      };
    }

    const overview = await ReportService.getDashboardOverview(query);
    return {
      reportType: 'BÁO CÁO TỔNG HỢP TÀI SẢN & VẬT TƯ TRƯỜNG HỌC',
      exportedAt: new Date(),
      data: overview,
    };
  }
}

export default ReportService;

