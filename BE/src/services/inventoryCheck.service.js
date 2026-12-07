import { Op } from 'sequelize';
import {
  sequelize,
  InventoryCheck,
  InventoryCheckDetail,
  Equipment,
  EquipmentCategory,
  EquipmentHistory,
  Supply,
  InventoryStock,
  StockTransaction,
  Warehouse,
  Department,
  Room,
  SchoolYear,
  User,
} from '../models/index.js';
import AppError from '../utils/appError.js';
import { getPaginationParams, buildPaginationMeta, generateCode } from '../utils/pagination.js';
import AuthService from './auth.service.js';
import NotificationService from './notification.service.js';

export class InventoryCheckService {
  /**
   * Danh sách các đợt kiểm kê (KK11)
   */
  static async getInventoryChecks(query = {}) {
    const { page, limit, offset } = getPaginationParams(query);
    const where = {};

    if (query.search) {
      const kw = `%${query.search.trim()}%`;
      where[Op.or] = [
        { check_code: { [Op.like]: kw } },
        { title: { [Op.like]: kw } },
      ];
    }

    if (query.status) where.status = query.status;
    if (query.scope_type) where.scope_type = query.scope_type;
    if (query.school_year_id) where.school_year_id = query.school_year_id;
    if (query.warehouse_id) where.warehouse_id = query.warehouse_id;
    if (query.department_id) where.department_id = query.department_id;
    if (query.room_id) where.room_id = query.room_id;

    const { count, rows } = await InventoryCheck.findAndCountAll({
      where,
      include: [
        { model: SchoolYear, as: 'schoolYear', attributes: ['id', 'code', 'name'] },
        { model: Warehouse, as: 'warehouse', attributes: ['id', 'code', 'name'] },
        { model: Department, as: 'department', attributes: ['id', 'code', 'name'] },
        { model: Room, as: 'room', attributes: ['id', 'code', 'name'] },
        { model: EquipmentCategory, as: 'category', attributes: ['id', 'code', 'name'] },
        { model: User, as: 'creator', attributes: ['id', 'employee_code', 'full_name'] },
        { model: User, as: 'approver', attributes: ['id', 'employee_code', 'full_name'] },
      ],
      order: [['id', 'DESC']],
      limit,
      offset,
    });

    return {
      checks: rows,
      meta: buildPaginationMeta(count, page, limit),
    };
  }

  /**
   * Xem chi tiết đợt kiểm kê kèm thống kê chênh lệch (KK06, KK07, KK08)
   */
  static async getInventoryCheckById(id) {
    const check = await InventoryCheck.findByPk(id, {
      include: [
        { model: SchoolYear, as: 'schoolYear' },
        { model: Warehouse, as: 'warehouse' },
        { model: Department, as: 'department' },
        { model: Room, as: 'room' },
        { model: EquipmentCategory, as: 'category' },
        { model: User, as: 'creator', attributes: ['id', 'employee_code', 'full_name'] },
        { model: User, as: 'approver', attributes: ['id', 'employee_code', 'full_name'] },
        {
          model: InventoryCheckDetail,
          as: 'details',
          include: [
            {
              model: Equipment,
              as: 'equipment',
              attributes: ['id', 'equipment_code', 'name', 'serial_number', 'qr_code'],
            },
            {
              model: Supply,
              as: 'supply',
              attributes: ['id', 'supply_code', 'name'],
            },
            { model: Room, as: 'systemRoom', attributes: ['id', 'code', 'name'] },
            { model: Room, as: 'actualRoom', attributes: ['id', 'code', 'name'] },
            { model: User, as: 'checker', attributes: ['id', 'employee_code', 'full_name'] },
          ],
        },
      ],
    });

    if (!check) {
      throw AppError.notFound('Không tìm thấy đợt kiểm kê');
    }

    const details = check.details || [];
    const summary = {
      totalItems: details.length,
      matched: details.filter((d) => d.discrepancy_type === 'MATCH').length,
      surplus: details.filter((d) => d.discrepancy_type === 'SURPLUS').length,
      shortage: details.filter((d) => d.discrepancy_type === 'SHORTAGE').length,
      wrongLocation: details.filter((d) => d.discrepancy_type === 'WRONG_LOCATION').length,
      damaged: details.filter((d) => d.discrepancy_type === 'DAMAGED').length,
    };

    return {
      ...check.toJSON(),
      summary,
    };
  }

