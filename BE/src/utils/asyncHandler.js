/**
 * Wrapper bọc các hàm async trong Controller để tự động chuyển lỗi tới error.middleware
 */
export const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

export default asyncHandler;

