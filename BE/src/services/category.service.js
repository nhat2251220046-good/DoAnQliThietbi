import { Op } from 'sequelize';
import {
  EquipmentCategory,
  SupplyCategory,
  Unit,
  Supplier,
  Department,
  Room,
  SchoolYear,
  Warehouse,
  StorageLocation,
  User,
} from '../models/index.js';
import AppError from '../utils/appError.js';
import { getPaginationParams, buildPaginationMeta } from '../utils/pagination.js';

const CATEGORY_MODELS = {
  'equipment-categories': {
    model: EquipmentCategory,
    name: 'Loại thiết bị',
    searchFields: ['code', 'name', 'description'],
    include: [{ model: EquipmentCategory, as: 'parent', attributes: ['id', 'code', 'name'] }],
  },
  'supply-categories': {
    model: SupplyCategory,
    name: 'Loại vật tư',
    searchFields: ['code', 'name', 'description'],
    include: [],
  },
  units: {
    model: Unit,
    name: 'Đơn vị tính',
    searchFields: ['code', 'name', 'description'],
    include: [],
  },
  suppliers: {
    model: Supplier,
    name: 'Nhà cung cấp',
    searchFields: ['code', 'name', 'tax_code', 'contact_person', 'phone', 'email'],
    include: [],
  },
  departments: {
    model: Department,
    name: 'Phòng ban / Bộ môn',
    searchFields: ['code', 'name', 'location', 'email'],
    include: [],
  },
  rooms: {
    model: Room,
    name: 'Phòng học / Phòng chức năng',
    searchFields: ['code', 'name', 'building', 'description'],
    include: [
      { model: Department, as: 'department', attributes: ['id', 'code', 'name'] },
      { model: User, as: 'manager', attributes: ['id', 'employee_code', 'full_name', 'phone'] },
    ],
  },
  'school-years': {
    model: SchoolYear,
    name: 'Năm học',
    searchFields: ['code', 'name', 'description'],
    include: [],
  },
  warehouses: {
    model: Warehouse,
    name: 'Kho lưu trữ',
    searchFields: ['code', 'name', 'location'],
    include: [
      { model: User, as: 'manager', attributes: ['id', 'employee_code', 'full_name', 'phone'] },
      { model: StorageLocation, as: 'storageLocations' },
    ],
  },
  'storage-locations': {
    model: StorageLocation,
    name: 'Vị trí lưu trữ (Kệ/Tủ)',
    searchFields: ['code', 'name', 'zone', 'shelf', 'bin'],
    include: [{ model: Warehouse, as: 'warehouse', attributes: ['id', 'code', 'name'] }],
  },
};

export class CategoryService {
  static getResourceConfig(resourceType) {
    const config = CATEGORY_MODELS[resourceType];
    if (!config) {
      throw AppError.badRequest(
        `Danh mục '${resourceType}' không hợp lệ. Hỗ trợ: ${Object.keys(CATEGORY_MODELS).join(', ')}`
      );
    }
    return config;
  }

  /**
   * Lấy danh sách bản ghi của một danh mục (DM01 -> DM09)
   */
  static async list(resourceType, query = {}) {
    const config = CategoryService.getResourceConfig(resourceType);
    const { page, limit, offset } = getPaginationParams(query, 50);
    const where = {};

    if (query.search) {
      const kw = `%${query.search.trim()}%`;
      where[Op.or] = config.searchFields.map((field) => ({
        [field]: { [Op.like]: kw },
      }));
    }

    if (query.is_active !== undefined && config.model.rawAttributes.is_active) {
      where.is_active = query.is_active === 'true' || query.is_active === true;
    }
    if (query.status && config.model.rawAttributes.status) {
      where.status = query.status;
    }
    if (query.department_id && config.model.rawAttributes.department_id) {
      where.department_id = query.department_id;
    }
    if (query.warehouse_id && config.model.rawAttributes.warehouse_id) {
      where.warehouse_id = query.warehouse_id;
    }
    if (query.room_type && config.model.rawAttributes.room_type) {
      where.room_type = query.room_type;
    }

    const { count, rows } = await config.model.findAndCountAll({
      where,
      include: config.include,
      order: [['id', 'ASC']],
      distinct: true,
      limit,
      offset,
    });

    return {
      items: rows,
      resourceName: config.name,
      meta: buildPaginationMeta(count, page, limit),
    };
  }

