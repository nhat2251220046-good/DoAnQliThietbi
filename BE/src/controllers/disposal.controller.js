import DisposalService from '../services/disposal.service.js';
import ApiResponse from '../utils/apiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';

export class DisposalController {
  static getDisposals = asyncHandler(async (req, res) => {
    const { disposals, meta } = await DisposalService.getDisposals(req.query);
    return ApiResponse.paginated(res, {
      message: 'Lấy danh sách hồ sơ thanh lý tài sản thành công',
      data: disposals,
      meta,
    });
  });

  static getDisposalById = asyncHandler(async (req, res) => {
    const disposal = await DisposalService.getDisposalById(req.params.id);
    return ApiResponse.success(res, {
      message: 'Lấy chi tiết hồ sơ thanh lý thành công',
      data: disposal,
    });
  });

  static createDisposal = asyncHandler(async (req, res) => {
    const created = await DisposalService.createDisposal(req.body, req.user);
    return ApiResponse.created(res, {
      message: 'Tạo đề xuất thanh lý tài sản thành công',
      data: created,
    });
  });

  static approveAndCompleteDisposal = asyncHandler(async (req, res) => {
    const updated = await DisposalService.approveAndCompleteDisposal(
      req.params.id,
      req.body,
      req.user
    );
    return ApiResponse.success(res, {
      message:
        req.body.action === 'REJECT'
          ? 'Đã từ chối đề xuất thanh lý tài sản'
          : 'Phê duyệt và hoàn tất thanh lý tài sản thành công',
      data: updated,
    });
  });
}

export default DisposalController;

