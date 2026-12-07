import { Op } from 'sequelize';
import {
  sequelize,
  Equipment,
  EquipmentHistory,
  EquipmentCategory,
  Unit,
  Supplier,
  SchoolYear,
  Warehouse,
  StorageLocation,
  Room,
  Department,
  User,
  RepairRequest,
} from '../models/index.js';
import AppError from '../utils/appError.js';
import { getPaginationParams, buildPaginationMeta, generateCode } from '../utils/pagination.js';
import AuthService from './auth.service.js';

export class EquipmentService {
  /**
   * Tính toán khấu hao lũy kế và giá trị còn lại theo phương pháp đường thẳng (TB12)
   */
  static calculateDepreciation(originPrice = 0, purchaseDate = null, depreciationYears = 5) {
    const price = Number(originPrice) || 0;
    const years = Number(depreciationYears) || 5;
    if (price <= 0 || !purchaseDate || years <= 0) {
      return {
        accumulated_depreciation: 0,
        residual_value: price,
      };
    }

    const start = new Date(purchaseDate);
    const now = new Date();
    const diffMs = Math.max(0, now.getTime() - start.getTime());
    const usedYears = diffMs / (1000 * 60 * 60 * 24 * 365.25);

    const annualDepreciation = price / years;
    const accumulated = Math.min(price, Math.round(annualDepreciation * usedYears));
    const residual = Math.max(0, price - accumulated);

    return {
      accumulated_depreciation: accumulated,
      residual_value: residual,
    };
  }

  /**
   * Danh sách thiết bị có phân trang, tìm kiếm và lọc đa tiêu chí (TB04, TB05, TB06)
   */
  static async getEquipments(query = {}) {
    const { page, limit, offset } = getPaginationParams(query);
    const where = {};

    if (query.search) {
      const kw = `%${query.search.trim()}%`;
      where[Op.or] = [
        { equipment_code: { [Op.like]: kw } },
        { name: { [Op.like]: kw } },
        { serial_number: { [Op.like]: kw } },
        { qr_code: { [Op.like]: kw } },
        { brand: { [Op.like]: kw } },
        { model: { [Op.like]: kw } },
      ];
    }

    if (query.category_id) where.category_id = query.category_id;
    if (query.status) where.status = query.status;
    if (query.condition_status) where.condition_status = query.condition_status;
    if (query.warehouse_id) where.warehouse_id = query.warehouse_id;
    if (query.room_id) where.room_id = query.room_id;
    if (query.department_id) where.department_id = query.department_id;
    if (query.assigned_to) where.assigned_to = query.assigned_to;
    if (query.school_year_id) where.school_year_id = query.school_year_id;
    if (query.supplier_id) where.supplier_id = query.supplier_id;
    if (query.is_borrowable !== undefined) {
      where.is_borrowable = query.is_borrowable === 'true' || query.is_borrowable === true;
    }
    if (query.purchase_year) {
      where.manufacture_year = Number(query.purchase_year);
    }

    const { count, rows } = await Equipment.findAndCountAll({
      where,
      include: [
        { model: EquipmentCategory, as: 'category', attributes: ['id', 'code', 'name'] },
        { model: Unit, as: 'unit', attributes: ['id', 'code', 'name'] },
        { model: Warehouse, as: 'warehouse', attributes: ['id', 'code', 'name'] },
        { model: StorageLocation, as: 'storageLocation', attributes: ['id', 'code', 'name', 'shelf'] },
        { model: Room, as: 'room', attributes: ['id', 'code', 'name', 'building', 'floor'] },
        { model: Department, as: 'department', attributes: ['id', 'code', 'name'] },
        { model: User, as: 'assignedUser', attributes: ['id', 'employee_code', 'full_name', 'phone'] },
      ],
      order: [['id', 'DESC']],
      limit,
      offset,
    });

    return {
      equipments: rows,
      meta: buildPaginationMeta(count, page, limit),
    };
  }

