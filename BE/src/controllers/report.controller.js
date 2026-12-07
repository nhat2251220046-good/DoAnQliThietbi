import ReportService from '../services/report.service.js';
import ApiResponse from '../utils/apiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';

export class ReportController {
  static getPublicSummary = asyncHandler(async (req, res) => {
    const data = await ReportService.getPublicSummary();
    return ApiResponse.success(res, {
      message: 'Lấy số liệu tổng hợp công khai thành công',
      data,
    });
  });

  static getDashboardOverview = asyncHandler(async (req, res) => {
    const data = await ReportService.getDashboardOverview(req.query, req.user);
    return ApiResponse.success(res, {
      message: 'Lấy số liệu tổng quan Dashboard & giá trị tài sản thành công',
      data,
    });
  });

  static getInventoryAndWarehouseReport = asyncHandler(async (req, res) => {
    const data = await ReportService.getInventoryAndWarehouseReport(req.query);
    return ApiResponse.success(res, {
      message: 'Lấy báo cáo Nhập - Xuất - Tồn kho và Cấp phát thành công',
      data,
    });
  });

  static getOperationsReport = asyncHandler(async (req, res) => {
    const data = await ReportService.getOperationsReport(req.query);
    return ApiResponse.success(res, {
      message: 'Lấy báo cáo nghiệp vụ Mượn trả, Sửa chữa, Kiểm kê và Thanh lý thành công',
      data,
    });
  });

  static exportReportData = asyncHandler(async (req, res) => {
    const data = await ReportService.exportReportData(req.query);
    return ApiResponse.success(res, {
      message: 'Xuất dữ liệu báo cáo thành công',
      data,
    });
  });
}

export default ReportController;

