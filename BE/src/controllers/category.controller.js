import CategoryService from '../services/category.service.js';
import ApiResponse from '../utils/apiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';

export class CategoryController {
  static list = asyncHandler(async (req, res) => {
    const { items, resourceName, meta } = await CategoryService.list(
      req.params.resource,
      req.query
    );
    return ApiResponse.paginated(res, {
      message: `Lấy danh sách ${resourceName} thành công`,
      data: items,
      meta,
    });
  });

  static getById = asyncHandler(async (req, res) => {
    const item = await CategoryService.getById(req.params.resource, req.params.id);
    return ApiResponse.success(res, {
      message: 'Lấy chi tiết danh mục thành công',
      data: item,
    });
  });

  static create = asyncHandler(async (req, res) => {
    const created = await CategoryService.create(req.params.resource, req.body);
    return ApiResponse.created(res, {
      message: 'Thêm mới danh mục thành công',
      data: created,
    });
  });

  static update = asyncHandler(async (req, res) => {
    const updated = await CategoryService.update(
      req.params.resource,
      req.params.id,
      req.body
    );
    return ApiResponse.success(res, {
      message: 'Cập nhật danh mục thành công',
      data: updated,
    });
  });

  static deactivate = asyncHandler(async (req, res) => {
    const updated = await CategoryService.deactivate(
      req.params.resource,
      req.params.id
    );
    return ApiResponse.success(res, {
      message: 'Đã chuyển danh mục sang trạng thái ngừng sử dụng (QĐ10)',
      data: updated,
    });
  });

  static remove = asyncHandler(async (req, res) => {
    const result = await CategoryService.remove(
      req.params.resource,
      req.params.id
    );
    return ApiResponse.success(res, {
      message:
        result.mode === 'HARD_DELETE'
          ? 'Xóa danh mục thành công'
          : 'Danh mục đã phát sinh giao dịch nên được chuyển sang trạng thái ngừng sử dụng (QĐ10)',
      data: result,
    });
  });
}

export default CategoryController;