  /**
   * Xem chi tiết hồ sơ thiết bị, vị trí, người quản lý và lịch sử (TB07)
   */
  static async getEquipmentById(id) {
    const equipment = await Equipment.findByPk(id, {
      include: [
        { model: EquipmentCategory, as: 'category' },
        { model: Unit, as: 'unit' },
        { model: Supplier, as: 'supplier' },
        { model: SchoolYear, as: 'schoolYear' },
        { model: Warehouse, as: 'warehouse' },
        { model: StorageLocation, as: 'storageLocation' },
        { model: Room, as: 'room' },
        { model: Department, as: 'department' },
        { model: User, as: 'assignedUser', attributes: ['id', 'employee_code', 'full_name', 'email', 'phone'] },
        {
          model: EquipmentHistory,
          as: 'histories',
          limit: 20,
          order: [['event_date', 'DESC']],
          include: [
            { model: User, as: 'performer', attributes: ['id', 'full_name'] },
            { model: User, as: 'fromUser', attributes: ['id', 'full_name'] },
            { model: User, as: 'toUser', attributes: ['id', 'full_name'] },
          ],
        },
        {
          model: RepairRequest,
          as: 'repairRequests',
          limit: 10,
          order: [['id', 'DESC']],
        },
      ],
    });

    if (!equipment) {
      throw AppError.notFound('Không tìm thấy hồ sơ thiết bị');
    }

    return equipment;
  }

  /**
   * Tra cứu nhanh thiết bị bằng mã định danh, mã QR hoặc số Serial (TB09, KK05)
   */
  static async lookupByCodeOrQr(code) {
    const equipment = await Equipment.findOne({
      where: {
        [Op.or]: [
          { equipment_code: code },
          { qr_code: code },
          { serial_number: code },
        ],
      },
      include: [
        { model: EquipmentCategory, as: 'category', attributes: ['id', 'code', 'name'] },
        { model: Unit, as: 'unit', attributes: ['id', 'code', 'name'] },
        { model: Warehouse, as: 'warehouse', attributes: ['id', 'code', 'name'] },
        { model: Room, as: 'room', attributes: ['id', 'code', 'name', 'building'] },
        { model: Department, as: 'department', attributes: ['id', 'code', 'name'] },
        { model: User, as: 'assignedUser', attributes: ['id', 'employee_code', 'full_name'] },
      ],
    });

    if (!equipment) {
      throw AppError.notFound(`Không tìm thấy thiết bị nào khớp với mã/QR/Serial: ${code}`);
    }

    return equipment;
  }

  /**
   * Thêm mới hồ sơ thiết bị (TB01, TB08, TB09, TB10, TB12)
   */
  static async createEquipment(payload, actor) {
    const equipment_code = payload.equipment_code || generateCode('TB');
    const qr_code = payload.qr_code || `QR-${equipment_code}`;

    const existing = await Equipment.findOne({
      where: {
        [Op.or]: [
          { equipment_code },
          { qr_code },
          ...(payload.serial_number ? [{ serial_number: payload.serial_number }] : []),
        ],
      },
    });

    if (existing) {
      throw AppError.conflict('Mã thiết bị, Mã QR hoặc Số Serial đã tồn tại trong hệ thống (QĐ01)');
    }

    const { accumulated_depreciation, residual_value } = EquipmentService.calculateDepreciation(
      payload.origin_price,
      payload.purchase_date,
      payload.depreciation_years || 5
    );

    return sequelize.transaction(async (t) => {
      const created = await Equipment.create(
        {
          ...payload,
          equipment_code,
          qr_code,
          accumulated_depreciation,
          residual_value,
          status: payload.status || 'AVAILABLE',
          condition_status: payload.condition_status || 'GOOD',
        },
        { transaction: t }
      );

      await EquipmentHistory.create(
        {
          equipment_id: created.id,
          event_type: 'IMPORT',
          reference_code: equipment_code,
          from_status: null,
          to_status: created.status,
          to_location: payload.room_id
            ? `Phòng ID #${payload.room_id}`
            : `Kho ID #${payload.warehouse_id || 'Chưa gắn'}`,
          to_user_id: payload.assigned_to || null,
          performed_by: actor?.id || null,
          description: `Khai báo tạo mới hồ sơ thiết bị ${created.name} (${created.equipment_code})`,
        },
        { transaction: t }
      );

      await AuthService.logAudit({
        user_id: actor?.id,
        action: 'CREATE_EQUIPMENT',
        module: 'EQUIPMENT',
        entity_type: 'Equipment',
        entity_id: created.id,
        description: `Thêm thiết bị mới: ${created.name} (${created.equipment_code})`,
      });

      return created;
    });
  }

