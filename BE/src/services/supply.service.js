import { Op } from 'sequelize';
import {
  sequelize,
  Supply,
  SupplyCategory,
  Unit,
  SupplyLot,
  InventoryStock,
  StockTransaction,
  Warehouse,
  StorageLocation,
  Supplier,
  User,
} from '../models/index.js';
import AppError from '../utils/appError.js';
import { getPaginationParams, buildPaginationMeta, generateCode } from '../utils/pagination.js';
import AuthService from './auth.service.js';

export class SupplyService {
  /**
   * Danh sách vật tư tiêu hao kèm tổng tồn kho hiện tại (VT03, VT04)
   */
  static async getSupplies(query = {}) {
    const { page, limit, offset } = getPaginationParams(query);
    const where = {};

    if (query.search) {
      const kw = `%${query.search.trim()}%`;
      where[Op.or] = [
        { supply_code: { [Op.like]: kw } },
        { name: { [Op.like]: kw } },
        { brand: { [Op.like]: kw } },
        { specifications: { [Op.like]: kw } },
      ];
    }

    if (query.category_id) where.category_id = query.category_id;
    if (query.is_active !== undefined) {
      where.is_active = query.is_active === 'true' || query.is_active === true;
    }

    const { count, rows } = await Supply.findAndCountAll({
      where,
      include: [
        { model: SupplyCategory, as: 'category', attributes: ['id', 'code', 'name'] },
        { model: Unit, as: 'unit', attributes: ['id', 'code', 'name'] },
        {
          model: InventoryStock,
          as: 'stocks',
          required: Boolean(query.warehouse_id),
          where: query.warehouse_id ? { warehouse_id: query.warehouse_id } : undefined,
          include: [{ model: Warehouse, as: 'warehouse', attributes: ['id', 'code', 'name'] }],
        },
      ],
      distinct: true,
      order: [['id', 'ASC']],
      limit,
      offset,
    });

    const formatted = rows.map((supply) => {
      const json = supply.toJSON();
      const totalQuantity = (json.stocks || []).reduce((sum, s) => sum + Number(s.quantity || 0), 0);
      const totalAvailable = (json.stocks || []).reduce(
        (sum, s) => sum + Number(s.available_quantity || 0),
        0
      );
      return {
        ...json,
        total_quantity: totalQuantity,
        total_available: totalAvailable,
        is_low_stock: totalAvailable <= Number(json.min_stock_level || 0),
      };
    });

    return {
      supplies: formatted,
      meta: buildPaginationMeta(count, page, limit),
    };
  }

  /**
   * Xem chi tiết vật tư kèm tồn kho từng kho và danh sách lô hàng (VT04, VT05)
   */
  static async getSupplyById(id) {
    const supply = await Supply.findByPk(id, {
      include: [
        { model: SupplyCategory, as: 'category' },
        { model: Unit, as: 'unit' },
        {
          model: InventoryStock,
          as: 'stocks',
          include: [
            { model: Warehouse, as: 'warehouse', attributes: ['id', 'code', 'name'] },
            { model: StorageLocation, as: 'storageLocation', attributes: ['id', 'code', 'name'] },
          ],
        },
        {
          model: SupplyLot,
          as: 'lots',
          where: { status: { [Op.ne]: 'DEPLETED' } },
          required: false,
          include: [{ model: Warehouse, as: 'warehouse', attributes: ['id', 'code', 'name'] }],
        },
      ],
    });

    if (!supply) {
      throw AppError.notFound('Không tìm thấy vật tư');
    }

    return supply;
  }

  /**
   * Thêm vật tư mới (VT01, VT06)
   */
  static async createSupply(payload, actor) {
    const supply_code = payload.supply_code || generateCode('VT');

    const existing = await Supply.findOne({ where: { supply_code } });
    if (existing) {
      throw AppError.conflict(`Mã vật tư (${supply_code}) đã tồn tại`);
    }

    // Chỉ tạo danh mục vật tư, không tạo tồn kho.
    // Tồn kho được nhập qua phiếu nhập kho (NK08) hoặc điều chỉnh tồn (VT09).
    const { warehouse_id, initial_quantity, manufacturing_date, expiry_date, ...supplyData } = payload;

    const created = await Supply.create({ ...supplyData, supply_code });

    await AuthService.logAudit({
      user_id: actor?.id,
      action: 'CREATE_SUPPLY',
      module: 'SUPPLY',
      entity_type: 'Supply',
      entity_id: created.id,
      description: `Thêm mới vật tư: ${created.name} (${created.supply_code})`,
    });

    return SupplyService.getSupplyById(created.id);
  }

