import { Op } from 'sequelize';
import {
  sequelize,
  DisposalReceipt,
  DisposalDetail,
  Equipment,
  EquipmentCategory,
  EquipmentHistory,
  SchoolYear,
  User,
} from '../models/index.js';
import AppError from '../utils/appError.js';
import { getPaginationParams, buildPaginationMeta, generateCode } from '../utils/pagination.js';
import AuthService from './auth.service.js';
import NotificationService from './notification.service.js';

export class DisposalService {
  /**
   * Danh sách hồ sơ thanh lý tài sản (TL08)
   */
  static async getDisposals(query = {}) {
    const { page, limit, offset } = getPaginationParams(query);
    const where = {};

    if (query.search) {
      const kw = `%${query.search.trim()}%`;
      where[Op.or] = [
        { disposal_code: { [Op.like]: kw } },
        { title: { [Op.like]: kw } },
      ];
    }

    if (query.status) where.status = query.status;
    if (query.disposal_method) where.disposal_method = query.disposal_method;
    if (query.school_year_id) where.school_year_id = query.school_year_id;

    const { count, rows } = await DisposalReceipt.findAndCountAll({
      where,
      include: [
        { model: SchoolYear, as: 'schoolYear', attributes: ['id', 'code', 'name'] },
        { model: User, as: 'proposer', attributes: ['id', 'employee_code', 'full_name'] },
        { model: User, as: 'approver', attributes: ['id', 'employee_code', 'full_name'] },
      ],
      order: [['id', 'DESC']],
      limit,
      offset,
    });

    return {
      disposals: rows,
      meta: buildPaginationMeta(count, page, limit),
    };
  }

  /**
   * Xem chi tiết biên bản thanh lý tài sản (TL05, TL08)
   */
  static async getDisposalById(id) {
    const disposal = await DisposalReceipt.findByPk(id, {
      include: [
        { model: SchoolYear, as: 'schoolYear' },
        { model: User, as: 'proposer', attributes: ['id', 'employee_code', 'full_name', 'email'] },
        { model: User, as: 'approver', attributes: ['id', 'employee_code', 'full_name', 'email'] },
        {
          model: DisposalDetail,
          as: 'details',
          include: [
            {
              model: Equipment,
              as: 'equipment',
              include: [{ model: EquipmentCategory, as: 'category', attributes: ['id', 'code', 'name'] }],
            },
          ],
        },
      ],
    });

    if (!disposal) {
      throw AppError.notFound('Không tìm thấy hồ sơ thanh lý');
    }

    return disposal;
  }

  /**
   * Đề xuất thanh lý thiết bị (TL01, TL02, TL03)
   */
  static async createDisposal(payload, actor) {
    const { details = [], ...header } = payload;
    if (!Array.isArray(details) || details.length === 0) {
      throw AppError.badRequest('Danh sách đề xuất thanh lý phải có ít nhất 1 thiết bị (TL02)');
    }

    const disposal_code = header.disposal_code || generateCode('TL');

    return sequelize.transaction(async (t) => {
      let totalOriginal = 0;
      let totalResidual = 0;
      let totalRecovered = 0;

      const preparedDetails = [];

      for (const item of details) {
        const eq = await Equipment.findByPk(item.equipment_id, { transaction: t });
        if (!eq) {
          throw AppError.notFound(`Không tìm thấy thiết bị ID #${item.equipment_id}`);
        }
        if (eq.status === 'LIQUIDATED') {
          throw AppError.conflict(`Thiết bị ${eq.equipment_code} đã được thanh lý trước đó`);
        }
        if (eq.status === 'BORROWED') {
          throw AppError.badRequest(`Thiết bị ${eq.equipment_code} đang cho mượn, không thể thanh lý`);
        }

        const origVal = Number(eq.origin_price || 0);
        const resVal = Number(eq.residual_value || 0);
        const recVal = Number(item.recovered_amount || 0);

        totalOriginal += origVal;
        totalResidual += resVal;
        totalRecovered += recVal;

        preparedDetails.push({
          equipment_id: eq.id,
          reason: item.reason || 'Hư hỏng nặng không thể khắc phục / Hết khấu hao',
          current_condition: item.current_condition || eq.condition_status,
          original_value: origVal,
          residual_value: resVal,
          recovered_amount: recVal,
          notes: item.notes || null,
        });
      }

      const created = await DisposalReceipt.create(
        {
          ...header,
          disposal_code,
          total_original_value: totalOriginal,
          total_residual_value: totalResidual,
          total_recovered_amount: totalRecovered,
          status: 'PENDING',
          proposed_by: actor.id,
        },
        { transaction: t }
      );

      for (const d of preparedDetails) {
        await DisposalDetail.create(
          {
            ...d,
            disposal_receipt_id: created.id,
          },
          { transaction: t }
        );
      }

      await NotificationService.notifyByRoles(
        {
          roleCodes: ['ADMIN', 'PRINCIPAL'],
          title: `Đề xuất thanh lý tài sản mới: ${disposal_code}`,
          message: `${actor.full_name} trình đề xuất thanh lý ${preparedDetails.length} thiết bị (${header.title}).`,
          notification_type: 'NEW_REQUEST',
          reference_type: 'DISPOSAL_RECEIPT',
          reference_id: created.id,
        },
        t
      );

      return created;
    });
  }

