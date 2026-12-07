import { Op } from 'sequelize';
import {
  sequelize,
  RepairRequest,
  Equipment,
  EquipmentCategory,
  EquipmentHistory,
  Room,
  Department,
  User,
} from '../models/index.js';
import AppError from '../utils/appError.js';
import { getPaginationParams, buildPaginationMeta, generateCode } from '../utils/pagination.js';
import AuthService from './auth.service.js';
import NotificationService from './notification.service.js';

export class RepairService {
  /**
   * Danh sách phiếu yêu cầu sửa chữa & lịch bảo trì (SC09, SC10)
   */
  static async getRepairs(query = {}, user = null) {
    const { page, limit, offset } = getPaginationParams(query);
    const where = {};

    if (query.search) {
      const kw = `%${query.search.trim()}%`;
      where[Op.or] = [
        { repair_code: { [Op.like]: kw } },
        { issue_description: { [Op.like]: kw } },
        { vendor_name: { [Op.like]: kw } },
      ];
    }

    if (query.request_type) where.request_type = query.request_type;
    if (query.status) where.status = query.status;
    if (query.priority) where.priority = query.priority;
    if (query.fault_category) where.fault_category = query.fault_category;
    if (query.equipment_id) where.equipment_id = query.equipment_id;
    if (query.assigned_to) where.assigned_to = query.assigned_to;
    if (query.reported_by) where.reported_by = query.reported_by;

    // Phương án 1: Giáo viên chỉ thấy phiếu báo hỏng do mình gửi hoặc thiết bị thuộc bộ môn mình
    if (user && ['TEACHER', 'DEPARTMENT_HEAD'].includes(user.roleCode)) {
      const scopeConditions = [{ reported_by: user.id }];
      if (user.department_id) {
        const deptEqs = await Equipment.findAll({
          where: { department_id: user.department_id },
          attributes: ['id'],
          raw: true,
        });
        const eqIds = deptEqs.map((e) => e.id);
        if (eqIds.length > 0) {
          scopeConditions.push({ equipment_id: { [Op.in]: eqIds } });
        }
      }
      where[Op.and] = [...(where[Op.and] || []), { [Op.or]: scopeConditions }];
    }

    if (query.maintenance_due === 'true') {
      const next14Days = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000)
        .toISOString()
        .slice(0, 10);
      where.next_maintenance_date = { [Op.lte]: next14Days };
    }

    const { count, rows } = await RepairRequest.findAndCountAll({
      where,
      include: [
        {
          model: Equipment,
          as: 'equipment',
          attributes: ['id', 'equipment_code', 'name', 'serial_number', 'status', 'room_id'],
          include: [
            { model: EquipmentCategory, as: 'category', attributes: ['id', 'code', 'name'] },
            { model: Room, as: 'room', attributes: ['id', 'code', 'name'] },
          ],
        },
        { model: User, as: 'reporter', attributes: ['id', 'employee_code', 'full_name', 'phone'] },
        { model: User, as: 'assignee', attributes: ['id', 'employee_code', 'full_name', 'phone'] },
        { model: User, as: 'acceptor', attributes: ['id', 'employee_code', 'full_name'] },
      ],
      order: [['id', 'DESC']],
      limit,
      offset,
    });