  /**
   * Cập nhật thông tin vật tư và định mức tồn tối thiểu (VT02, VT06)
   */
  static async updateSupply(id, payload, actor) {
    const supply = await Supply.findByPk(id);
    if (!supply) {
      throw AppError.notFound('Không tìm thấy vật tư');
    }

    await supply.update(payload);

    await AuthService.logAudit({
      user_id: actor?.id,
      action: 'UPDATE_SUPPLY',
      module: 'SUPPLY',
      entity_type: 'Supply',
      entity_id: supply.id,
      description: `Cập nhật vật tư: ${supply.name} (${supply.supply_code})`,
    });

    return SupplyService.getSupplyById(id);
  }

  /**
   * Ngừng sử dụng / Xóa mềm vật tư (QĐ10)
   */
  static async deactivateSupply(id, actor) {
    const supply = await Supply.findByPk(id);
    if (!supply) {
      throw AppError.notFound('Không tìm thấy vật tư');
    }

    await supply.update({ is_active: false });

    await AuthService.logAudit({
      user_id: actor?.id,
      action: 'DEACTIVATE_SUPPLY',
      module: 'SUPPLY',
      entity_type: 'Supply',
      entity_id: supply.id,
      description: `Ngừng sử dụng vật tư: ${supply.name} (${supply.supply_code})`,
    });

    return SupplyService.getSupplyById(id);
  }

  /**
   * Xóa hẳn vật tư (chỉ khi chưa phát sinh giao dịch)
   */
  static async deleteSupply(id, actor) {
    const supply = await Supply.findByPk(id);
    if (!supply) {
      throw AppError.notFound('Không tìm thấy vật tư');
    }

    const info = `${supply.name} (${supply.supply_code})`;
    try {
      await supply.destroy();
    } catch (err) {
      throw AppError.conflict(
        `Vật tư "${info}" đã phát sinh giao dịch nên không thể xóa. Hãy dùng nút "Ngừng sử dụng".`
      );
    }

    await AuthService.logAudit({
      user_id: actor?.id,
      action: 'DELETE_SUPPLY',
      module: 'SUPPLY',
      entity_type: 'Supply',
      entity_id: Number(id),
      description: `Xóa vật tư: ${info}`,
    });

    return { id, deleted: true };
  }

  /**
   * Tra cứu tồn kho chi tiết theo từng kho & vật tư (VT04)
   */
  static async getInventoryStocks(query = {}) {
    const { page, limit, offset } = getPaginationParams(query, 20);
    const where = {};

    if (query.warehouse_id) where.warehouse_id = query.warehouse_id;
    if (query.supply_id) where.supply_id = query.supply_id;

    const supplyWhere = {};
    if (query.category_id) supplyWhere.category_id = query.category_id;
    if (query.search) {
      const kw = `%${query.search.trim()}%`;
      supplyWhere[Op.or] = [
        { supply_code: { [Op.like]: kw } },
        { name: { [Op.like]: kw } },
      ];
    }

    const { count, rows } = await InventoryStock.findAndCountAll({
      where,
      include: [
        {
          model: Supply,
          as: 'supply',
          where: Object.keys(supplyWhere).length ? supplyWhere : undefined,
          include: [
            { model: SupplyCategory, as: 'category', attributes: ['id', 'code', 'name'] },
            { model: Unit, as: 'unit', attributes: ['id', 'code', 'name'] },
          ],
        },
        { model: Warehouse, as: 'warehouse', attributes: ['id', 'code', 'name', 'location'] },
        { model: StorageLocation, as: 'storageLocation', attributes: ['id', 'code', 'name', 'shelf'] },
      ],
      order: [['warehouse_id', 'ASC'], ['supply_id', 'ASC']],
      limit,
      offset,
    });

    return {
      stocks: rows,
      meta: buildPaginationMeta(count, page, limit),
    };
  }

  /**
   * Danh sách cảnh báo vật tư chạm hoặc dưới ngưỡng tồn tối thiểu (VT06, VT07)
   */
  static async getLowStockAlerts() {
    const supplies = await Supply.findAll({
      where: { is_active: true },
      include: [
        { model: SupplyCategory, as: 'category', attributes: ['id', 'code', 'name'] },
        { model: Unit, as: 'unit', attributes: ['id', 'code', 'name'] },
        {
          model: InventoryStock,
          as: 'stocks',
          include: [{ model: Warehouse, as: 'warehouse', attributes: ['id', 'code', 'name'] }],
        },
      ],
    });

    const alerts = [];
    for (const s of supplies) {
      const totalAvailable = (s.stocks || []).reduce(
        (sum, st) => sum + Number(st.available_quantity || 0),
        0
      );
      if (totalAvailable <= Number(s.min_stock_level || 0)) {
        alerts.push({
          supply_id: s.id,
          supply_code: s.supply_code,
          name: s.name,
          category: s.category?.name,
          unit: s.unit?.name,
          min_stock_level: s.min_stock_level,
          current_available: totalAvailable,
          shortage_amount: Math.max(0, Number(s.min_stock_level) - totalAvailable),
          stocks_by_warehouse: s.stocks,
        });
      }
    }

    return alerts;
  }

