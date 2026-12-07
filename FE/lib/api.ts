const API_BASE = process.env.NEXT_PUBLIC_API_URL || '/api/v1';

export const TOKEN_STORAGE_KEY = 'eduasset_access_token';

export function getStoredToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token: string | null) {
  if (typeof window === 'undefined') return;
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

export interface ApiResult<T = any> {
  success: boolean;
  message: string;
  data: T;
  meta?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export async function apiRequest<T = any>(
  endpoint: string,
  options: {
    method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    body?: any;
    params?: Record<string, any>;
    token?: string | null;
  } = {}
): Promise<ApiResult<T>> {
  const { method = 'GET', body, params, token } = options;

  let url = endpoint.startsWith('http')
    ? endpoint
    : `${API_BASE}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;

  if (params) {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== '') {
        searchParams.append(key, String(val));
      }
    });
    const qs = searchParams.toString();
    if (qs) url += `${url.includes('?') ? '&' : '?'}${qs}`;
  }

  const authToken = token !== undefined ? token : getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  const response = await fetch(url, {
    method,
    headers,
    body:
      body !== undefined
        ? typeof body === 'string'
          ? body
          : JSON.stringify(body)
        : undefined,
    cache: 'no-store',
  });

  const json = await response.json().catch(() => ({
    success: false,
    message: `Lỗi kết nối máy chủ (${response.status})`,
  }));

  if (!response.ok || json.success === false) {
    const err: any = new Error(json.message || 'Yêu cầu thất bại');
    err.statusCode = response.status;
    err.errorCode = json.errorCode;
    err.errors = json.errors;
    throw err;
  }

  return json as ApiResult<T>;
}

export function formatCurrency(value: number | string | null | undefined): string {
  const num = Number(value) || 0;
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString('vi-VN');
}

export function formatDateTime(value: string | Date | null | undefined): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export interface StatusBadgeInfo {
  label: string;
  badge: string;
  color: string;
}

function makeStatusMap(
  raw: Record<string, { label: string; badge: string }>
): Record<string, StatusBadgeInfo> {
  const out: Record<string, StatusBadgeInfo> = {};
  Object.entries(raw).forEach(([k, v]) => {
    out[k] = { label: v.label, badge: v.badge, color: v.badge };
  });
  return out;
}

export const EQUIPMENT_STATUS_MAP: Record<string, StatusBadgeInfo> = makeStatusMap({
  NEW: { label: 'Mới nhập', badge: 'bg-[#edf4fb] text-[#1e5a99]' },
  AVAILABLE: { label: 'Sẵn sàng', badge: 'bg-[#eef8f3] text-[#357a5f]' },
  IN_USE: { label: 'Đang sử dụng', badge: 'bg-[#e8f3ff] text-[#1d5898]' },
  BORROWED: { label: 'Đang cho mượn', badge: 'bg-[#fff6e7] text-[#b97a22]' },
  DAMAGED: { label: 'Bị hỏng', badge: 'bg-[#fdf0f1] text-[#c04854]' },
  REPAIRING: { label: 'Đang sửa chữa', badge: 'bg-[#f3efff] text-[#6752b5]' },
  LIQUIDATED: { label: 'Đã thanh lý', badge: 'bg-[#f1f3f6] text-[#667085]' },
  INACTIVE: { label: 'Ngừng theo dõi', badge: 'bg-[#f1f3f6] text-[#8a94a6]' },
});

export const CONDITION_STATUS_MAP: Record<string, StatusBadgeInfo> = makeStatusMap({
  GOOD: { label: 'Tốt', badge: 'bg-[#eef8f3] text-[#357a5f]' },
  FAIR: { label: 'Khá / Bình thường', badge: 'bg-[#edf4fb] text-[#1e5a99]' },
  POOR: { label: 'Cũ / Kém', badge: 'bg-[#fff6e7] text-[#b97a22]' },
  BROKEN: { label: 'Hư hỏng', badge: 'bg-[#fdf0f1] text-[#c04854]' },
});

export const WORKFLOW_STATUS_MAP: Record<string, StatusBadgeInfo> = makeStatusMap({
  DRAFT: { label: 'Bản nháp', badge: 'bg-slate-100 text-slate-700 border-slate-200' },
  PENDING: { label: 'Chờ duyệt', badge: 'bg-amber-50 text-amber-700 border-amber-200' },
  APPROVED: { label: 'Đã duyệt', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  REJECTED: { label: 'Từ chối', badge: 'bg-rose-50 text-rose-700 border-rose-200' },
  COMPLETED: { label: 'Đã hoàn tất', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  HANDED_OVER: { label: 'Đã bàn giao', badge: 'bg-teal-50 text-teal-700 border-teal-200' },
  RECALLED: { label: 'Đã thu hồi', badge: 'bg-purple-50 text-purple-700 border-purple-200' },
  BORROWING: { label: 'Đang mượn', badge: 'bg-blue-50 text-blue-700 border-blue-200' },
  RETURNED: { label: 'Đã trả', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  OVERDUE: { label: 'Quá hạn trả', badge: 'bg-rose-50 text-rose-700 border-rose-200' },
  CANCELLED: { label: 'Đã hủy', badge: 'bg-slate-100 text-slate-500 border-slate-200' },
  NEW: { label: 'Mới báo hỏng', badge: 'bg-amber-50 text-amber-700 border-amber-200' },
  RECEIVED: { label: 'Đã tiếp nhận', badge: 'bg-sky-50 text-sky-700 border-sky-200' },
  IN_PROGRESS: { label: 'Đang thực hiện', badge: 'bg-blue-50 text-blue-700 border-blue-200' },
  WAITING_ACCEPTANCE: { label: 'Chờ nghiệm thu', badge: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  PENDING_APPROVAL: { label: 'Chờ duyệt biên bản', badge: 'bg-amber-50 text-amber-700 border-amber-200' },
  UNREPAIRABLE: { label: 'Không thể sửa', badge: 'bg-rose-50 text-rose-700 border-rose-200' },
  ACTIVE: { label: 'Đang hoạt động', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  LOCKED: { label: 'Đã khóa', badge: 'bg-rose-50 text-rose-700 border-rose-200' },
  INACTIVE: { label: 'Ngừng hoạt động', badge: 'bg-slate-100 text-slate-500 border-slate-200' },
});

