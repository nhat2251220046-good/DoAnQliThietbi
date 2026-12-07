/**
 * Helper tính toán tham số phân trang (page, limit, offset) và tạo đối tượng meta chuẩn
 */
export const getPaginationParams = (query = {}, defaultLimit = 10, maxLimit = 100) => {
  let page = parseInt(query.page, 10);
  let limit = parseInt(query.limit, 10);

  if (Number.isNaN(page) || page < 1) page = 1;
  if (Number.isNaN(limit) || limit < 1) limit = defaultLimit;
  if (limit > maxLimit) limit = maxLimit;

  const offset = (page - 1) * limit;

  return { page, limit, offset };
};

export const buildPaginationMeta = (total = 0, page = 1, limit = 10) => {
  const totalItems = Number(total) || 0;
  const totalPages = limit > 0 ? Math.ceil(totalItems / limit) : 0;

  return {
    page: Number(page),
    limit: Number(limit),
    total: totalItems,
    totalPages,
  };
};

/**
 * Helper sinh mã chứng từ / mã định danh tự động (VD: TB-20261031-001)
 */
export const generateCode = (prefix = 'CODE') => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const randomSuffix = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${y}${m}${d}-${randomSuffix}`;
};

export default {
  getPaginationParams,
  buildPaginationMeta,
  generateCode,
};

