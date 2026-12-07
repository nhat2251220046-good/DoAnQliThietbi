import { Op } from 'sequelize';
import {
  sequelize,
  AllocationRequest,
  AllocationRequestDetail,
  Department,
  Room,
  Warehouse,
  SchoolYear,
  User,
  Equipment,
  EquipmentHistory,
  Supply,
  SupplyLot,
  InventoryStock,
  StockTransaction,
  Unit,
} from '../models/index.js';
import AppError from '../utils/appError.js';
import { getPaginationParams, buildPaginationMeta, generateCode } from '../utils/pagination.js';
import AuthService from './auth.service.js';
import NotificationService from './notification.service.js';

export class AllocationService {
  /**
   * Danh sách đề nghị cấp phát & phiếu xuất kho (CP08, CP10)
   */
  static async getAllocations(query = {}, user = null) {
    const { page, limit, offset } = getPaginationParams(query);
    const where = {};

    if (query.search) {
      const kw = `%${query.search.trim()}%`;
      where[Op.or] = [
        { request_code: { [Op.like]: kw } },
        { reason: { [Op.like]: kw } },
      ];
    }

    if (query.status) where.status = query.status;
    if (query.request_type) where.request_type = query.request_type;
    if (query.department_id) where.department_id = query.department_id;
    if (query.room_id) where.room_id = query.room_id;
    if (query.warehouse_id) where.warehouse_id = query.warehouse_id;
    if (query.receiver_id) where.receiver_id = query.receiver_id;
    if (query.requested_by) where.requested_by = query.requested_by;

    // Phương án 1: Giáo viên / Trưởng bộ môn chỉ thấy phiếu của chính mình hoặc bộ môn mình
    if (user && ['TEACHER', 'DEPARTMENT_HEAD'].includes(user.roleCode)) {
      const scopeConditions = [{ requested_by: user.id }, { receiver_id: user.id }];
      if (user.department_id) {
        scopeConditions.push({ department_id: user.department_id });
      }
      where[Op.and] = [...(where[Op.and] || []), { [Op.or]: scopeConditions }];
    }

    const { count, rows } = await AllocationRequest.findAndCountAll({
      where,
      include: [
        { model: Department, as: 'department', attributes: ['id', 'code', 'name'] },
        { model: Room, as: 'room', attributes: ['id', 'code', 'name', 'building'] },
        { model: Warehouse, as: 'warehouse', attributes: ['id', 'code', 'name'] },
        { model: User, as: 'requester', attributes: ['id', 'employee_code', 'full_name'] },
        { model: User, as: 'receiver', attributes: ['id', 'employee_code', 'full_name'] },
        { model: User, as: 'approver', attributes: ['id', 'employee_code', 'full_name'] },
        { model: User, as: 'handoverStaff', attributes: ['id', 'employee_code', 'full_name'] },
      ],
      order: [['id', 'DESC']],
      limit,
      offset,
    });

    return {
      allocations: rows,
      meta: buildPaginationMeta(count, page, limit),
    };
  }

  /**
   * Xem chi tiết phiếu đề nghị cấp phát / biên bản bàn giao (CP07, CP08)
   */
  static async getAllocationById(id) {
    const allocation = await AllocationRequest.findByPk(id, {
      include: [
        { model: Department, as: 'department' },
        { model: Room, as: 'room' },
        { model: Warehouse, as: 'warehouse' },
        { model: SchoolYear, as: 'schoolYear' },
        { model: User, as: 'requester', attributes: ['id', 'employee_code', 'full_name', 'phone', 'email'] },
        { model: User, as: 'receiver', attributes: ['id', 'employee_code', 'full_name', 'phone', 'email'] },
        { model: User, as: 'approver', attributes: ['id', 'employee_code', 'full_name'] },
        { model: User, as: 'handoverStaff', attributes: ['id', 'employee_code', 'full_name'] },
        {
          model: AllocationRequestDetail,
          as: 'details',
          include: [
            {
              model: Equipment,
              as: 'equipment',
              attributes: ['id', 'equipment_code', 'name', 'serial_number', 'qr_code', 'status'],
            },
            {
              model: Supply,
              as: 'supply',
              attributes: ['id', 'supply_code', 'name'],
              include: [{ model: Unit, as: 'unit', attributes: ['code', 'name'] }],
            },
            { model: SupplyLot, as: 'lot', attributes: ['id', 'lot_number', 'expiry_date'] },
          ],
        },
      ],
    });

    if (!allocation) {
      throw AppError.notFound('Không tìm thấy đề nghị cấp phát');
    }

    return allocation;
  }