    return {
      repairs: rows,
      meta: buildPaginationMeta(count, page, limit),
    };
  }

  /**
   * Xem chi tiết phiếu sửa chữa / biên bản nghiệm thu (SC11)
   */
  static async getRepairById(id) {
    const repair = await RepairRequest.findByPk(id, {
      include: [
        {
          model: Equipment,
          as: 'equipment',
          include: [
            { model: EquipmentCategory, as: 'category' },
            { model: Room, as: 'room' },
            { model: Department, as: 'department' },
          ],
        },
        { model: User, as: 'reporter', attributes: ['id', 'employee_code', 'full_name', 'email', 'phone'] },
        { model: User, as: 'assignee', attributes: ['id', 'employee_code', 'full_name', 'email', 'phone'] },
        { model: User, as: 'acceptor', attributes: ['id', 'employee_code', 'full_name', 'email'] },
      ],
    });

    if (!repair) {
      throw AppError.notFound('Không tìm thấy phiếu yêu cầu sửa chữa / bảo trì');
    }

    return repair;
  }

  /**
   * Báo hỏng thiết bị hoặc Lập lịch bảo trì định kỳ (SC01, SC03, SC08)
   */
  static async createRepairRequest(payload, actor) {
    const equipment = await Equipment.findByPk(payload.equipment_id);
    if (!equipment) {
      throw AppError.notFound('Không tìm thấy thiết bị');
    }

    if (equipment.status === 'LIQUIDATED') {
      throw AppError.badRequest('Thiết bị đã thanh lý không thể tạo phiếu sửa chữa/bảo trì');
    }

    const repair_code = payload.repair_code || generateCode(payload.request_type === 'MAINTENANCE' ? 'BT' : 'SC');

    return sequelize.transaction(async (t) => {
      const labor = Number(payload.labor_cost) || 0;
      const parts = Number(payload.parts_cost) || 0;
      const service = Number(payload.service_cost) || 0;

      const created = await RepairRequest.create(
        {
          ...payload,
          repair_code,
          reported_by: actor.id,
          labor_cost: labor,
          parts_cost: parts,
          service_cost: service,
          total_cost: labor + parts + service,
          status: payload.status || 'NEW',
        },
        { transaction: t }
      );

      if (payload.request_type !== 'MAINTENANCE') {
        await equipment.update(
          {
            status: 'DAMAGED',
            condition_status: 'BROKEN',
          },
          { transaction: t }
        );
      }

      await EquipmentHistory.create(
        {
          equipment_id: equipment.id,
          event_type: payload.request_type === 'MAINTENANCE' ? 'MAINTENANCE' : 'REPAIR',
          reference_code: repair_code,
          reference_id: created.id,
          from_status: equipment.status,
          to_status: payload.request_type === 'MAINTENANCE' ? equipment.status : 'DAMAGED',
          performed_by: actor.id,
          description: `${
            payload.request_type === 'MAINTENANCE' ? 'Lập lịch bảo trì' : 'Báo hỏng thiết bị'
          }: ${payload.issue_description}`,
        },
        { transaction: t }
      );

      await NotificationService.notifyByRoles(
        {
          roleCodes: ['ADMIN', 'WAREHOUSE_STAFF'],
          title: `Yêu cầu ${payload.request_type === 'MAINTENANCE' ? 'bảo trì' : 'sửa chữa'} mới: ${repair_code}`,
          message: `Thiết bị ${equipment.name} (${equipment.equipment_code}): ${payload.issue_description}`,
          notification_type: 'NEW_REQUEST',
          reference_type: 'REPAIR_REQUEST',
          reference_id: created.id,
        },
        t
      );

      return created;
    });
  }

  /**
   * Tiếp nhận yêu cầu, phân công xử lý, cập nhật tiến độ & chi phí sửa chữa (SC02, SC04, SC05, SC06)
   */
  static async updateRepairProgress(id, payload, actor) {
    const repair = await RepairRequest.findByPk(id);
    if (!repair) {
      throw AppError.notFound('Không tìm thấy phiếu sửa chữa');
    }

    if (['COMPLETED', 'CANCELLED'].includes(repair.status)) {
      throw AppError.badRequest(`Phiếu sửa chữa đã ở trạng thái ${repair.status}, không thể cập nhật tiến độ`);
    }

    const labor = Number(payload.labor_cost ?? repair.labor_cost) || 0;
    const parts = Number(payload.parts_cost ?? repair.parts_cost) || 0;
    const service = Number(payload.service_cost ?? repair.service_cost) || 0;
    const total_cost = labor + parts + service;

    await sequelize.transaction(async (t) => {
      await repair.update(
        {
          assigned_to: payload.assigned_to ?? repair.assigned_to,
          vendor_name: payload.vendor_name ?? repair.vendor_name,
          vendor_phone: payload.vendor_phone ?? repair.vendor_phone,
          fault_category: payload.fault_category ?? repair.fault_category,
          priority: payload.priority ?? repair.priority,
          status: payload.status ?? repair.status,
          labor_cost: labor,
          parts_cost: parts,
          service_cost: service,
          total_cost,
          solution_description: payload.solution_description ?? repair.solution_description,
          replaced_parts: payload.replaced_parts ?? repair.replaced_parts,
          scheduled_date: payload.scheduled_date ?? repair.scheduled_date,
          next_maintenance_date: payload.next_maintenance_date ?? repair.next_maintenance_date,
        },
        { transaction: t }
      );

      if (['RECEIVED', 'IN_PROGRESS', 'WAITING_ACCEPTANCE'].includes(payload.status)) {
        await Equipment.update(
          { status: 'REPAIRING' },
          { where: { id: repair.equipment_id }, transaction: t }
        );
      }
    });

    return RepairService.getRepairById(id);
  }

  /**
   * Nghiệm thu kết quả sửa chữa / bảo trì (SC07)
   */
  static async acceptRepairResult(id, payload, actor) {
    const repair = await RepairRequest.findByPk(id);
    if (!repair) {
      throw AppError.notFound('Không tìm thấy phiếu sửa chữa');
    }

    const equipment = await Equipment.findByPk(repair.equipment_id);
    if (!equipment) {
      throw AppError.notFound('Không tìm thấy thiết bị liên quan');
    }

    const isUnrepairable = payload.status === 'UNREPAIRABLE';
    const conditionAfter = payload.condition_after_repair || (isUnrepairable ? 'BROKEN' : 'GOOD');

    await sequelize.transaction(async (t) => {
      const labor = Number(payload.labor_cost ?? repair.labor_cost) || 0;
      const parts = Number(payload.parts_cost ?? repair.parts_cost) || 0;
      const service = Number(payload.service_cost ?? repair.service_cost) || 0;

      await repair.update(
        {
          status: isUnrepairable ? 'UNREPAIRABLE' : 'COMPLETED',
          labor_cost: labor,
          parts_cost: parts,
          service_cost: service,
          total_cost: labor + parts + service,
          solution_description: payload.solution_description ?? repair.solution_description,
          replaced_parts: payload.replaced_parts ?? repair.replaced_parts,
          next_maintenance_date: payload.next_maintenance_date ?? repair.next_maintenance_date,
          completed_at: new Date(),
          accepted_by: actor.id,
          accepted_at: new Date(),
          condition_after_repair: conditionAfter,
          acceptance_note: payload.acceptance_note || null,
        },
        { transaction: t }
      );

      const newEquipmentStatus = isUnrepairable
        ? 'DAMAGED'
        : equipment.room_id
        ? 'IN_USE'
        : 'AVAILABLE';

      await equipment.update(
        {
          status: newEquipmentStatus,
          condition_status: conditionAfter,
        },
        { transaction: t }
      );

      await EquipmentHistory.create(
        {
          equipment_id: equipment.id,
          event_type: repair.request_type === 'MAINTENANCE' ? 'MAINTENANCE' : 'REPAIR',
          reference_code: repair.repair_code,
          reference_id: repair.id,
          from_status: 'REPAIRING',
          to_status: newEquipmentStatus,
          performed_by: actor.id,
          description: `Nghiệm thu phiếu ${repair.repair_code}: ${
            isUnrepairable ? 'Không thể khắc phục (Đề xuất thanh lý)' : 'Hoàn thành tốt'
          }. Tổng chi phí: ${(labor + parts + service).toLocaleString('vi-VN')} VNĐ`,
        },
        { transaction: t }
      );

      await AuthService.logAudit({
        user_id: actor.id,
        action: 'ACCEPT_REPAIR',
        module: 'REPAIR',
        entity_type: 'RepairRequest',
        entity_id: repair.id,
        description: `Nghiệm thu phiếu sửa chữa ${repair.repair_code}`,
      });
    });

    return RepairService.getRepairById(id);
  }
}

export default RepairService;

