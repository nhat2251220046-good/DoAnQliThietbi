import { Op } from 'sequelize';
import {
  sequelize,
  TransferReceipt,
  TransferDetail,
  Equipment,
  EquipmentHistory,
  Warehouse,
  Room,
  Department,
  User,
} from '../models/index.js';
import AppError from '../utils/appError.js';
import { getPaginationParams, buildPaginationMeta, generateCode } from '../utils/pagination.js';
import AuthService from './auth.service.js';
import NotificationService from './notification.service.js';

export class TransferService {
  /**
   * Danh sách phiếu điều chuyển thiết bị (DC09)
   */
  static async getTransfers(query = {}) {
    const { page, limit, offset } = getPaginationParams(query);
    const where = {};

    if (query.search) {
      const kw = `%${query.search.trim()}%`;
      where[Op.or] = [
        { transfer_code: { [Op.like]: kw } },
        { reason: { [Op.like]: kw } },
      ];
    }

    if (query.status) where.status = query.status;
    if (query.from_department_id) where.from_department_id = query.from_department_id;
    if (query.to_department_id) where.to_department_id = query.to_department_id;
    if (query.from_room_id) where.from_room_id = query.from_room_id;
    if (query.to_room_id) where.to_room_id = query.to_room_id;

    const { count, rows } = await TransferReceipt.findAndCountAll({
      where,
      include: [
        { model: Warehouse, as: 'fromWarehouse', attributes: ['id', 'code', 'name'] },
        { model: Room, as: 'fromRoom', attributes: ['id', 'code', 'name'] },
        { model: Department, as: 'fromDepartment', attributes: ['id', 'code', 'name'] },
        { model: User, as: 'fromUser', attributes: ['id', 'employee_code', 'full_name'] },
        { model: Warehouse, as: 'toWarehouse', attributes: ['id', 'code', 'name'] },
        { model: Room, as: 'toRoom', attributes: ['id', 'code', 'name'] },
        { model: Department, as: 'toDepartment', attributes: ['id', 'code', 'name'] },
        { model: User, as: 'toUser', attributes: ['id', 'employee_code', 'full_name'] },
        { model: User, as: 'creator', attributes: ['id', 'employee_code', 'full_name'] },
        { model: User, as: 'approver', attributes: ['id', 'employee_code', 'full_name'] },
      ],
      order: [['id', 'DESC']],
      limit,
      offset,
    });

    return {
      transfers: rows,
      meta: buildPaginationMeta(count, page, limit),
    };
  }

  /**
   * Xem chi tiết phiếu điều chuyển & biên bản điều chuyển (DC08)
   */
  static async getTransferById(id) {
    const transfer = await TransferReceipt.findByPk(id, {
      include: [
        { model: Warehouse, as: 'fromWarehouse' },
        { model: Room, as: 'fromRoom' },
        { model: Department, as: 'fromDepartment' },
        { model: User, as: 'fromUser', attributes: ['id', 'employee_code', 'full_name', 'phone'] },
        { model: Warehouse, as: 'toWarehouse' },
        { model: Room, as: 'toRoom' },
        { model: Department, as: 'toDepartment' },
        { model: User, as: 'toUser', attributes: ['id', 'employee_code', 'full_name', 'phone'] },
        { model: User, as: 'creator', attributes: ['id', 'employee_code', 'full_name'] },
        { model: User, as: 'approver', attributes: ['id', 'employee_code', 'full_name'] },
        { model: User, as: 'completer', attributes: ['id', 'employee_code', 'full_name'] },
        {
          model: TransferDetail,
          as: 'details',
          include: [
            {
              model: Equipment,
              as: 'equipment',
              attributes: ['id', 'equipment_code', 'name', 'serial_number', 'qr_code', 'status'],
            },
          ],
        },
      ],
    });

    if (!transfer) {
      throw AppError.notFound('Không tìm thấy phiếu điều chuyển thiết bị');
    }

    return transfer;
  }

  /**
   * Tạo yêu cầu điều chuyển thiết bị (DC01 -> DC04)
   */
  static async createTransfer(payload, actor) {
    const { details = [], ...header } = payload;
    if (!Array.isArray(details) || details.length === 0) {
      throw AppError.badRequest('Phiếu điều chuyển phải có ít nhất 1 thiết bị (DC02)');
    }

    const transfer_code = header.transfer_code || generateCode('DC');

    return sequelize.transaction(async (t) => {
      for (const item of details) {
        const eq = await Equipment.findByPk(item.equipment_id, { transaction: t });
        if (!eq) {
          throw AppError.notFound(`Không tìm thấy thiết bị ID #${item.equipment_id}`);
        }
        if (['BORROWED', 'REPAIRING', 'LIQUIDATED'].includes(eq.status)) {
          throw AppError.badRequest(
            `Thiết bị ${eq.equipment_code} đang ở trạng thái ${eq.status}, không đủ điều kiện điều chuyển (DC02)`
          );
        }
      }

      const created = await TransferReceipt.create(
        {
          ...header,
          transfer_code,
          status: 'PENDING',
          created_by: actor.id,
        },
        { transaction: t }
      );

      for (const item of details) {
        await TransferDetail.create(
          {
            transfer_receipt_id: created.id,
            equipment_id: item.equipment_id,
            condition_before: item.condition_before || 'GOOD',
            condition_after: item.condition_after || 'GOOD',
            notes: item.notes || null,
          },
          { transaction: t }
        );
      }

      await NotificationService.notifyByRoles(
        {
          roleCodes: ['ADMIN', 'PRINCIPAL'],
          title: `Yêu cầu điều chuyển thiết bị mới: ${transfer_code}`,
          message: `${actor.full_name} tạo đề xuất điều chuyển ${details.length} thiết bị. Lý do: ${header.reason}`,
          notification_type: 'NEW_REQUEST',
          reference_type: 'TRANSFER_RECEIPT',
          reference_id: created.id,
        },
        t
      );

      return created;
    });
  }

