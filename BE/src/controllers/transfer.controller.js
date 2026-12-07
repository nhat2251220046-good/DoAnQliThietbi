import TransferService from '../services/transfer.service.js';
import ApiResponse from '../utils/apiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';

export class TransferController {
  static getTransfers = asyncHandler(async (req, res) => {
    const { transfers, meta } = await TransferService.getTransfers(req.query);
    return ApiResponse.paginated(res, {
      message: 'Lấy danh sách phiếu điều chuyển thiết bị thành công',
      data: transfers,
      meta,
    });
  });

  static getTransferById = asyncHandler(async (req, res) => {
    const transfer = await TransferService.getTransferById(req.params.id);
    return ApiResponse.success(res, {
      message: 'Lấy chi tiết phiếu điều chuyển thành công',
      data: transfer,
    });
  });

  static createTransfer = asyncHandler(async (req, res) => {
    const created = await TransferService.createTransfer(req.body, req.user);
    return ApiResponse.created(res, {
      message: 'Tạo đề xuất điều chuyển thiết bị thành công',
      data: created,
    });
  });

  static approveOrReject = asyncHandler(async (req, res) => {
    const updated = await TransferService.approveOrReject(req.params.id, req.body, req.user);
    return ApiResponse.success(res, {
      message:
        req.body.action === 'REJECT'
          ? 'Đã từ chối đề xuất điều chuyển'
          : 'Phê duyệt đề xuất điều chuyển thiết bị thành công',
      data: updated,
    });
  });

  static completeTransfer = asyncHandler(async (req, res) => {
    const updated = await TransferService.completeTransfer(req.params.id, req.body, req.user);
    return ApiResponse.success(res, {
      message: 'Xác nhận bàn giao và cập nhật vị trí thiết bị điều chuyển thành công (QĐ08)',
      data: updated,
    });
  });
}

export default TransferController;