  /**
   * Tạo đề nghị cấp phát thiết bị / vật tư (CP01, CP04, CP05)
   */
  static async createAllocation(payload, actor) {
    const { details = [], ...header } = payload;
    if (!Array.isArray(details) || details.length === 0) {
      throw AppError.badRequest('Đề nghị cấp phát phải có ít nhất 1 thiết bị hoặc vật tư');
    }

    const request_code = header.request_code || generateCode('CP');

    return sequelize.transaction(async (t) => {
      // Kiểm tra sơ bộ điều kiện thiết bị (QĐ06)
      for (const item of details) {
        if (item.item_type === 'EQUIPMENT' && item.equipment_id) {
          const eq = await Equipment.findByPk(item.equipment_id, { transaction: t });
          if (!eq) {
            throw AppError.notFound(`Thiết bị ID #${item.equipment_id} không tồn tại`);
          }
          if (!['AVAILABLE', 'NEW'].includes(eq.status)) {
            throw AppError.badRequest(
              `Thiết bị ${eq.name} (${eq.equipment_code}) đang ở trạng thái ${eq.status}, không thể cấp phát (QĐ06)`
            );
          }
        }
      }

      const created = await AllocationRequest.create(
        {
          ...header,
          request_code,
          requested_by: actor.id,
          receiver_id: header.receiver_id || actor.id,
          status: 'PENDING',
        },
        { transaction: t }
      );

      for (const item of details) {
        const qtyReq = Number(item.quantity_requested) || 1;
        await AllocationRequestDetail.create(
          {
            allocation_request_id: created.id,
            item_type: item.item_type,
            equipment_id: item.equipment_id || null,
            supply_id: item.supply_id || null,
            lot_id: item.lot_id || null,
            quantity_requested: qtyReq,
            quantity_approved: qtyReq,
            quantity_issued: 0,
            notes: item.notes || null,
          },
          { transaction: t }
        );
      }

      await NotificationService.notifyByRoles(
        {
          roleCodes: ['ADMIN', 'PRINCIPAL', 'WAREHOUSE_STAFF'],
          title: `Đề nghị cấp phát mới: ${request_code}`,
          message: `${actor.full_name} vừa gửi đề nghị cấp phát ${request_code}. Lý do: ${header.reason}`,
          notification_type: 'NEW_REQUEST',
          reference_type: 'ALLOCATION_REQUEST',
          reference_id: created.id,
        },
        t
      );

      return created;
    });
  }

  /**
   * Duyệt hoặc Từ chối đề nghị cấp phát (CP02)
   */
  static async approveOrReject(id, { action, reject_reason, details_approved }, actor) {
    const allocation = await AllocationRequest.findByPk(id, {
      include: [{ model: AllocationRequestDetail, as: 'details' }],
    });

    if (!allocation) {
      throw AppError.notFound('Không tìm thấy đề nghị cấp phát');
    }

    if (allocation.status !== 'PENDING') {
      throw AppError.badRequest(`Đề nghị đang ở trạng thái ${allocation.status}, không thể duyệt/từ chối`);
    }

    if (action === 'REJECT') {
      if (!reject_reason) {
        throw AppError.badRequest('Vui lòng nêu rõ lý do từ chối đề nghị cấp phát');
      }
      await allocation.update({
        status: 'REJECTED',
        approved_by: actor.id,
        approved_at: new Date(),
        reject_reason,
      });

      await NotificationService.createNotification({
        user_id: allocation.requested_by,
        title: `Đề nghị cấp phát ${allocation.request_code} bị từ chối`,
        message: `Lý do: ${reject_reason}`,
        notification_type: 'APPROVAL_RESULT',
        reference_type: 'ALLOCATION_REQUEST',
        reference_id: allocation.id,
      });

      return AllocationService.getAllocationById(id);
    }

    await sequelize.transaction(async (t) => {
      if (Array.isArray(details_approved)) {
        for (const item of details_approved) {
          await AllocationRequestDetail.update(
            { quantity_approved: Number(item.quantity_approved) },
            {
              where: { id: item.detail_id, allocation_request_id: allocation.id },
              transaction: t,
            }
          );
        }
      }

      await allocation.update(
        {
          status: 'APPROVED',
          approved_by: actor.id,
          approved_at: new Date(),
          reject_reason: null,
        },
        { transaction: t }
      );

      await NotificationService.createNotification(
        {
          user_id: allocation.requested_by,
          title: `Đề nghị cấp phát ${allocation.request_code} đã được duyệt`,
          message: `Đề nghị cấp phát ${allocation.request_code} đã được phê duyệt. Vui lòng liên hệ Kho để nhận bàn giao.`,
          notification_type: 'APPROVAL_RESULT',
          reference_type: 'ALLOCATION_REQUEST',
          reference_id: allocation.id,
        },
        t
      );
    });

    return AllocationService.getAllocationById(id);
  }