  /**
   * Cập nhật thông tin hồ sơ thiết bị (TB02, TB10, TB12)
   */
  static async updateEquipment(id, payload, actor) {
    const equipment = await Equipment.findByPk(id);
    if (!equipment) {
      throw AppError.notFound('Không tìm thấy thiết bị');
    }

    if (payload.serial_number && payload.serial_number !== equipment.serial_number) {
      const duplicateSerial = await Equipment.findOne({
        where: { serial_number: payload.serial_number, id: { [Op.ne]: id } },
      });
      if (duplicateSerial) {
        throw AppError.conflict('Số Serial này đã thuộc về một thiết bị khác');
      }
    }

    const originPrice = payload.origin_price ?? equipment.origin_price;
    const purchaseDate = payload.purchase_date ?? equipment.purchase_date;
    const depreciationYears = payload.depreciation_years ?? equipment.depreciation_years;

    const { accumulated_depreciation, residual_value } = EquipmentService.calculateDepreciation(
      originPrice,
      purchaseDate,
      depreciationYears
    );

    const oldStatus = equipment.status;
    await equipment.update({
      ...payload,
      accumulated_depreciation,
      residual_value,
    });

    if (payload.status && payload.status !== oldStatus) {
      await EquipmentHistory.create({
        equipment_id: equipment.id,
        event_type: 'STATUS_CHANGE',
        from_status: oldStatus,
        to_status: payload.status,
        performed_by: actor?.id || null,
        description: `Cập nhật trạng thái thiết bị từ ${oldStatus} sang ${payload.status}`,
      });
    }

    return EquipmentService.getEquipmentById(id);
  }

  /**
   * Xóa hồ sơ thiết bị (Nếu chưa có giao dịch ràng buộc thì xóa hoàn toàn; nếu đã có giao dịch thì chuyển INACTIVE theo QĐ10)
   */
  static async deleteEquipment(id, reason, actor) {
    const equipment = await Equipment.findByPk(id);
    if (!equipment) {
      throw AppError.notFound('Không tìm thấy thiết bị');
    }

    if (['BORROWED', 'REPAIRING'].includes(equipment.status)) {
      throw AppError.badRequest(
        `Không thể xóa thiết bị đang ở trạng thái ${equipment.status}`
      );
    }

    try {
      await sequelize.transaction(async (t) => {
        await EquipmentHistory.destroy({ where: { equipment_id: id }, transaction: t });
        await equipment.destroy({ transaction: t });
      });
      return { id, deleted: true };
    } catch (err) {
      throw AppError.conflict(
        `Thiết bị "${equipment.name}" (${equipment.equipment_code}) đã phát sinh giao dịch nên không thể xóa. Hãy dùng nút "Ngừng theo dõi".`
      );
    }
  }

