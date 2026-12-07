import SupplyService from '../services/supply.service.js';
import ApiResponse from '../utils/apiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';

export class SupplyController {
  static getSupplies = asyncHandler(async (req, res) => {
    const { supplies, meta } = await SupplyService.getSupplies(req.query);
    return ApiResponse.paginated(res, {
      message: 'Lấy danh sách vật tư tiêu hao thành công',
      data: supplies,
      meta,
    });
  });

  static getSupplyById = asyncHandler(async (req, res) => {
    const supply = await SupplyService.getSupplyById(req.params.id);
    return ApiResponse.success(res, {
      message: 'Lấy chi tiết vật tư và tồn kho thành công',
      data: supply,
    });
  });

  static createSupply = asyncHandler(async (req, res) => {
    const created = await SupplyService.createSupply(req.body, req.user);
    return ApiResponse.created(res, {
      message: 'Thêm mới vật tư tiêu hao thành công',
      data: created,
    });
  });

  static updateSupply = asyncHandler(async (req, res) => {
    const updated = await SupplyService.updateSupply(req.params.id, req.body, req.user);
    return ApiResponse.success(res, {
      message: 'Cập nhật thông tin vật tư thành công',
      data: updated,
    });
  });

  static deactivateSupply = asyncHandler(async (req, res) => {
    const updated = await SupplyService.deactivateSupply(req.params.id, req.user);
    return ApiResponse.success(res, {
      message: 'Đã chuyển vật tư sang trạng thái Ngừng sử dụng',
      data: updated,
    });
  });

  static deleteSupply = asyncHandler(async (req, res) => {
    const result = await SupplyService.deleteSupply(req.params.id, req.user);
    return ApiResponse.success(res, {
      message: 'Đã xóa vật tư thành công',
      data: result,
    });
  });

  static getInventoryStocks = asyncHandler(async (req, res) => {
    const { stocks, meta } = await SupplyService.getInventoryStocks(req.query);
    return ApiResponse.paginated(res, {
      message: 'Tra cứu tồn kho vật tư theo kho thành công',
      data: stocks,
      meta,
    });
  });

  static getLowStockAlerts = asyncHandler(async (req, res) => {
    const alerts = await SupplyService.getLowStockAlerts();
    return ApiResponse.success(res, {
      message: 'Lấy danh sách cảnh báo vật tư sắp hết tồn kho thành công',
      data: alerts,
    });
  });

  static getSupplyLots = asyncHandler(async (req, res) => {
    const { lots, meta } = await SupplyService.getSupplyLots(req.query);
    return ApiResponse.paginated(res, {
      message: 'Lấy danh sách lô hàng vật tư thành công',
      data: lots,
      meta,
    });
  });

  static transferBetweenWarehouses = asyncHandler(async (req, res) => {
    const result = await SupplyService.transferBetweenWarehouses(req.body, req.user);
    return ApiResponse.success(res, {
      message: 'Chuyển kho vật tư thành công',
      data: result,
    });
  });

  static adjustStock = asyncHandler(async (req, res) => {
    const result = await SupplyService.adjustStock(req.body, req.user);
    return ApiResponse.success(res, {
      message: 'Điều chỉnh tồn kho theo biên bản thành công',
      data: result,
    });
  });

  static getStockTransactions = asyncHandler(async (req, res) => {
    const { transactions, meta } = await SupplyService.getStockTransactions(req.query);
    return ApiResponse.paginated(res, {
      message: 'Tra cứu lịch sử biến động tồn kho vật tư thành công',
      data: transactions,
      meta,
    });
  });
}

export default SupplyController;
