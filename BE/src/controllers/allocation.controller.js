import AllocationService from '../services/allocation.service.js';
import ApiResponse from '../utils/apiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';

export class AllocationController {
  static getAllocations = asyncHandler(async (req, res) => {
    const { allocations, meta } = await AllocationService.getAllocations(req.query, req.user);
    return ApiResponse.paginated(res, {
      message: 'Lấy danh sách đề nghị cấp phát & xuất kho thành công',
      data: allocations,
      meta,
    });
  });

  static getAllocationById = asyncHandler(async (req, res) => {
    const allocation = await AllocationService.getAllocationById(req.params.id);
    return ApiResponse.success(res, {
      message: 'Lấy chi tiết đề nghị cấp phát thành công',
      data: allocation,
    });
  });

  static createAllocation = asyncHandler(async (req, res) => {
    const created = await AllocationService.createAllocation(req.body, req.user);
    return ApiResponse.created(res, {
      message: 'Tạo đề nghị cấp phát thiết bị / vật tư thành công',
      data: created,
    });
  });

  static approveOrReject = asyncHandler(async (req, res) => {
    const updated = await AllocationService.approveOrReject(
      req.params.id,
      req.body,
      req.user
    );
    return ApiResponse.success(res, {
      message:
        req.body.action === 'REJECT'
          ? 'Đã từ chối đề nghị cấp phát'
          : 'Phê duyệt đề nghị cấp phát thành công',
      data: updated,
    });
  });

  static confirmHandover = asyncHandler(async (req, res) => {
    const updated = await AllocationService.confirmHandover(
      req.params.id,
      req.body,
      req.user
    );
    return ApiResponse.success(res, {
      message: 'Xác nhận xuất kho và bàn giao cấp phát thành công (QĐ04)',
      data: updated,
    });
  });

  static recallEquipment = asyncHandler(async (req, res) => {
    const updated = await AllocationService.recallEquipment(
      req.params.id,
      req.body,
      req.user
    );
    return ApiResponse.success(res, {
      message: 'Thu hồi thiết bị về kho thành công (CP09)',
      data: updated,
    });
  });
}

export default AllocationController;