  /**
   * Tạo đợt kiểm kê và tự động sinh danh sách đối chiếu tại thời điểm tạo đợt (KK01, KK02, KK03)
   */
  static async createInventoryCheck(payload, actor) {
    const check_code = payload.check_code || generateCode('KK');

    return sequelize.transaction(async (t) => {
      const created = await InventoryCheck.create(
        {
          ...payload,
          check_code,
          status: 'IN_PROGRESS',
          created_by: actor.id,
        },
        { transaction: t }
      );

      const equipmentWhere = {
        status: { [Op.notIn]: ['LIQUIDATED', 'INACTIVE'] },
      };

      if (payload.scope_type === 'WAREHOUSE' && payload.warehouse_id) {
        equipmentWhere.warehouse_id = payload.warehouse_id;
      } else if (payload.scope_type === 'DEPARTMENT' && payload.department_id) {
        equipmentWhere.department_id = payload.department_id;
      } else if (payload.scope_type === 'ROOM' && payload.room_id) {
        equipmentWhere.room_id = payload.room_id;
      } else if (payload.scope_type === 'CATEGORY' && payload.category_id) {
        equipmentWhere.category_id = payload.category_id;
      }

      const equipments = await Equipment.findAll({
        where: equipmentWhere,
        transaction: t,
      });

      const detailRows = equipments.map((eq) => ({
        inventory_check_id: created.id,
        item_type: 'EQUIPMENT',
        equipment_id: eq.id,
        supply_id: null,
        warehouse_id: eq.warehouse_id || null,
        system_quantity: 1,
        actual_quantity: 1,
        difference_quantity: 0,
        system_status: eq.condition_status || 'GOOD',
        actual_status: eq.condition_status || 'GOOD',
        system_room_id: eq.room_id || null,
        actual_room_id: eq.room_id || null,
        discrepancy_type: 'MATCH',
      }));

      // Nếu phạm vi kiểm kê là ALL hoặc WAREHOUSE thì lấy thêm tồn kho vật tư tiêu hao
      if (['ALL', 'WAREHOUSE'].includes(payload.scope_type)) {
        const stockWhere = {};
        if (payload.warehouse_id) stockWhere.warehouse_id = payload.warehouse_id;

        const stocks = await InventoryStock.findAll({
          where: stockWhere,
          transaction: t,
        });

        for (const st of stocks) {
          detailRows.push({
            inventory_check_id: created.id,
            item_type: 'SUPPLY',
            equipment_id: null,
            supply_id: st.supply_id,
            warehouse_id: st.warehouse_id,
            system_quantity: Number(st.quantity),
            actual_quantity: Number(st.quantity),
            difference_quantity: 0,
            system_status: 'GOOD',
            actual_status: 'GOOD',
            discrepancy_type: 'MATCH',
          });
        }
      }

      if (detailRows.length > 0) {
        await InventoryCheckDetail.bulkCreate(detailRows, { transaction: t });
      }

      await NotificationService.notifyByRoles(
        {
          roleCodes: ['ADMIN', 'WAREHOUSE_STAFF', 'DEPARTMENT_HEAD'],
          title: `Thông báo đợt kiểm kê mới: ${check_code}`,
          message: `Đợt kiểm kê "${payload.title}" (${check_code}) đã được khởi tạo với ${detailRows.length} mục cần kiểm tra (TBM06).`,
          notification_type: 'INVENTORY_CHECK',
          reference_type: 'INVENTORY_CHECK',
          reference_id: created.id,
        },
        t
      );

      return created;
    });
  }

