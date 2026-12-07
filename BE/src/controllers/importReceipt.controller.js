import ImportReceiptService from '../services/importReceipt.service.js';
import ApiResponse from '../utils/apiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';

export class ImportReceiptController {
  static getImportReceipts = asyncHandler(async (req, res) => {
    const { receipts, meta } = await ImportReceiptService.getImportReceipts(req.query);
    return ApiResponse.paginated(res, {
      message: 'Lấy danh sách phiếu nhập kho thành công',
      data: receipts,
      meta,
    });
  });

  static getImportReceiptById = asyncHandler(async (req, res) => {
    const receipt = await ImportReceiptService.getImportReceiptById(req.params.id);
    return ApiResponse.success(res, {
      message: 'Lấy chi tiết phiếu nhập kho thành công',
      data: receipt,
    });
  });

  static createImportReceipt = asyncHandler(async (req, res) => {
    const created = await ImportReceiptService.createImportReceipt(req.body, req.user);
    return ApiResponse.created(res, {
      message: 'Lập phiếu nhập kho thành công',
      data: created,
    });
  });

  static approveOrReject = asyncHandler(async (req, res) => {
    const updated = await ImportReceiptService.approveOrReject(
      req.params.id,
      req.body,
      req.user
    );
    return ApiResponse.success(res, {
      message:
        req.body.action === 'REJECT'
          ? 'Đã từ chối phiếu nhập kho'
          : 'Phê duyệt phiếu nhập kho thành công',
      data: updated,
    });
  });

  static confirmReceiveAndPostStock = asyncHandler(async (req, res) => {
    const result = await ImportReceiptService.confirmReceiveAndPostStock(
      req.params.id,
      req.body,
      req.user
    );
    return ApiResponse.success(res, {
      message: 'Xác nhận nhận hàng, ghi tăng tồn kho và tạo hồ sơ thiết bị thành công (QĐ03)',
      data: result,
    });
  });

  static cancelImportReceipt = asyncHandler(async (req, res) => {
    const updated = await ImportReceiptService.cancelImportReceipt(
      req.params.id,
      req.body.reason,
      req.user
    );
    return ApiResponse.success(res, {
      message: 'Hủy phiếu nhập kho chưa ghi sổ thành công',
      data: updated,
    });
  });
}

export default ImportReceiptController;

