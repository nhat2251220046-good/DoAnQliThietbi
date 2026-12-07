import { Op } from 'sequelize';
import {
  sequelize,
  BorrowRequest,
  BorrowDetail,
  Equipment,
  EquipmentCategory,
  EquipmentHistory,
  User,
  Department,
  Room,
  SchoolYear,
  RepairRequest,
} from '../models/index.js';
import AppError from '../utils/appError.js';
import { getPaginationParams, buildPaginationMeta, generateCode } from '../utils/pagination.js';
import AuthService from './auth.service.js';
import NotificationService from './notification.service.js';

export class BorrowService {
  /**
   * Kiểm tra thiết bị có khả dụng trong khoảng thời gian đăng ký mượn không (MT04, QĐ06, QĐ07)
   */
  static async checkEquipmentAvailability(equipmentIds = [], borrowDate, expectedReturnDate, excludeBorrowId = null) {
    const start = new Date(borrowDate);
    const end = new Date(expectedReturnDate);

    if (end <= start) {
      throw AppError.badRequest('Ngày giờ dự kiến trả phải sau ngày giờ mượn (MT03)');
    }

    const equipments = await Equipment.findAll({
      where: { id: { [Op.in]: equipmentIds } },
    });

    if (equipments.length !== equipmentIds.length) {
      throw AppError.notFound('Một hoặc nhiều thiết bị được chọn không tồn tại');
    }

    const conflicts = [];

    for (const eq of equipments) {
      // QĐ06: Thiết bị đang sửa chữa, hỏng, thanh lý hoặc ngừng theo dõi không được mượn
      if (['DAMAGED', 'REPAIRING', 'LIQUIDATED', 'INACTIVE'].includes(eq.status)) {
        conflicts.push({
          equipment_id: eq.id,
          equipment_code: eq.equipment_code,
          name: eq.name,
          reason: `Thiết bị hiện đang ở trạng thái ${eq.status} nên không thể mượn (QĐ06)`,
        });
        continue;
      }

      if (!eq.is_borrowable) {
        conflicts.push({
          equipment_id: eq.id,
          equipment_code: eq.equipment_code,
          name: eq.name,
          reason: 'Thiết bị này thuộc danh mục cố định, không hỗ trợ đăng ký mượn',
        });
        continue;
      }

      // QĐ07: Một thiết bị không có hai lượt mượn trùng thời gian
      const overlappingBorrow = await BorrowDetail.findOne({
        where: { equipment_id: eq.id },
        include: [
          {
            model: BorrowRequest,
            as: 'borrowRequest',
            where: {
              ...(excludeBorrowId ? { id: { [Op.ne]: excludeBorrowId } } : {}),
              status: { [Op.in]: ['PENDING', 'APPROVED', 'BORROWING', 'OVERDUE'] },
              borrow_date: { [Op.lt]: end },
              expected_return_date: { [Op.gt]: start },
            },
          },
        ],
      });

      if (overlappingBorrow) {
        conflicts.push({
          equipment_id: eq.id,
          equipment_code: eq.equipment_code,
          name: eq.name,
          reason: `Trùng lịch mượn với phiếu ${overlappingBorrow.borrowRequest.borrow_code} (${overlappingBorrow.borrowRequest.borrow_date} -> ${overlappingBorrow.borrowRequest.expected_return_date}) (QĐ07)`,
        });
      }
    }

    return {
      isAvailable: conflicts.length === 0,
      conflicts,
      equipments,
    };
  }

  /**
   * Danh sách phiếu mượn - trả thiết bị (MT09, MT12)
   */
  static async getBorrows(query = {}, user = null) {
    const { page, limit, offset } = getPaginationParams(query);
    const where = {};

    if (query.search) {
      const kw = `%${query.search.trim()}%`;
      where[Op.or] = [
        { borrow_code: { [Op.like]: kw } },
        { purpose: { [Op.like]: kw } },
      ];
    }

    if (query.status) where.status = query.status;
    if (query.borrower_id) where.borrower_id = query.borrower_id;
    if (query.department_id) where.department_id = query.department_id;
    if (query.room_id) where.room_id = query.room_id;
    if (query.overdue_only === 'true') {
      where[Op.or] = [
        { status: 'OVERDUE' },
        {
          status: 'BORROWING',
          expected_return_date: { [Op.lt]: new Date() },
        },
      ];
    }

    // Phương án 1: Giáo viên / Trưởng bộ môn chỉ thấy phiếu mượn của chính mình hoặc bộ môn mình
    if (user && ['TEACHER', 'DEPARTMENT_HEAD'].includes(user.roleCode)) {
      const scopeConditions = [{ borrower_id: user.id }];
      if (user.department_id) {
        scopeConditions.push({ department_id: user.department_id });
      }
      where[Op.and] = [...(where[Op.and] || []), { [Op.or]: scopeConditions }];
    }

    const { count, rows } = await BorrowRequest.findAndCountAll({
      where,
      include: [
        { model: User, as: 'borrower', attributes: ['id', 'employee_code', 'full_name', 'phone'] },
        { model: Department, as: 'department', attributes: ['id', 'code', 'name'] },
        { model: Room, as: 'room', attributes: ['id', 'code', 'name'] },
        { model: User, as: 'approver', attributes: ['id', 'employee_code', 'full_name'] },
        {
          model: BorrowDetail,
          as: 'details',
          include: [
            {
              model: Equipment,
              as: 'equipment',
              attributes: ['id', 'equipment_code', 'name', 'serial_number', 'status'],
            },
          ],
        },
      ],
      distinct: true,
      order: [['id', 'DESC']],
      limit,
      offset,
    });

    return {
      borrows: rows,
      meta: buildPaginationMeta(count, page, limit),
    };
  }