  /**
   * Ghi nhận thực tế kiểm kê / Quét QR và tự động đối chiếu chênh lệch (KK04, KK05, KK06, KK07)
   */
  static async recordCheckResults(checkId, { items = [], summary_note, explanation_note, submit_for_approval = false }, actor) {
    const check = await InventoryCheck.findByPk(checkId);
    if (!check) {
      throw AppError.notFound('Không tìm thấy đợt kiểm kê');
    }

    if (check.status === 'APPROVED') {
      throw AppError.badRequest('Đợt kiểm kê này đã được phê duyệt chốt sổ, không thể chỉnh sửa');
    }

    await sequelize.transaction(async (t) => {
      for (const item of items) {
        let detail = null;
        if (item.detail_id) {
          detail = await InventoryCheckDetail.findOne({
            where: { id: item.detail_id, inventory_check_id: checkId },
            transaction: t,
          });
        } else if (item.qr_or_code) {
          const eq = await Equipment.findOne({
            where: {
              [Op.or]: [
                { equipment_code: item.qr_or_code },
                { qr_code: item.qr_or_code },
                { serial_number: item.qr_or_code },
              ],
            },
            transaction: t,
          });
          if (eq) {
            detail = await InventoryCheckDetail.findOne({
              where: { inventory_check_id: checkId, equipment_id: eq.id },
              transaction: t,
            });
          }
        }

        if (!detail) continue;

        const actualQty =
          item.actual_quantity !== undefined ? Number(item.actual_quantity) : detail.actual_quantity;
        const diffQty = actualQty - Number(detail.system_quantity);
        const actualStatus = item.actual_status || detail.actual_status;
        const actualRoomId =
          item.actual_room_id !== undefined ? item.actual_room_id : detail.actual_room_id;

        let discrepancyType = 'MATCH';
        if (diffQty > 0) {
          discrepancyType = 'SURPLUS';
        } else if (diffQty < 0) {
          discrepancyType = 'SHORTAGE';
        } else if (actualStatus === 'BROKEN' || actualStatus === 'POOR') {
          discrepancyType = 'DAMAGED';
        } else if (
          detail.system_room_id &&
          actualRoomId &&
          Number(detail.system_room_id) !== Number(actualRoomId)
        ) {
          discrepancyType = 'WRONG_LOCATION';
        }

        await detail.update(
          {
            actual_quantity: actualQty,
            difference_quantity: diffQty,
            actual_status: actualStatus,
            actual_room_id: actualRoomId,
            discrepancy_type: discrepancyType,
            checked_by: actor.id,
            checked_at: new Date(),
            note: item.note ?? detail.note,
          },
          { transaction: t }
        );
      }

      await check.update(
        {
          summary_note: summary_note ?? check.summary_note,
          explanation_note: explanation_note ?? check.explanation_note,
          status: submit_for_approval ? 'PENDING_APPROVAL' : 'IN_PROGRESS',
        },
        { transaction: t }
      );
    });

    return InventoryCheckService.getInventoryCheckById(checkId);
  }

