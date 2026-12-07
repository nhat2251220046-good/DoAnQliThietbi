import NotificationService from '../services/notification.service.js';
import ApiResponse from '../utils/apiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';

export class NotificationController {
  static getMyNotifications = asyncHandler(async (req, res) => {
    const { notifications, unreadCount, meta } =
      await NotificationService.getMyNotifications(req.user.id, req.query);
    return ApiResponse.paginated(res, {
      message: 'Lấy danh sách thông báo thành công',
      data: { notifications, unreadCount },
      meta,
    });
  });

  static markAsRead = asyncHandler(async (req, res) => {
    const updated = await NotificationService.markAsRead(req.user.id, req.params.id);
    return ApiResponse.success(res, {
      message: 'Đánh dấu đã đọc thông báo thành công',
      data: updated,
    });
  });

  static markAllAsRead = asyncHandler(async (req, res) => {
    const result = await NotificationService.markAllAsRead(req.user.id);
    return ApiResponse.success(res, {
      message: 'Đánh dấu tất cả thông báo là đã đọc thành công',
      data: result,
    });
  });

  static triggerSystemAlerts = asyncHandler(async (req, res) => {
    const summary = await NotificationService.triggerSystemAlerts();
    return ApiResponse.success(res, {
      message: 'Quét và gửi cảnh báo tự động (tồn thấp, quá hạn mượn, nhắc bảo trì) thành công',
      data: summary,
    });
  });
}

export default NotificationController;

