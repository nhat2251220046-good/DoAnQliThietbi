import RepairService from '../services/repair.service.js';
import ApiResponse from '../utils/apiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';

export class RepairController {
  static getRepairs = asyncHandler(async (req, res) => {
    const { repairs, meta } = await RepairService.getRepairs(req.query, req.user);
    return ApiResponse.paginated(res, {
      message: 'Lấy danh sách phiếu sửa chữa & bảo trì thành công',
      data: repairs,
      meta,
    });
  });

  static getRepairById = asyncHandler(async (req, res) => {
    const repair = await RepairService.getRepairById(req.params.id);
    return ApiResponse.success(res, {
      message: 'Lấy chi tiết phiếu sửa chữa & bảo trì thành công',
      data: repair,
    });
  });

  static createRepairRequest = asyncHandler(async (req, res) => {
    const created = await RepairService.createRepairRequest(req.body, req.user);
    return ApiResponse.created(res, {
      message: 'Tạo yêu cầu sửa chữa / lịch bảo trì thành công',
      data: created,
    });
  });

  static updateRepairProgress = asyncHandler(async (req, res) => {
    const updated = await RepairService.updateRepairProgress(
      req.params.id,
      req.body,
      req.user
    );
    return ApiResponse.success(res, {
      message: 'Cập nhật tiến độ và chi phí sửa chữa thành công',
      data: updated,
    });
  });

  static acceptRepairResult = asyncHandler(async (req, res) => {
    const updated = await RepairService.acceptRepairResult(
      req.params.id,
      req.body,
      req.user
    );
    return ApiResponse.success(res, {
      message: 'Nghiệm thu kết quả sửa chữa / bảo trì thành công',
      data: updated,
    });
  });
}

export default RepairController;