  /**
   * Xem chi tiết phiếu mượn - trả
   */
  static async getBorrowById(id) {
    const borrow = await BorrowRequest.findByPk(id, {
      include: [
        { model: User, as: 'borrower', attributes: ['id', 'employee_code', 'full_name', 'email', 'phone'] },
        { model: Department, as: 'department' },
        { model: Room, as: 'room' },
        { model: SchoolYear, as: 'schoolYear' },
        { model: User, as: 'approver', attributes: ['id', 'employee_code', 'full_name'] },
        { model: User, as: 'handoverStaff', attributes: ['id', 'employee_code', 'full_name'] },
        { model: User, as: 'returnReceiver', attributes: ['id', 'employee_code', 'full_name'] },
        {
          model: BorrowDetail,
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

    if (!borrow) {
      throw AppError.notFound('Không tìm thấy phiếu mượn thiết bị');
    }

    return borrow;
  }

  /**
   * Giáo viên / Nhân viên tạo yêu cầu mượn thiết bị (MT01 -> MT04)
   */
  static async createBorrowRequest(payload, actor) {
    const equipmentIds = (payload.equipment_ids || []).map(Number).filter(Boolean);
    if (equipmentIds.length === 0) {
      throw AppError.badRequest('Vui lòng chọn ít nhất 1 thiết bị cần mượn (MT02)');
    }

    const availability = await BorrowService.checkEquipmentAvailability(
      equipmentIds,
      payload.borrow_date,
      payload.expected_return_date
    );

    if (!availability.isAvailable) {
      throw AppError.conflict(
        `Một số thiết bị không khả dụng trong khung giờ đăng ký: ${availability.conflicts
          .map((c) => `${c.equipment_code} (${c.reason})`)
          .join('; ')}`,
        'EQUIPMENT_UNAVAILABLE'
      );
    }

    const borrow_code = payload.borrow_code || generateCode('PM');

    return sequelize.transaction(async (t) => {
      const created = await BorrowRequest.create(
        {
          borrow_code,
          borrower_id: payload.borrower_id || actor.id,
          department_id: payload.department_id || actor.department_id || null,
          room_id: payload.room_id || null,
          school_year_id: payload.school_year_id || null,
          purpose: payload.purpose,
          borrow_date: payload.borrow_date,
          expected_return_date: payload.expected_return_date,
          accessories_note: payload.accessories_note || null,
          status: 'PENDING',
        },
        { transaction: t }
      );

      for (const eq of availability.equipments) {
        await BorrowDetail.create(
          {
            borrow_request_id: created.id,
            equipment_id: eq.id,
            condition_before: eq.condition_status || 'GOOD',
          },
          { transaction: t }
        );
      }

      await NotificationService.notifyByRoles(
        {
          roleCodes: ['ADMIN', 'WAREHOUSE_STAFF'],
          title: `Yêu cầu mượn thiết bị mới: ${borrow_code}`,
          message: `${actor.full_name} đăng ký mượn ${equipmentIds.length} thiết bị cho mục đích: ${payload.purpose}`,
          notification_type: 'NEW_REQUEST',
          reference_type: 'BORROW_REQUEST',
          reference_id: created.id,
        },
        t
      );

      return created;
    });
  }

  /**
   * Duyệt hoặc Từ chối yêu cầu mượn thiết bị (MT05)
   */
  static async approveOrReject(id, { action, reject_reason }, actor) {
    const borrow = await BorrowRequest.findByPk(id);
    if (!borrow) {
      throw AppError.notFound('Không tìm thấy phiếu mượn thiết bị');
    }

    if (borrow.status !== 'PENDING') {
      throw AppError.badRequest(`Phiếu mượn đang ở trạng thái ${borrow.status}, không thể duyệt/từ chối`);
    }

    if (action === 'REJECT') {
      if (!reject_reason) {
        throw AppError.badRequest('Vui lòng nhập lý do từ chối yêu cầu mượn');
      }

      await borrow.update({
        status: 'REJECTED',
        approved_by: actor.id,
        approved_at: new Date(),
        reject_reason,
      });

      await NotificationService.createNotification({
        user_id: borrow.borrower_id,
        title: `Yêu cầu mượn ${borrow.borrow_code} bị từ chối`,
        message: `Lý do: ${reject_reason}`,
        notification_type: 'APPROVAL_RESULT',
        reference_type: 'BORROW_REQUEST',
        reference_id: borrow.id,
      });

      return BorrowService.getBorrowById(id);
    }

    await borrow.update({
      status: 'APPROVED',
      approved_by: actor.id,
      approved_at: new Date(),
      reject_reason: null,
    });

    await NotificationService.createNotification({
      user_id: borrow.borrower_id,
      title: `Yêu cầu mượn ${borrow.borrow_code} đã được duyệt`,
      message: `Yêu cầu mượn thiết bị ${borrow.borrow_code} đã được duyệt. Vui lòng tới nhận bàn giao thiết bị đúng giờ.`,
      notification_type: 'APPROVAL_RESULT',
      reference_type: 'BORROW_REQUEST',
      reference_id: borrow.id,
    });

    return BorrowService.getBorrowById(id);
  }

  /**
   * Xác nhận bàn giao thiết bị cho người mượn (MT06)
   */
  static async confirmHandover(id, { accessories_note }, actor) {
    const borrow = await BorrowRequest.findByPk(id, {
      include: [{ model: BorrowDetail, as: 'details' }],
    });

    if (!borrow) {
      throw AppError.notFound('Không tìm thấy phiếu mượn thiết bị');
    }

    if (borrow.status !== 'APPROVED') {
      throw AppError.badRequest('Chỉ phiếu mượn đã được phê duyệt (APPROVED) mới được bàn giao');
    }

    await sequelize.transaction(async (t) => {
      for (const detail of borrow.details) {
        const eq = await Equipment.findByPk(detail.equipment_id, {
          lock: t.LOCK.UPDATE,
          transaction: t,
        });

        if (!eq) {
          throw AppError.notFound(`Không tìm thấy thiết bị ID #${detail.equipment_id}`);
        }

        if (['BORROWED', 'REPAIRING', 'LIQUIDATED', 'DAMAGED'].includes(eq.status)) {
          throw AppError.badRequest(
            `Thiết bị ${eq.equipment_code} hiện đang ở trạng thái ${eq.status}, không thể bàn giao cho mượn (QĐ06)`
          );
        }

        const oldStatus = eq.status;
        await eq.update(
          {
            status: 'BORROWED',
            assigned_to: borrow.borrower_id,
          },
          { transaction: t }
        );

        await EquipmentHistory.create(
          {
            equipment_id: eq.id,
            event_type: 'BORROW',
            reference_code: borrow.borrow_code,
            reference_id: borrow.id,
            from_status: oldStatus,
            to_status: 'BORROWED',
            to_user_id: borrow.borrower_id,
            performed_by: actor.id,
            description: `Bàn giao cho mượn theo phiếu ${borrow.borrow_code}`,
          },
          { transaction: t }
        );
      }

      await borrow.update(
        {
          status: 'BORROWING',
          handed_over_by: actor.id,
          handed_over_at: new Date(),
          accessories_note: accessories_note ?? borrow.accessories_note,
        },
        { transaction: t }
      );
    });

    return BorrowService.getBorrowById(id);
  }

  /**
   * Xác nhận trả thiết bị & Ghi nhận thiếu/hỏng nếu có (MT07, MT08)
   */
  static async confirmReturn(id, { return_note, items = [] }, actor) {
    const borrow = await BorrowRequest.findByPk(id, {
      include: [{ model: BorrowDetail, as: 'details' }],
    });

    if (!borrow) {
      throw AppError.notFound('Không tìm thấy phiếu mượn thiết bị');
    }

    if (!['BORROWING', 'OVERDUE'].includes(borrow.status)) {
      throw AppError.badRequest('Chỉ phiếu đang ở trạng thái Đang mượn (BORROWING) hoặc Quá hạn (OVERDUE) mới có thể xác nhận trả');
    }

    await sequelize.transaction(async (t) => {
      for (const detail of borrow.details) {
        const returnInfo = items.find(
          (i) =>
            Number(i.detail_id) === Number(detail.id) ||
            Number(i.equipment_id) === Number(detail.equipment_id)
        );

        const conditionAfter = returnInfo?.condition_after || 'GOOD';
        const isDamaged =
          Boolean(returnInfo?.is_damaged_or_lost) || conditionAfter === 'BROKEN';
        const damageNote = returnInfo?.damage_note || null;

        await detail.update(
          {
            condition_after: conditionAfter,
            is_damaged_or_lost: isDamaged,
            damage_note: damageNote,
            returned_at: new Date(),
          },
          { transaction: t }
        );

        const eq = await Equipment.findByPk(detail.equipment_id, {
          lock: t.LOCK.UPDATE,
          transaction: t,
        });

        if (eq) {
          const nextStatus = isDamaged
            ? 'DAMAGED'
            : eq.room_id
            ? 'IN_USE'
            : 'AVAILABLE';

          await eq.update(
            {
              status: nextStatus,
              condition_status: conditionAfter,
            },
            { transaction: t }
          );

          await EquipmentHistory.create(
            {
              equipment_id: eq.id,
              event_type: 'RETURN',
              reference_code: borrow.borrow_code,
              reference_id: borrow.id,
              from_status: 'BORROWED',
              to_status: nextStatus,
              from_user_id: borrow.borrower_id,
              performed_by: actor.id,
              description: `Hoàn trả thiết bị từ phiếu mượn ${borrow.borrow_code}. Tình trạng khi trả: ${conditionAfter}${
                damageNote ? ` (${damageNote})` : ''
              }`,
            },
            { transaction: t }
          );

          // Tự động tạo phiếu yêu cầu sửa chữa nếu phát hiện hỏng khi trả (MT08)
          if (isDamaged) {
            await RepairRequest.create(
              {
                repair_code: `${generateCode('SC')}-${eq.id}`,
                request_type: 'REPAIR',
                equipment_id: eq.id,
                reported_by: actor.id,
                fault_category: 'OPERATION_ERROR',
                priority: 'HIGH',
                issue_description:
                  damageNote ||
                  `Thiết bị phát sinh hư hỏng khi trả từ phiếu mượn ${borrow.borrow_code}`,
                status: 'NEW',
              },
              { transaction: t }
            );
          }
        }
      }

      await borrow.update(
        {
          status: 'RETURNED',
          actual_return_date: new Date(),
          returned_to: actor.id,
          return_note: return_note || null,
        },
        { transaction: t }
      );
    });

    return BorrowService.getBorrowById(id);
  }

  /**
   * Gửi yêu cầu gia hạn mượn hoặc Duyệt yêu cầu gia hạn (MT10)
   */
  static async requestOrApproveExtension(id, payload, actor) {
    const borrow = await BorrowRequest.findByPk(id);
    if (!borrow) {
      throw AppError.notFound('Không tìm thấy phiếu mượn');
    }

    if (payload.action === 'APPROVE' || payload.action === 'REJECT') {
      if (borrow.extension_status !== 'PENDING') {
        throw AppError.badRequest('Phiếu mượn này không có yêu cầu gia hạn nào đang chờ duyệt');
      }

      if (payload.action === 'APPROVE') {
        await borrow.update({
          expected_return_date: borrow.extension_requested_date,
          extension_status: 'APPROVED',
          status: 'BORROWING',
        });
      } else {
        await borrow.update({
          extension_status: 'REJECTED',
        });
      }

      return BorrowService.getBorrowById(id);
    }

    // Người mượn gửi yêu cầu gia hạn
    if (!['BORROWING', 'APPROVED', 'OVERDUE'].includes(borrow.status)) {
      throw AppError.badRequest('Chỉ có thể xin gia hạn cho phiếu đang mượn');
    }

    if (new Date(payload.extension_requested_date) <= new Date(borrow.expected_return_date)) {
      throw AppError.badRequest('Thời gian xin gia hạn mới phải sau thời hạn trả dự kiến hiện tại');
    }

    await borrow.update({
      extension_requested_date: payload.extension_requested_date,
      extension_reason: payload.extension_reason,
      extension_status: 'PENDING',
    });

    return BorrowService.getBorrowById(id);
  }

  /**
   * Hủy yêu cầu mượn chưa bàn giao (MT11)
   */
  static async cancelBorrowRequest(id, actor) {
    const borrow = await BorrowRequest.findByPk(id);
    if (!borrow) {
      throw AppError.notFound('Không tìm thấy phiếu mượn');
    }

    if (!['PENDING', 'APPROVED'].includes(borrow.status)) {
      throw AppError.badRequest('Chỉ được hủy yêu cầu mượn khi chưa bàn giao thiết bị (MT11)');
    }

    await borrow.update({ status: 'CANCELLED' });
    return BorrowService.getBorrowById(id);
  }
}

export default BorrowService;