  /**
   * Quản lý danh sách lô hàng vật tư & hạn sử dụng (VT05, QĐ02)
   */
  static async getSupplyLots(query = {}) {
    const { page, limit, offset } = getPaginationParams(query, 20);
    const where = {};

    if (query.supply_id) where.supply_id = query.supply_id;
    if (query.warehouse_id) where.warehouse_id = query.warehouse_id;
    if (query.status) where.status = query.status;
    if (query.expiring_soon === 'true') {
      const next30Days = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
        .toISOString()
        .slice(0, 10);
      where.expiry_date = { [Op.lte]: next30Days };
      where.remaining_quantity = { [Op.gt]: 0 };
    }

    const { count, rows } = await SupplyLot.findAndCountAll({
      where,
      include: [
        {
          model: Supply,
          as: 'supply',
          attributes: ['id', 'supply_code', 'name'],
          include: [{ model: Unit, as: 'unit', attributes: ['name'] }],
        },
        { model: Warehouse, as: 'warehouse', attributes: ['id', 'code', 'name'] },
        { model: Supplier, as: 'supplier', attributes: ['id', 'code', 'name'] },
      ],
      order: [['expiry_date', 'ASC'], ['id', 'DESC']],
      limit,
      offset,
    });

    return {
      lots: rows,
      meta: buildPaginationMeta(count, page, limit),
    };
  }

  /**
   * Chuyển kho vật tư giữa 2 kho (VT08, QĐ05)
   */
  static async transferBetweenWarehouses(payload, actor) {
    const {
      from_warehouse_id,
      to_warehouse_id,
      supply_id,
      quantity,
      reason,
      approved_by,
    } = payload;

    if (Number(from_warehouse_id) === Number(to_warehouse_id)) {
      throw AppError.badRequest('Kho xuất và kho nhập không được trùng nhau');
    }

    const transferQty = Number(quantity);
    if (transferQty <= 0) {
      throw AppError.badRequest('Số lượng chuyển kho phải lớn hơn 0');
    }

    return sequelize.transaction(async (t) => {
      const sourceStock = await InventoryStock.findOne({
        where: { warehouse_id: from_warehouse_id, supply_id },
        lock: t.LOCK.UPDATE,
        transaction: t,
      });

      if (!sourceStock || Number(sourceStock.available_quantity) < transferQty) {
        throw AppError.badRequest(
          `Tồn kho khả dụng tại kho nguồn không đủ để chuyển (Hiện có: ${
            sourceStock?.available_quantity || 0
          }, Yêu cầu: ${transferQty}) (QĐ05)`,
          'INSUFFICIENT_STOCK'
        );
      }

      let targetStock = await InventoryStock.findOne({
        where: { warehouse_id: to_warehouse_id, supply_id },
        lock: t.LOCK.UPDATE,
        transaction: t,
      });

      if (!targetStock) {
        targetStock = await InventoryStock.create(
          {
            warehouse_id: to_warehouse_id,
            supply_id,
            quantity: 0,
            reserved_quantity: 0,
            available_quantity: 0,
          },
          { transaction: t }
        );
      }

      const srcBefore = Number(sourceStock.quantity);
      const srcAfter = srcBefore - transferQty;
      await sourceStock.update(
        {
          quantity: srcAfter,
          available_quantity: Number(sourceStock.available_quantity) - transferQty,
          last_updated_at: new Date(),
        },
        { transaction: t }
      );

      const dstBefore = Number(targetStock.quantity);
      const dstAfter = dstBefore + transferQty;
      await targetStock.update(
        {
          quantity: dstAfter,
          available_quantity: Number(targetStock.available_quantity) + transferQty,
          last_updated_at: new Date(),
        },
        { transaction: t }
      );

      const refCode = generateCode('CK');

      const outTx = await StockTransaction.create(
        {
          transaction_code: `${refCode}-OUT`,
          warehouse_id: from_warehouse_id,
          supply_id,
          transaction_type: 'TRANSFER_OUT',
          quantity_change: -transferQty,
          quantity_before: srcBefore,
          quantity_after: srcAfter,
          reference_type: 'WAREHOUSE_TRANSFER',
          reference_code: refCode,
          reason: reason || `Chuyển vật tư sang kho ID #${to_warehouse_id}`,
          performed_by: actor?.id,
          approved_by: approved_by || actor?.id,
        },
        { transaction: t }
      );

      const inTx = await StockTransaction.create(
        {
          transaction_code: `${refCode}-IN`,
          warehouse_id: to_warehouse_id,
          supply_id,
          transaction_type: 'TRANSFER_IN',
          quantity_change: transferQty,
          quantity_before: dstBefore,
          quantity_after: dstAfter,
          reference_type: 'WAREHOUSE_TRANSFER',
          reference_code: refCode,
          reason: reason || `Nhận vật tư chuyển từ kho ID #${from_warehouse_id}`,
          performed_by: actor?.id,
          approved_by: approved_by || actor?.id,
        },
        { transaction: t }
      );

      return {
        reference_code: refCode,
        sourceStock,
        targetStock,
        transactions: [outTx, inTx],
      };
    });
  }

