import { Op } from 'sequelize';
import {
  Notification,
  User,
  Role,
  InventoryStock,
  Supply,
  Warehouse,
  BorrowRequest,
  RepairRequest,
  Equipment,
} from '../models/index.js';
import AppError from '../utils/appError.js';
import { getPaginationParams, buildPaginationMeta } from '../utils/pagination.js';

export class NotificationService {
  /**
   * Gửi thông báo cho 1 người dùng cụ thể
   */
  static async createNotification({
    user_id,
    title,
    message,
    notification_type = 'SYSTEM',
    reference_type = null,
    reference_id = null,
  }, transaction = null) {
    if (!user_id) return null;
    return Notification.create(
      {
        user_id,
        title,
        message,
        notification_type,
        reference_type,
        reference_id,
        is_read: false,
      },
      { transaction }
    );
  }

  /**
   * Gửi thông báo cho tất cả người dùng thuộc các vai trò chỉ định (VD: PRINCIPAL, WAREHOUSE_STAFF)
   */
  static async notifyByRoles({
    roleCodes = [],
    title,
    message,
    notification_type = 'NEW_REQUEST',
    reference_type = null,
    reference_id = null,
  }, transaction = null) {
    if (!roleCodes.length) return [];

    const users = await User.findAll({
      where: { status: 'ACTIVE' },
      include: [
        {
          model: Role,
          as: 'role',
          where: { code: { [Op.in]: roleCodes } },
        },
      ],
      attributes: ['id'],
      transaction,
    });

    if (!users.length) return [];

    const records = users.map((u) => ({
      user_id: u.id,
      title,
      message,
      notification_type,
      reference_type,
      reference_id,
      is_read: false,
    }));

    return Notification.bulkCreate(records, { transaction });
  }

  /**
   * Lấy danh sách thông báo của người dùng hiện tại
   */
  static async getMyNotifications(userId, query = {}) {
    const { page, limit, offset } = getPaginationParams(query);
    const where = { user_id: userId };

    if (query.is_read !== undefined) {
      where.is_read = query.is_read === 'true' || query.is_read === true;
    }
    if (query.notification_type) {
      where.notification_type = query.notification_type;
    }

    const { count, rows } = await Notification.findAndCountAll({
      where,
      order: [['created_at', 'DESC']],
      limit,
      offset,
    });

    const unreadCount = await Notification.count({
      where: { user_id: userId, is_read: false },
    });

    return {
      notifications: rows,
      unreadCount,
      meta: buildPaginationMeta(count, page, limit),
    };
  }

  /**
   * Đánh dấu 1 thông báo là đã đọc (TBM07)
   */
  static async markAsRead(userId, notificationId) {
    const notification = await Notification.findOne({
      where: { id: notificationId, user_id: userId },
    });

    if (!notification) {
      throw AppError.notFound('Không tìm thấy thông báo');
    }

    if (!notification.is_read) {
      await notification.update({
        is_read: true,
        read_at: new Date(),
      });
    }

    return notification;
  }

  /**
   * Đánh dấu tất cả thông báo của người dùng là đã đọc (TBM07)
   */
  static async markAllAsRead(userId) {
    const [updatedCount] = await Notification.update(
      { is_read: true, read_at: new Date() },
      { where: { user_id: userId, is_read: false } }
    );

    return { updatedCount };
  }

  /**
   * Quét và tạo cảnh báo hệ thống tự động:
   * - Vật tư dưới ngưỡng tồn tối thiểu (TBM04)
   * - Phiếu mượn quá hạn chưa trả (TBM03)
   * - Thiết bị đến hạn bảo trì định kỳ (TBM05)
   */
  static async triggerSystemAlerts() {
    const now = new Date();
    const alertsSummary = {
      overdueBorrows: 0,
      lowStocks: 0,
      maintenanceDue: 0,
    };

    // 1. Quét phiếu mượn quá hạn (TBM03)
    const overdueBorrows = await BorrowRequest.findAll({
      where: {
        status: 'BORROWING',
        expected_return_date: { [Op.lt]: now },
      },
    });

    for (const borrow of overdueBorrows) {
      await borrow.update({ status: 'OVERDUE' });
      await NotificationService.createNotification({
        user_id: borrow.borrower_id,
        title: `Nhắc nhở: Phiếu mượn ${borrow.borrow_code} đã quá hạn trả`,
        message: `Phiếu mượn thiết bị ${borrow.borrow_code} của bạn đã quá hạn trả dự kiến (${borrow.expected_return_date}). Vui lòng liên hệ Phòng Thiết bị để hoàn trả hoặc xin gia hạn.`,
        notification_type: 'OVERDUE_BORROW',
        reference_type: 'BORROW_REQUEST',
        reference_id: borrow.id,
      });
      alertsSummary.overdueBorrows += 1;
    }

    // 2. Quét vật tư tồn kho thấp dưới mức tối thiểu (TBM04)
    const stocks = await InventoryStock.findAll({
      include: [
        { model: Supply, as: 'supply', where: { is_active: true } },
        { model: Warehouse, as: 'warehouse' },
      ],
    });

    const lowStockItems = stocks.filter(
      (s) => s.supply && s.available_quantity <= s.supply.min_stock_level
    );

    if (lowStockItems.length > 0) {
      alertsSummary.lowStocks = lowStockItems.length;
      const itemNames = lowStockItems
        .slice(0, 5)
        .map((s) => `${s.supply.name} (${s.warehouse?.name || 'Kho'}: còn ${s.available_quantity})`)
        .join(', ');

      await NotificationService.notifyByRoles({
        roleCodes: ['ADMIN', 'WAREHOUSE_STAFF'],
        title: `Cảnh báo: Có ${lowStockItems.length} vật tư chạm hoặc dưới ngưỡng tồn tối thiểu`,
        message: `Các vật tư cần bổ sung tồn kho: ${itemNames}`,
        notification_type: 'LOW_STOCK',
        reference_type: 'INVENTORY_STOCK',
      });
    }

    // 3. Quét lịch bảo trì sắp đến hạn trong 7 ngày tới (TBM05)
    const next7Days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const dueMaintenances = await RepairRequest.findAll({
      where: {
        next_maintenance_date: {
          [Op.between]: [now.toISOString().slice(0, 10), next7Days.toISOString().slice(0, 10)],
        },
      },
      include: [{ model: Equipment, as: 'equipment' }],
    });

    if (dueMaintenances.length > 0) {
      alertsSummary.maintenanceDue = dueMaintenances.length;
      await NotificationService.notifyByRoles({
        roleCodes: ['ADMIN', 'WAREHOUSE_STAFF'],
        title: `Nhắc lịch bảo trì: ${dueMaintenances.length} thiết bị sắp đến hạn bảo trì định kỳ`,
        message: `Vui lòng kiểm tra danh sách thiết bị đến hạn bảo trì định kỳ trong 7 ngày tới.`,
        notification_type: 'MAINTENANCE_DUE',
        reference_type: 'REPAIR_REQUEST',
      });
    }

    return alertsSummary;
  }
}

export default NotificationService;