  /**
   * Xuất kho & Xác nhận bàn giao cấp phát (CP03, CP06, QĐ04, QĐ05, QĐ06)
   */
  static async confirmHandover(id, payload = {}, actor) {
    const allocation = await AllocationRequest.findByPk(id, {
      include: [{ model: AllocationRequestDetail, as: 'details' }],
    });

    if (!allocation) {
      throw AppError.notFound('Không tìm thấy đề nghị cấp phát');
    }

    if (allocation.status !== 'APPROVED') {
      throw AppError.badRequest(
        'Chỉ đề nghị cấp phát đã được duyệt (APPROVED) mới được xuất kho và bàn giao (QĐ04)'
      );
    }

    await sequelize.transaction(async (t) => {
      for (const detail of allocation.details) {
        const overrideItem = (payload.details_issued || []).find(
          (d) => Number(d.detail_id) === Number(detail.id)
        );
        const qtyIssued =
          overrideItem?.quantity_issued !== undefined
            ? Number(overrideItem.quantity_issued)
            : Number(detail.quantity_approved);

        if (detail.item_type === 'SUPPLY' && detail.supply_id && qtyIssued > 0) {
          const stock = await InventoryStock.findOne({
            where: {
              warehouse_id: allocation.warehouse_id,
              supply_id: detail.supply_id,
            },
            lock: t.LOCK.UPDATE,
            transaction: t,
          });

          if (!stock || Number(stock.available_quantity) < qtyIssued) {
            throw AppError.badRequest(
              `Không thể xuất vượt tồn kho khả dụng cho vật tư ID #${detail.supply_id} (Hiện có: ${
                stock?.available_quantity || 0
              }, Yêu cầu xuất: ${qtyIssued}) (QĐ05)`,
              'INSUFFICIENT_STOCK'
            );
          }

          const qtyBefore = Number(stock.quantity);
          const qtyAfter = qtyBefore - qtyIssued;

          await stock.update(
            {
              quantity: qtyAfter,
              available_quantity: Number(stock.available_quantity) - qtyIssued,
              last_updated_at: new Date(),
            },
            { transaction: t }
          );

          if (detail.lot_id) {
            const lot = await SupplyLot.findByPk(detail.lot_id, {
              lock: t.LOCK.UPDATE,
              transaction: t,
            });
            if (lot) {
              const newRem = Math.max(0, Number(lot.remaining_quantity) - qtyIssued);
              await lot.update(
                {
                  remaining_quantity: newRem,
                  status: newRem === 0 ? 'DEPLETED' : lot.status,
                },
                { transaction: t }
              );
            }
          }

          await StockTransaction.create(
            {
              transaction_code: `${generateCode('PXK')}-${detail.id}`,
              warehouse_id: allocation.warehouse_id,
              supply_id: detail.supply_id,
              lot_id: detail.lot_id || null,
              transaction_type: 'EXPORT',
              quantity_change: -qtyIssued,
              quantity_before: qtyBefore,
              quantity_after: qtyAfter,
              reference_type: 'ALLOCATION_REQUEST',
              reference_code: allocation.request_code,
              reference_id: allocation.id,
              reason: `Xuất cấp phát theo phiếu ${allocation.request_code}`,
              performed_by: actor.id,
              approved_by: allocation.approved_by,
            },
            { transaction: t }
          );
        }

        if (detail.item_type === 'EQUIPMENT' && detail.equipment_id) {
          const equipment = await Equipment.findByPk(detail.equipment_id, {
            lock: t.LOCK.UPDATE,
            transaction: t,
          });

          if (!equipment) {
            throw AppError.notFound(`Không tìm thấy thiết bị ID #${detail.equipment_id}`);
          }

          if (!['AVAILABLE', 'NEW'].includes(equipment.status)) {
            throw AppError.badRequest(
              `Thiết bị ${equipment.equipment_code} đang ở trạng thái ${equipment.status}, không được phép cấp phát (QĐ06)`
            );
          }

          const oldStatus = equipment.status;
          const oldWarehouse = equipment.warehouse_id;

          await equipment.update(
            {
              status: 'IN_USE',
              warehouse_id: null,
              storage_location_id: null,
              department_id: allocation.department_id,
              room_id: allocation.room_id || equipment.room_id,
              assigned_to: allocation.receiver_id,
            },
            { transaction: t }
          );

          await EquipmentHistory.create(
            {
              equipment_id: equipment.id,
              event_type: 'ALLOCATE',
              reference_code: allocation.request_code,
              reference_id: allocation.id,
              from_status: oldStatus,
              to_status: 'IN_USE',
              from_location: `Kho ID #${oldWarehouse || allocation.warehouse_id}`,
              to_location: `Bộ môn #${allocation.department_id}${
                allocation.room_id ? ` - Phòng #${allocation.room_id}` : ''
              }`,
              to_user_id: allocation.receiver_id,
              performed_by: actor.id,
              description: `Bàn giao cấp phát thiết bị theo phiếu ${allocation.request_code}`,
            },
            { transaction: t }
          );
        }

        await detail.update(
          {
            quantity_issued: qtyIssued,
            condition_on_handover: overrideItem?.condition_on_handover || 'GOOD',
          },
          { transaction: t }
        );
      }

      await allocation.update(
        {
          status: 'HANDED_OVER',
          handed_over_by: actor.id,
          handed_over_at: new Date(),
          handover_note: payload.handover_note || null,
        },
        { transaction: t }
      );

      await AuthService.logAudit({
        user_id: actor.id,
        action: 'HANDOVER_ALLOCATION',
        module: 'ALLOCATION',
        entity_type: 'AllocationRequest',
        entity_id: allocation.id,
        description: `Xác nhận xuất kho và bàn giao cấp phát ${allocation.request_code}`,
      });
    });

    return AllocationService.getAllocationById(id);
  }

  /**
   * Thu hồi thiết bị đã cấp phát về kho (CP09)
   */
  static async recallEquipment(allocationId, { detail_id, warehouse_id, condition_on_recall = 'GOOD', notes }, actor) {
    const allocation = await AllocationRequest.findByPk(allocationId);
    if (!allocation) {
      throw AppError.notFound('Không tìm thấy phiếu cấp phát');
    }

    const detail = await AllocationRequestDetail.findOne({
      where: {
        id: detail_id,
        allocation_request_id: allocationId,
        item_type: 'EQUIPMENT',
      },
    });

    if (!detail || !detail.equipment_id) {
      throw AppError.notFound('Không tìm thấy dòng thiết bị cần thu hồi trong phiếu cấp phát này');
    }

    if (detail.is_recalled) {
      throw AppError.conflict('Thiết bị này đã được thu hồi trước đó');
    }

    await sequelize.transaction(async (t) => {
      const equipment = await Equipment.findByPk(detail.equipment_id, {
        lock: t.LOCK.UPDATE,
        transaction: t,
      });

      if (!equipment) {
        throw AppError.notFound('Không tìm thấy hồ sơ thiết bị');
      }

      const targetWarehouseId = warehouse_id || allocation.warehouse_id;
      const newEqStatus = condition_on_recall === 'BROKEN' ? 'DAMAGED' : 'AVAILABLE';

      await equipment.update(
        {
          status: newEqStatus,
          condition_status: condition_on_recall,
          warehouse_id: targetWarehouseId,
          room_id: null,
          assigned_to: null,
        },
        { transaction: t }
      );

      await detail.update(
        {
          is_recalled: true,
          recalled_at: new Date(),
          condition_on_recall,
          notes: notes ? `${detail.notes || ''} | Thu hồi: ${notes}` : detail.notes,
        },
        { transaction: t }
      );

      await EquipmentHistory.create(
        {
          equipment_id: equipment.id,
          event_type: 'RECALL',
          reference_code: allocation.request_code,
          reference_id: allocation.id,
          from_status: 'IN_USE',
          to_status: newEqStatus,
          from_location: `Phòng #${allocation.room_id || 'Bộ môn'}`,
          to_location: `Kho ID #${targetWarehouseId}`,
          from_user_id: allocation.receiver_id,
          performed_by: actor.id,
          description: `Thu hồi thiết bị từ phiếu cấp phát ${allocation.request_code}. Tình trạng: ${condition_on_recall}`,
        },
        { transaction: t }
      );
    });

    return AllocationService.getAllocationById(allocationId);
  }
}

export default AllocationService;