  /**
   * Phê duyệt hoặc Từ chối phiếu điều chuyển (DC05)
   */
  static async approveOrReject(id, { action, reject_reason }, actor) {
    const transfer = await TransferReceipt.findByPk(id);
    if (!transfer) {
      throw AppError.notFound('Không tìm thấy phiếu điều chuyển');
    }

    if (transfer.status !== 'PENDING') {
      throw AppError.badRequest(`Phiếu điều chuyển đang ở trạng thái ${transfer.status}`);
    }

    if (action === 'REJECT') {
      if (!reject_reason) {
        throw AppError.badRequest('Vui lòng nhập lý do từ chối điều chuyển');
      }
      await transfer.update({
        status: 'REJECTED',
        approved_by: actor.id,
        approved_at: new Date(),
        reject_reason,
      });

      return TransferService.getTransferById(id);
    }

    await transfer.update({
      status: 'APPROVED',
      approved_by: actor.id,
      approved_at: new Date(),
      reject_reason: null,
    });

    return TransferService.getTransferById(id);
  }

  /**
   * Xác nhận bàn giao hoàn tất điều chuyển & Cập nhật vị trí/người phụ trách thiết bị (DC06, DC07, QĐ08)
   */
  static async completeTransfer(id, { notes }, actor) {
    const transfer = await TransferReceipt.findByPk(id, {
      include: [{ model: TransferDetail, as: 'details' }],
    });

    if (!transfer) {
      throw AppError.notFound('Không tìm thấy phiếu điều chuyển');
    }

    if (transfer.status !== 'APPROVED') {
      throw AppError.badRequest(
        'Theo quy tắc QĐ08, chỉ phiếu điều chuyển đã được duyệt (APPROVED) mới được xác nhận bàn giao và cập nhật vị trí'
      );
    }

    await sequelize.transaction(async (t) => {
      for (const detail of transfer.details) {
        const eq = await Equipment.findByPk(detail.equipment_id, {
          lock: t.LOCK.UPDATE,
          transaction: t,
        });

        if (!eq) {
          throw AppError.notFound(`Không tìm thấy thiết bị ID #${detail.equipment_id}`);
        }

        const oldStatus = eq.status;
        const newStatus = transfer.to_room_id ? 'IN_USE' : 'AVAILABLE';

        await eq.update(
          {
            warehouse_id: transfer.to_warehouse_id || null,
            room_id: transfer.to_room_id || null,
            department_id: transfer.to_department_id || eq.department_id,
            assigned_to: transfer.to_user_id || null,
            status: newStatus,
            condition_status: detail.condition_after || eq.condition_status,
          },
          { transaction: t }
        );

        await EquipmentHistory.create(
          {
            equipment_id: eq.id,
            event_type: 'TRANSFER',
            reference_code: transfer.transfer_code,
            reference_id: transfer.id,
            from_status: oldStatus,
            to_status: newStatus,
            from_location: transfer.from_room_id
              ? `Phòng #${transfer.from_room_id}`
              : `Kho #${transfer.from_warehouse_id || 'N/A'}`,
            to_location: transfer.to_room_id
              ? `Phòng #${transfer.to_room_id}`
              : `Kho #${transfer.to_warehouse_id || 'N/A'}`,
            from_user_id: transfer.from_user_id || null,
            to_user_id: transfer.to_user_id || null,
            performed_by: actor.id,
            description: `Hoàn tất điều chuyển thiết bị theo biên bản ${transfer.transfer_code}`,
          },
          { transaction: t }
        );
      }

      await transfer.update(
        {
          status: 'COMPLETED',
          completed_by: actor.id,
          completed_at: new Date(),
          notes: notes ? `${transfer.notes || ''}\n${notes}` : transfer.notes,
        },
        { transaction: t }
      );

      await AuthService.logAudit({
        user_id: actor.id,
        action: 'COMPLETE_TRANSFER',
        module: 'TRANSFER',
        entity_type: 'TransferReceipt',
        entity_id: transfer.id,
        description: `Xác nhận hoàn tất điều chuyển thiết bị theo phiếu ${transfer.transfer_code}`,
      });
    });

    return TransferService.getTransferById(id);
  }
}

export default TransferService;