  /**
   * Lấy chi tiết 1 bản ghi danh mục
   */
  static async getById(resourceType, id) {
    const config = CategoryService.getResourceConfig(resourceType);
    const item = await config.model.findByPk(id, {
      include: config.include,
    });

    if (!item) {
      throw AppError.notFound(`Không tìm thấy ${config.name} với ID = ${id}`);
    }

    return item;
  }

  /**
   * Thêm mới bản ghi danh mục
   */
  static async create(resourceType, payload) {
    const config = CategoryService.getResourceConfig(resourceType);

    if (payload.code) {
      const existing = await config.model.findOne({ where: { code: payload.code } });
      if (existing) {
        throw AppError.conflict(`Mã ${config.name} (${payload.code}) đã tồn tại`);
      }
    }

    if (resourceType === 'school-years' && payload.is_current) {
      await SchoolYear.update({ is_current: false }, { where: { is_current: true } });
    }

    const created = await config.model.create(payload);
    return CategoryService.getById(resourceType, created.id);
  }

  /**
   * Cập nhật bản ghi danh mục
   */
  static async update(resourceType, id, payload) {
    const config = CategoryService.getResourceConfig(resourceType);
    const item = await config.model.findByPk(id);

    if (!item) {
      throw AppError.notFound(`Không tìm thấy ${config.name} với ID = ${id}`);
    }

    if (payload.code && payload.code !== item.code) {
      const existing = await config.model.findOne({
        where: { code: payload.code, id: { [Op.ne]: id } },
      });
      if (existing) {
        throw AppError.conflict(`Mã ${config.name} (${payload.code}) đã tồn tại`);
      }
    }

    if (resourceType === 'school-years' && payload.is_current) {
      await SchoolYear.update(
        { is_current: false },
        { where: { id: { [Op.ne]: id } } }
      );
    }

    await item.update(payload);
    return CategoryService.getById(resourceType, id);
  }

  /**
   * Ngừng sử dụng hoặc xóa mềm danh mục theo quy tắc QĐ10
   */
  static async deactivate(resourceType, id) {
    const config = CategoryService.getResourceConfig(resourceType);
    const item = await config.model.findByPk(id);

    if (!item) {
      throw AppError.notFound(`Không tìm thấy ${config.name} với ID = ${id}`);
    }

    if (config.model.rawAttributes.is_active) {
      await item.update({ is_active: false });
    } else if (config.model.rawAttributes.status) {
      await item.update({ status: 'CLOSED' });
    }

    return item;
  }

  /**
   * Xóa danh mục (Nếu đã phát sinh dữ liệu ràng buộc khóa ngoại thì tự động chuyển sang ngừng sử dụng theo QĐ10)
   */
  static async remove(resourceType, id) {
    const config = CategoryService.getResourceConfig(resourceType);
    const item = await config.model.findByPk(id);

    if (!item) {
      throw AppError.notFound(`Không tìm thấy ${config.name} với ID = ${id}`);
    }

    try {
      await item.destroy();
      return { id: Number(id), deleted: true, mode: 'HARD_DELETE' };
    } catch (err) {
      // Nếu vướng ràng buộc giao dịch, áp dụng QĐ10 ngừng sử dụng
      const deactivated = await CategoryService.deactivate(resourceType, id);
      return { id: Number(id), deleted: false, mode: 'SOFT_DEACTIVATE', item: deactivated };
    }
  }
}

export default CategoryService;