  /**
   * Ngừng theo dõi thiết bị (TB03, QĐ10: Không xóa cứng dữ liệu đã phát sinh giao dịch)
   */
  static async deactivateEquipment(id, reason, actor) {
    const equipment = await Equipment.findByPk(id);
    if (!equipment) {
      throw AppError.notFound('Không tìm thấy thiết bị');
    }

    if (['BORROWED', 'REPAIRING'].includes(equipment.status)) {
      throw AppError.badRequest(
        `Không thể ngừng theo dõi thiết bị đang ở trạng thái ${equipment.status}`
      );
    }

    const oldStatus = equipment.status;
    await equipment.update({
      status: 'INACTIVE',
      notes: reason
        ? `${equipment.notes ? `${equipment.notes}\n` : ''}[Ngừng theo dõi]: ${reason}`
        : equipment.notes,
    });

    await EquipmentHistory.create({
      equipment_id: equipment.id,
      event_type: 'STATUS_CHANGE',
      from_status: oldStatus,
      to_status: 'INACTIVE',
      performed_by: actor?.id || null,
      description: `Ngừng theo dõi thiết bị. Lý do: ${reason || 'Theo yêu cầu quản lý'}`,
    });

    return EquipmentService.getEquipmentById(id);
  }

  /**
   * Lấy lịch sử vòng đời của 1 thiết bị (TB13)
   */
  static async getEquipmentHistory(equipmentId, query = {}) {
    const equipment = await Equipment.findByPk(equipmentId);
    if (!equipment) {
      throw AppError.notFound('Không tìm thấy thiết bị');
    }

    const { page, limit, offset } = getPaginationParams(query, 20);
    const where = { equipment_id: equipmentId };

    if (query.event_type) where.event_type = query.event_type;

    const { count, rows } = await EquipmentHistory.findAndCountAll({
      where,
      include: [
        { model: User, as: 'performer', attributes: ['id', 'employee_code', 'full_name'] },
        { model: User, as: 'fromUser', attributes: ['id', 'employee_code', 'full_name'] },
        { model: User, as: 'toUser', attributes: ['id', 'employee_code', 'full_name'] },
      ],
      order: [['event_date', 'DESC'], ['id', 'DESC']],
      limit,
      offset,
    });

    return {
      equipment: {
        id: equipment.id,
        equipment_code: equipment.equipment_code,
        name: equipment.name,
        status: equipment.status,
      },
      histories: rows,
      meta: buildPaginationMeta(count, page, limit),
    };
  }

  /**
   * Xuất dữ liệu in tem QR / danh sách thiết bị (TB14)
   */
  static async getQrLabelsData(query = {}) {
    const where = {};
    if (query.category_id) where.category_id = query.category_id;
    if (query.room_id) where.room_id = query.room_id;
    if (query.warehouse_id) where.warehouse_id = query.warehouse_id;
    if (query.department_id) where.department_id = query.department_id;
    if (query.ids) {
      const idList = String(query.ids)
        .split(',')
        .map((n) => parseInt(n.trim(), 10))
        .filter(Boolean);
      if (idList.length) where.id = { [Op.in]: idList };
    }

    const items = await Equipment.findAll({
      where,
      attributes: [
        'id',
        'equipment_code',
        'name',
        'serial_number',
        'qr_code',
        'brand',
        'model',
        'purchase_date',
        'status',
      ],
      include: [
        { model: EquipmentCategory, as: 'category', attributes: ['name'] },
        { model: Room, as: 'room', attributes: ['code', 'name'] },
        { model: Warehouse, as: 'warehouse', attributes: ['code', 'name'] },
        { model: Department, as: 'department', attributes: ['name'] },
      ],
      order: [['equipment_code', 'ASC']],
    });

    return items.map((item) => ({
      id: item.id,
      equipment_code: item.equipment_code,
      name: item.name,
      serial_number: item.serial_number,
      qr_code: item.qr_code,
      qr_payload: JSON.stringify({
        code: item.equipment_code,
        qr: item.qr_code,
        name: item.name,
        serial: item.serial_number,
      }),
      category_name: item.category?.name || '',
      location_name: item.room?.name || item.warehouse?.name || 'Chưa phân bổ',
      department_name: item.department?.name || '',
      purchase_date: item.purchase_date,
      status: item.status,
    }));
  }
}

export default EquipmentService;

