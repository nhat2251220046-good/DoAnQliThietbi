import InventoryCheckService from '../services/inventoryCheck.service.js';
import ApiResponse from '../utils/apiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';

export class InventoryCheckController {
  static getInventoryChecks = asyncHandler(async (req, res) => {
    const { checks, meta } = await InventoryCheckService.getInventoryChecks(req.query);
    return ApiResponse.paginated(res, {
      message: 'Lấy danh sách các đợt kiểm kê thành công',
      data: checks,
      meta,
    });
  });

  static getInventoryCheckById = asyncHandler(async (req, res) => {
    const check = await InventoryCheckService.getInventoryCheckById(req.params.id);
    return ApiResponse.success(res, {
      message: 'Lấy chi tiết đợt kiểm kê và đối chiếu chênh lệch thành công',
      data: check,
    });
  });

  static createInventoryCheck = asyncHandler(async (req, res) => {
    const created = await InventoryCheckService.createInventoryCheck(req.body, req.user);
    return ApiResponse.created(res, {
      message: 'Tạo đợt kiểm kê và chốt danh sách kiểm kê thành công',
      data: created,
    });
  });

  static recordCheckResults = asyncHandler(async (req, res) => {
    const updated = await InventoryCheckService.recordCheckResults(
      req.params.id,
      req.body,
      req.user
    );
    return ApiResponse.success(res, {
      message: 'Ghi nhận số liệu thực tế và đối chiếu kiểm kê thành công',
      data: updated,
    });
  });

  static approveInventoryCheck = asyncHandler(async (req, res) => {
    const updated = await InventoryCheckService.approveInventoryCheck(
      req.params.id,
      req.body,
      req.user
    );
    return ApiResponse.success(res, {
      message:
        req.body.action === 'REJECT'
          ? 'Đã từ chối kết quả kiểm kê'
          : 'Phê duyệt biên bản kiểm kê và đồng bộ số liệu sau kiểm kê thành công',
      data: updated,
    });
  });
}

export default InventoryCheckController;