  /**
   * Phê duyệt và hoàn tất biên bản thanh lý, cập nhật trạng thái thiết bị sang Đã thanh lý (TL04, TL06, TL07)
   */
  static async approveAndCompleteDisposal(id, { action, reject_reason, total_recovered_amount, notes }, actor) {
    const disposal = await DisposalReceipt.findByPk(id, {
      include: [{ model: DisposalDetail, as: 'details' }],
    });

    if (!disposal) {
      throw AppError.notFound('Không tìm thấy hồ sơ thanh lý');
    }

    if (disposal.status === 'COMPLETED') {
      throw AppError.conflict('Hồ sơ thanh lý này đã hoàn tất trước đó');
    }

    if (action === 'REJECT') {
      if (!reject_reason) {
        throw AppError.badRequest('Vui lòng nhập lý do từ chối đề xuất thanh lý');
      }
      await disposal.update({
        status: 'REJECTED',
        approved_by: actor.id,
        approved_at: new Date(),
        reject_reason,
      });
      return DisposalService.getDisposalById(id);
    }

    await sequelize.transaction(async (t) => {
      for (const detail of disposal.details) {
        const eq = await Equipment.findByPk(detail.equipment_id, {
          lock: t.LOCK.UPDATE,
          transaction: t,
        });

        if (eq) {
          const oldStatus = eq.status;
          await eq.update(
            {
              status: 'LIQUIDATED',
              warehouse_id: null,
              storage_location_id: null,
              room_id: null,
              assigned_to: null,
              is_borrowable: false,
            },
            { transaction: t }
          );

          await EquipmentHistory.create(
            {
              equipment_id: eq.id,
              event_type: 'LIQUIDATE',
              reference_code: disposal.disposal_code,
              reference_id: disposal.id,
              from_status: oldStatus,
              to_status: 'LIQUIDATED',
              performed_by: actor.id,
              description: `Thanh lý tài sản theo biên bản ${disposal.disposal_code}. Lý do: ${detail.reason}. Giá trị thu hồi: ${Number(
                detail.recovered_amount
              ).toLocaleString('vi-VN')} VNĐ`,
            },
            { transaction: t }
          );
        }
      }

      await disposal.update(
        {
          status: 'COMPLETED',
          approved_by: actor.id,
          approved_at: new Date(),
          completed_at: new Date(),
          total_recovered_amount:
            total_recovered_amount !== undefined
              ? Number(total_recovered_amount)
              : disposal.total_recovered_amount,
          notes: notes ? `${disposal.notes || ''}\n${notes}` : disposal.notes,
        },
        { transaction: t }
      );

      await AuthService.logAudit({
        user_id: actor.id,
        action: 'COMPLETE_DISPOSAL',
        module: 'DISPOSAL',
        entity_type: 'DisposalReceipt',
        entity_id: disposal.id,
        description: `Phê duyệt và hoàn tất thanh lý tài sản ${disposal.disposal_code} (${disposal.details.length} thiết bị)`,
      });
    });

    return DisposalService.getDisposalById(id);
  }
}

export default DisposalService;