  /**
   * Điều chỉnh tồn kho theo biên bản và quyền phê duyệt (VT09, QĐ09)
   */
  static async adjustStock(payload, actor) {
    const {
      warehouse_id,
      supply_id,
      lot_id,
      actual_quantity,
      reason,
      reference_code,
      approved_by,
    } = payload;

    if (!reason || reason.trim().length < 5) {
      throw AppError.badRequest('Điều chỉnh tồn kho bắt buộc phải có lý do và biên bản rõ ràng (QĐ09)');
    }

    return sequelize.transaction(async (t) => {
      let stock = await InventoryStock.findOne({
        where: { warehouse_id, supply_id },
        lock: t.LOCK.UPDATE,
        transaction: t,
      });

      if (!stock) {
        stock = await InventoryStock.create(
          {
            warehouse_id,
            supply_id,
            quantity: 0,
            reserved_quantity: 0,
            available_quantity: 0,
          },
          { transaction: t }
        );
      }

      const qtyBefore = Number(stock.quantity);
      const qtyAfter = Number(actual_quantity);
      const qtyChange = qtyAfter - qtyBefore;

      const newAvailable = Math.max(0, qtyAfter - Number(stock.reserved_quantity || 0));

      await stock.update(
        {
          quantity: qtyAfter,
          available_quantity: newAvailable,
          last_updated_at: new Date(),
        },
        { transaction: t }
      );

      const txRecord = await StockTransaction.create(
        {
          transaction_code: generateCode('DCK'),
          warehouse_id,
          supply_id,
          lot_id: lot_id || null,
          transaction_type: 'ADJUSTMENT',
          quantity_change: qtyChange,
          quantity_before: qtyBefore,
          quantity_after: qtyAfter,
          reference_type: 'MANUAL_ADJUSTMENT',
          reference_code: reference_code || generateCode('BBDC'),
          reason,
          performed_by: actor?.id,
          approved_by: approved_by || actor?.id,
        },
        { transaction: t }
      );

      await AuthService.logAudit({
        user_id: actor?.id,
        action: 'ADJUST_STOCK',
        module: 'SUPPLY',
        entity_type: 'InventoryStock',
        entity_id: stock.id,
        description: `Điều chỉnh tồn kho vật tư #${supply_id} tại kho #${warehouse_id}: ${qtyBefore} -> ${qtyAfter}. Lý do: ${reason}`,
      });

      return {
        stock,
        transaction: txRecord,
      };
    });
  }

  /**
   * Tra cứu lịch sử biến động tồn kho vật tư (VT10)
   */
  static async getStockTransactions(query = {}) {
    const { page, limit, offset } = getPaginationParams(query, 20);
    const where = {};

    if (query.warehouse_id) where.warehouse_id = query.warehouse_id;
    if (query.supply_id) where.supply_id = query.supply_id;
    if (query.transaction_type) where.transaction_type = query.transaction_type;
    if (query.from_date || query.to_date) {
      where.transaction_date = {};
      if (query.from_date) where.transaction_date[Op.gte] = new Date(query.from_date);
      if (query.to_date) where.transaction_date[Op.lte] = new Date(`${query.to_date}T23:59:59`);
    }

    const { count, rows } = await StockTransaction.findAndCountAll({
      where,
      include: [
        {
          model: Supply,
          as: 'supply',
          attributes: ['id', 'supply_code', 'name'],
          include: [{ model: Unit, as: 'unit', attributes: ['code', 'name'] }],
        },
        { model: Warehouse, as: 'warehouse', attributes: ['id', 'code', 'name'] },
        { model: SupplyLot, as: 'lot', attributes: ['id', 'lot_number', 'expiry_date'] },
        { model: User, as: 'performer', attributes: ['id', 'employee_code', 'full_name'] },
        { model: User, as: 'approver', attributes: ['id', 'employee_code', 'full_name'] },
      ],
      order: [['transaction_date', 'DESC'], ['id', 'DESC']],
      limit,
      offset,
    });

    return {
      transactions: rows,
      meta: buildPaginationMeta(count, page, limit),
    };
  }
}

export default SupplyService;
