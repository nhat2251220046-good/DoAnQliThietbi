import EquipmentService from '../services/equipment.service.js';
import ApiResponse from '../utils/apiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';

export class EquipmentController {
  static getEquipments = asyncHandler(async (req, res) => {
    const { equipments, meta } = await EquipmentService.getEquipments(req.query);
    return ApiResponse.paginated(res, {
      message: 'Lấy danh sách thiết bị thành công',
      data: equipments,
      meta,
    });
  });

  static getEquipmentById = asyncHandler(async (req, res) => {
    const equipment = await EquipmentService.getEquipmentById(req.params.id);
    return ApiResponse.success(res, {
      message: 'Lấy thông tin chi tiết thiết bị thành công',
      data: equipment,
    });
  });

  static lookupByCodeOrQr = asyncHandler(async (req, res) => {
    const equipment = await EquipmentService.lookupByCodeOrQr(req.params.code);
    return ApiResponse.success(res, {
      message: 'Tra cứu nhanh thiết bị bằng mã QR / Serial thành công',
      data: equipment,
    });
  });

  static createEquipment = asyncHandler(async (req, res) => {
    const created = await EquipmentService.createEquipment(req.body, req.user);
    return ApiResponse.created(res, {
      message: 'Thêm mới hồ sơ thiết bị thành công',
      data: created,
    });
  });

  static updateEquipment = asyncHandler(async (req, res) => {
    const updated = await EquipmentService.updateEquipment(
      req.params.id,
      req.body,
      req.user
    );
    return ApiResponse.success(res, {
      message: 'Cập nhật hồ sơ thiết bị thành công',
      data: updated,
    });
  });

  static deleteEquipment = asyncHandler(async (req, res) => {
    const result = await EquipmentService.deleteEquipment(
      req.params.id,
      req.body?.reason || req.query?.reason,
      req.user
    );
    return ApiResponse.success(res, {
      message: 'Đã xóa hồ sơ thiết bị thành công',
      data: result,
    });
  });

  static deactivateEquipment = asyncHandler(async (req, res) => {
    const updated = await EquipmentService.deactivateEquipment(
      req.params.id,
      req.body.reason,
      req.user
    );
    return ApiResponse.success(res, {
      message: 'Đã chuyển thiết bị sang trạng thái ngừng theo dõi (TB03, QĐ10)',
      data: updated,
    });
  });

  static getEquipmentHistory = asyncHandler(async (req, res) => {
    const { equipment, histories, meta } = await EquipmentService.getEquipmentHistory(
      req.params.id,
      req.query
    );
    return ApiResponse.paginated(res, {
      message: 'Lấy lịch sử vòng đời thiết bị thành công',
      data: { equipment, histories },
      meta,
    });
  });

  static getQrLabelsData = asyncHandler(async (req, res) => {
    const labels = await EquipmentService.getQrLabelsData(req.query);
    return ApiResponse.success(res, {
      message: 'Xuất dữ liệu in tem QR / danh sách thiết bị thành công',
      data: labels,
    });
  });
}

export default EquipmentController;