  /**
   * Phê duyệt biên bản kiểm kê & Cập nhật dữ liệu thiết bị / tồn kho sau kiểm kê (KK09, KK10, QĐ09)
   */
  static async approveInventoryCheck(checkId, { action, explanation_note }, actor) {
    const check = await InventoryCheck.findByPk(checkId, {
      include: [{ model: InventoryCheckDetail, as: 'details' }],
    });

    if (!check) {
      throw AppError.notFound('Không tìm thấy đợt kiểm kê');
    }

    if (check.status === 'APPROVED') {
      throw AppError.conflict('Đợt kiểm kê này đã được phê duyệt trước đó');
    }

    if (action === 'REJECT') {
      await check.update({
        status: 'REJECTED',
        approved_by: actor.id,
        approved_at: new Date(),
        explanation_note: explanation_note ?? check.explanation_note,
      });
      return InventoryCheckService.getInventoryCheckById(checkId);
    }

    await sequelize.transaction(async (t) => {
      for (const detail of check.details) {
        // Đồng bộ trạng thái và vị trí thiết bị nếu có chênh lệch
        if (detail.item_type === 'EQUIPMENT' && detail.equipment_id) {
          const eq = await Equipment.findByPk(detail.equipment_id, {
            lock: t.LOCK.UPDATE,
            transaction: t,
          });
          if (!eq) continue;

          const updates = {};
          if (detail.discrepancy_type === 'DAMAGED' || detail.actual_status === 'BROKEN') {
            updates.status = 'DAMAGED';
            updates.condition_status = 'BROKEN';
          } else if (detail.actual_status) {
            updates.condition_status = detail.actual_status;
          }

          if (detail.discrepancy_type === 'WRONG_LOCATION' && detail.actual_room_id) {
            updates.room_id = detail.actual_room_id;
          }

          if (Object.keys(updates).length > 0) {
            await eq.update(updates, { transaction: t });
          }

          await EquipmentHistory.create(
            {
              equipment_id: eq.id,
              event_type: 'INVENTORY_CHECK',
              reference_code: check.check_code,
              reference_id: check.id,
              from_status: detail.system_status,
              to_status: detail.actual_status,
              performed_by: actor.id,
              description: `Kiểm kê đợt ${check.check_code}: Kết quả ${detail.discrepancy_type}${
                detail.note ? ` (${detail.note})` : ''
              }`,
            },
            { transaction: t }
          );
        }

        // Điều chỉnh tồn kho vật tư bằng chứng từ được duyệt nếu có chênh lệch (KK10, QĐ09)
        if (
          detail.item_type === 'SUPPLY' &&
          detail.supply_id &&
          detail.warehouse_id &&
          Number(detail.difference_quantity) !== 0
        ) {
          const stock = await InventoryStock.findOne({
            where: { warehouse_id: detail.warehouse_id, supply_id: detail.supply_id },
            lock: t.LOCK.UPDATE,
            transaction: t,
          });

          if (stock) {
            const qtyBefore = Number(stock.quantity);
            const qtyAfter = Number(detail.actual_quantity);
            const diff = qtyAfter - qtyBefore;

            await stock.update(
              {
                quantity: qtyAfter,
                available_quantity: Math.max(0, qtyAfter - Number(stock.reserved_quantity || 0)),
                last_updated_at: new Date(),
              },
              { transaction: t }
            );

            await StockTransaction.create(
              {
                transaction_code: `${generateCode('KKDC')}-${detail.id}`,
                warehouse_id: detail.warehouse_id,
                supply_id: detail.supply_id,
                transaction_type: 'INVENTORY_DIFF',
                quantity_change: diff,
                quantity_before: qtyBefore,
                quantity_after: qtyAfter,
                reference_type: 'INVENTORY_CHECK',
                reference_code: check.check_code,
                reference_id: check.id,
                reason: `Điều chỉnh tự động sau phê duyệt biên bản kiểm kê ${check.check_code}`,
                performed_by: detail.checked_by || check.created_by,
                approved_by: actor.id,
              },
              { transaction: t }
            );
          }
        }
      }

      await check.update(
        {
          status: 'APPROVED',
          approved_by: actor.id,
          approved_at: new Date(),
          explanation_note: explanation_note ?? check.explanation_note,
        },
        { transaction: t }
      );

      await AuthService.logAudit({
        user_id: actor.id,
        action: 'APPROVE_INVENTORY_CHECK',
        module: 'INVENTORY_CHECK',
        entity_type: 'InventoryCheck',
        entity_id: check.id,
        description: `Phê duyệt kết quả đợt kiểm kê ${check.check_code} và đồng bộ số liệu sau kiểm kê`,
      });
    });

    return InventoryCheckService.getInventoryCheckById(checkId);
  }
}

export default InventoryCheckService;

