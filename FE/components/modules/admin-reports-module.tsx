'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  BarChart3,
  ShieldCheck,
  History,
  Download,
  Printer,
  Plus,
  Search,
  Edit,
  Lock,
  Unlock,
  KeyRound,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  X,
  Save,
} from 'lucide-react';
import {
  apiRequest,
  formatCurrency,
  formatDate,
  formatDateTime,
  EQUIPMENT_STATUS_MAP,
  WORKFLOW_STATUS_MAP,
} from '@/lib/api';
import { useAuth } from '@/lib/auth-context';

export type AdminReportMode = 'bao-cao' | 'phan-quyen' | 'nhat-ky' | 'settings';

export function AdminReportsModule({ mode }: { mode: AdminReportMode }) {
  const { user, hasRole, hasPermission, refreshProfile } = useAuth();
  const isAdmin = hasRole(['ADMIN']) || hasPermission('USER_MANAGE');
  const isPrincipal = hasRole(['PRINCIPAL']);
  const isWarehouse = hasRole(['WAREHOUSE_STAFF']);
  const isAccountant = hasRole(['ACCOUNTANT']);

  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // ==================== BAO CAO STATE ====================
  // Phân loại tab báo cáo theo vai trò:
  // - Ban Giám hiệu & Quản trị: Tổng hợp (cả 3 tab)
  // - Kế toán: Báo cáo Giá trị tài sản & Khấu hao
  // - Thủ kho / Thiết bị: Báo cáo Nghiệp vụ kho & Mượn trả/sửa chữa
  const [reportTab, setReportTab] = useState<'VALUATION' | 'WAREHOUSE' | 'OPERATIONS'>(() => {
    if (isWarehouse) return 'WAREHOUSE';
    return 'VALUATION';
  });
  const [dashboardReport, setDashboardReport] = useState<any | null>(null);
  const [warehouseReport, setWarehouseReport] = useState<any | null>(null);
  const [operationsReport, setOperationsReport] = useState<any | null>(null);

  // ==================== PHAN QUYEN & USERS STATE ====================
  const [adminTab, setAdminTab] = useState<'USERS' | 'ROLES'>('USERS');
  const [users, setUsers] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [permissions, setPermissions] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [selectedRoleId, setSelectedRoleId] = useState<number>(1);
  const [selectedRolePermIds, setSelectedRolePermIds] = useState<number[]>([]);
  const [showUserModal, setShowUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState<any | null>(null);
  const [userForm, setUserForm] = useState({
    employee_code: '',
    username: '',
    full_name: '',
    email: '',
    phone: '',
    position: '',
    role_id: 6,
    department_id: '',
    password: '123456',
  });

  // ==================== AUDIT LOGS STATE ====================
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [logSearch, setLogSearch] = useState('');
  const [logModuleFilter, setLogModuleFilter] = useState('');

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  const loadReportsData = useCallback(async () => {
    setLoading(true);
    try {
      const [dashRes, whRes, opRes] = await Promise.all([
        apiRequest<any>('/reports/dashboard'),
        apiRequest<any>('/reports/inventory-warehouse'),
        apiRequest<any>('/reports/operations'),
      ]);
      setDashboardReport(dashRes.data);
      setWarehouseReport(whRes.data);
      setOperationsReport(opRes.data);
    } catch (err: any) {
      showToast('error', err.message || 'Không thể tải báo cáo tổng hợp');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    try {
      const query = new URLSearchParams({ limit: '100' });
      if (userSearch.trim()) query.set('search', userSearch.trim());

      const [uRes, rRes, pRes, dRes] = await Promise.all([
        apiRequest<any[]>(`/users?${query.toString()}`),
        apiRequest<any[]>('/users/roles/all'),
        apiRequest<any[]>('/users/permissions/all'),
        apiRequest<any[]>('/categories/departments?limit=100'),
      ]);
      setUsers(uRes.data || []);
      const roleList = rRes.data || [];
      setRoles(roleList);
      setPermissions(pRes.data || []);
      setDepartments(dRes.data || []);

      const activeRole = roleList.find((r: any) => r.id === selectedRoleId) || roleList[0];
      if (activeRole) {
        setSelectedRoleId(activeRole.id);
        setSelectedRolePermIds((activeRole.permissions || []).map((p: any) => p.id));
      }
    } catch (err: any) {
      showToast('error', err.message || 'Lỗi tải dữ liệu phân quyền');
    } finally {
      setLoading(false);
    }
  }, [userSearch, selectedRoleId]);

  const loadAuditLogs = useCallback(async () => {
    setLoading(true);
    try {
      const query = new URLSearchParams({ limit: '50' });
      if (logSearch.trim()) query.set('search', logSearch.trim());
      if (logModuleFilter) query.set('module', logModuleFilter);

      const res = await apiRequest<any[]>(`/users/audit-logs/all?${query.toString()}`);
      setAuditLogs(res.data || []);
    } catch (err: any) {
      showToast('error', err.message || 'Lỗi tải nhật ký hoạt động');
    } finally {
      setLoading(false);
    }
  }, [logSearch, logModuleFilter]);

  useEffect(() => {
    if (mode === 'bao-cao') {
      loadReportsData();
    } else if (mode === 'nhat-ky') {
      loadAuditLogs();
    } else {
      loadAdminData();
    }
  }, [mode, loadReportsData, loadAuditLogs, loadAdminData]);

  // Export CSV (BC14, QĐ12)
  const handleExportReport = async (reportType: 'EQUIPMENTS' | 'STOCKS') => {
    try {
      const res = await apiRequest<any>(`/reports/export?report_type=${reportType}`);
      const payload = res.data;
      const rows = payload?.rows || [];
      if (rows.length === 0) {
        showToast('error', 'Không có dữ liệu để xuất');
        return;
      }

      const headers = Object.keys(rows[0]);
      const csvLines = [
        headers.join(','),
        ...rows.map((r: any) =>
          headers
            .map((h) => {
              const v = r[h];
              const str = typeof v === 'object' && v !== null ? JSON.stringify(v) : String(v ?? '');
              return `"${str.replace(/"/g, '""')}"`;
            })
            .join(',')
        ),
      ];
      const blob = new Blob(['\uFEFF' + csvLines.join('\n')], {
        type: 'text/csv;charset=utf-8;',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `BaoCao_${reportType}_${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('success', `Đã xuất file CSV (${rows.length} dòng) thành công (BC14)`);
    } catch (err: any) {
      showToast('error', err.message);
    }
  };

  // User CRUD & Actions (TK05)
  const openCreateUser = () => {
    setEditingUser(null);
    setUserForm({
      employee_code: '',
      username: '',
      full_name: '',
      email: '',
      phone: '',
      position: 'Giáo viên bộ môn',
      role_id: roles[roles.length - 1]?.id || 6,
      department_id: String(departments[0]?.id || ''),
      password: '123456',
    });
    setShowUserModal(true);
  };

  const openEditUser = (u: any) => {
    setEditingUser(u);
    setUserForm({
      employee_code: u.employee_code || '',
      username: u.username || '',
      full_name: u.full_name || '',
      email: u.email || '',
      phone: u.phone || '',
      position: u.position || '',
      role_id: u.role_id || u.role?.id || 6,
      department_id: u.department_id ? String(u.department_id) : '',
      password: '',
    });
    setShowUserModal(true);
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload: any = {
        ...userForm,
        role_id: Number(userForm.role_id),
        department_id: userForm.department_id ? Number(userForm.department_id) : null,
      };
      if (editingUser) {
        delete payload.password;
        delete payload.username;
        await apiRequest(`/users/${editingUser.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showToast('success', 'Đã cập nhật hồ sơ tài khoản thành công (TK05)');
      } else {
        await apiRequest('/users', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast('success', 'Đã tạo tài khoản nhân sự mới thành công (TK05)');
      }
      setShowUserModal(false);
      loadAdminData();
    } catch (err: any) {
      showToast('error', err.message);
    }
  };

  const handleToggleUserStatus = async (u: any) => {
    const nextStatus = u.status === 'ACTIVE' ? 'LOCKED' : 'ACTIVE';
    try {
      await apiRequest(`/users/${u.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      showToast(
        'success',
        nextStatus === 'LOCKED'
          ? `Đã khóa tài khoản ${u.username} (QĐ10)`
          : `Đã mở khóa tài khoản ${u.username}`
      );
      loadAdminData();
    } catch (err: any) {
      showToast('error', err.message);
    }
  };

  const handleResetPassword = async (u: any) => {
    const newPass = prompt(`Nhập mật khẩu mới cho tài khoản "${u.username}":`, '123456');
    if (!newPass) return;
    try {
      await apiRequest(`/users/${u.id}/reset-password`, {
        method: 'PATCH',
        body: JSON.stringify({ new_password: newPass }),
      });
      showToast('success', `Đã đặt lại mật khẩu cho ${u.full_name}`);
    } catch (err: any) {
      showToast('error', err.message);
    }
  };

  const handleSaveRolePermissions = async () => {
    try {
      await apiRequest(`/users/roles/${selectedRoleId}/permissions`, {
        method: 'PUT',
        body: JSON.stringify({ permission_ids: selectedRolePermIds }),
      });
      showToast('success', 'Đã lưu cấu hình phân quyền chức năng cho vai trò (TK07)');
      await Promise.all([loadAdminData(), refreshProfile()]);
    } catch (err: any) {
      showToast('error', err.message);
    }
  };

  return (
    <div className="space-y-6">
      {toast && (
        <div
          className={`print:hidden no-print fixed bottom-6 right-6 z-[99999] flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-2xl border text-sm font-semibold transition-all ${
            toast.type === 'success'
              ? 'bg-emerald-600 border-emerald-700 text-white shadow-emerald-500/20'
              : 'bg-rose-600 border-rose-700 text-white shadow-rose-500/20'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-white shrink-0" />
          ) : (
            <AlertTriangle className="w-5 h-5 text-white shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* ==================== MODE: BAO CAO (BC01 - BC14) ==================== */}
      {mode === 'bao-cao' && (
        <>
          {/* Print Official Header (Only visible when printing) */}
          <div className="hidden print:block border-b-2 border-slate-800 pb-4 mb-6 text-slate-900">
            <div className="grid grid-cols-2 gap-4 text-center text-xs">
              <div>
                <div className="uppercase font-medium text-slate-700">SỞ GIÁO DỤC VÀ ĐÀO TẠO</div>
                <div className="uppercase font-bold text-slate-900 mt-0.5">
                  TRƯỜNG THPT CHUYÊN EDUASSET
                </div>
                <div className="w-24 border-b border-slate-700 mx-auto mt-1" />
              </div>
              <div>
                <div className="uppercase font-bold text-slate-900">
                  CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM
                </div>
                <div className="font-semibold text-slate-800 mt-0.5">
                  Độc lập - Tự do - Hạnh phúc
                </div>
                <div className="w-32 border-b border-slate-700 mx-auto mt-1" />
              </div>
            </div>

            <div className="text-center mt-5">
              <h1 className="text-lg font-bold uppercase tracking-wide text-slate-900">
                {reportTab === 'VALUATION'
                  ? 'BÁO CÁO TỔNG HỢP GIÁ TRỊ & PHÂN BỔ THIẾT BỊ TÀI SẢN'
                  : reportTab === 'WAREHOUSE'
                    ? 'BÁO CÁO TỔNG HỢP NHẬP – XUẤT – TỒN KHO VẬT TƯ'
                    : 'BÁO CÁO HOẠT ĐỘNG SỬA CHỮA, BẢO TRÌ & THANH LÝ TÀI SẢN'}
              </h1>
              <p className="text-xs text-slate-600 mt-1">
                Ngày xuất báo cáo: {new Date().toLocaleDateString('vi-VN')} · Người lập:{' '}
                <span className="font-semibold text-slate-800">{user?.full_name || 'Quản trị viên'}</span> ({user?.role?.name || ''})
              </p>
            </div>
          </div>

          {/* Action Toolbar */}
          <div className="print:hidden no-print flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
            <div className="flex flex-wrap items-center gap-2">
              {(isAdmin || isPrincipal || isAccountant) && (
                <button
                  onClick={() => setReportTab('VALUATION')}
                  className={`px-4 py-2 text-xs font-semibold rounded-xl transition-all ${
                    reportTab === 'VALUATION'
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  1. Giá trị & Phân bổ Thiết bị
                </button>
              )}
              {(isAdmin || isPrincipal || isAccountant || isWarehouse) && (
                <button
                  onClick={() => setReportTab('WAREHOUSE')}
                  className={`px-4 py-2 text-xs font-semibold rounded-xl transition-all ${
                    reportTab === 'WAREHOUSE'
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  2. Nhập – Xuất – Tồn Kho
                </button>
              )}
              {(isAdmin || isPrincipal || isWarehouse) && (
                <button
                  onClick={() => setReportTab('OPERATIONS')}
                  className={`px-4 py-2 text-xs font-semibold rounded-xl transition-all ${
                    reportTab === 'OPERATIONS'
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  3. Hoạt động Mượn / Sửa / Thanh lý
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => handleExportReport('EQUIPMENTS')}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-medium hover:bg-slate-50 shadow-xs"
              >
                <Download className="w-3.5 h-3.5 text-blue-600" />
                Xuất CSV Thiết bị
              </button>
              <button
                onClick={() => handleExportReport('STOCKS')}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-medium hover:bg-slate-50 shadow-xs"
              >
                <Download className="w-3.5 h-3.5 text-emerald-600" />
                Xuất CSV Tồn kho
              </button>
              <button
                onClick={() => window.print()}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 shadow-xs"
              >
                <Printer className="w-3.5 h-3.5" />
                In Báo cáo
              </button>
            </div>
          </div>

          {reportTab === 'VALUATION' && dashboardReport && (
            <div className="space-y-6">
              {/* KPI Cards (BC05) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 print:grid-cols-4 gap-4 print:gap-2.5">
                <div className="bg-white p-4 print:p-3 rounded-2xl print:rounded-xl border border-slate-200/80 print:border-slate-300 shadow-xs min-w-0">
                  <div className="text-xs print:text-[11px] text-slate-500 font-medium">
                    Tổng thiết bị đang theo dõi
                  </div>
                  <div className="text-xl xl:text-2xl print:text-base font-bold text-slate-900 mt-1 break-words">
                    {dashboardReport.assetValuation?.active_equipment_count} chiếc
                  </div>
                </div>
                <div className="bg-white p-4 print:p-3 rounded-2xl print:rounded-xl border border-slate-200/80 print:border-slate-300 shadow-xs min-w-0">
                  <div className="text-xs print:text-[11px] text-slate-500 font-medium">
                    Tổng Nguyên giá Tài sản (BC05)
                  </div>
                  <div className="text-xl xl:text-2xl print:text-base font-bold text-blue-600 mt-1 break-words">
                    {formatCurrency(dashboardReport.assetValuation?.total_origin_price)}
                  </div>
                </div>
                <div className="bg-white p-4 print:p-3 rounded-2xl print:rounded-xl border border-slate-200/80 print:border-slate-300 shadow-xs min-w-0">
                  <div className="text-xs print:text-[11px] text-slate-500 font-medium">Hao mòn lũy kế</div>
                  <div className="text-xl xl:text-2xl print:text-base font-bold text-amber-600 mt-1 break-words">
                    {formatCurrency(
                      dashboardReport.assetValuation?.total_accumulated_depreciation
                    )}
                  </div>
                </div>
                <div className="bg-white p-4 print:p-3 rounded-2xl print:rounded-xl border border-slate-200/80 print:border-slate-300 shadow-xs min-w-0">
                  <div className="text-xs print:text-[11px] text-slate-500 font-medium">
                    Giá trị còn lại trên sổ sách
                  </div>
                  <div className="text-xl xl:text-2xl print:text-base font-bold text-emerald-600 mt-1 break-words">
                    {formatCurrency(dashboardReport.assetValuation?.total_residual_value)}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 print:grid-cols-1 gap-6 print:gap-5">
                {/* By Category (BC02) */}
                <div className="bg-white rounded-2xl print:rounded-xl border border-slate-200/80 print:border-slate-300 p-5 print:p-4 shadow-xs break-inside-avoid">
                  <h3 className="text-sm font-bold text-slate-900 mb-4">
                    Thống kê Thiết bị theo Nhóm Danh mục (BC02)
                  </h3>
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50 text-slate-500 uppercase">
                      <tr>
                        <th className="px-3 py-2 text-left">Nhóm thiết bị</th>
                        <th className="px-3 py-2 text-right">Số lượng</th>
                        <th className="px-3 py-2 text-right">Tổng nguyên giá</th>
                        <th className="px-3 py-2 text-right">Giá trị còn lại</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(dashboardReport.equipmentsByCategory || []).map((row: any, i: number) => (
                        <tr key={i}>
                          <td className="px-3 py-2.5 font-semibold text-slate-800">
                            {row.category?.name || 'Khác'}
                          </td>
                          <td className="px-3 py-2.5 text-right font-bold">{row.count}</td>
                          <td className="px-3 py-2.5 text-right">
                            {formatCurrency(row.total_origin_price)}
                          </td>
                          <td className="px-3 py-2.5 text-right text-emerald-700 font-semibold">
                            {formatCurrency(row.total_residual_value)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* By Department (BC04) */}
                <div className="bg-white rounded-2xl print:rounded-xl border border-slate-200/80 print:border-slate-300 p-5 print:p-4 shadow-xs break-inside-avoid">
                  <h3 className="text-sm font-bold text-slate-900 mb-4">
                    Phân bổ Thiết bị theo Phòng ban / Bộ môn (BC04)
                  </h3>
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50 text-slate-500 uppercase">
                      <tr>
                        <th className="px-3 py-2 text-left">Đơn vị / Bộ môn</th>
                        <th className="px-3 py-2 text-right">Số lượng TB</th>
                        <th className="px-3 py-2 text-right">Tổng nguyên giá</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(dashboardReport.equipmentsByDepartment || []).map((row: any, i: number) => (
                        <tr key={i}>
                          <td className="px-3 py-2.5 font-semibold text-slate-800">
                            {row.department?.name || 'Lưu kho trung tâm'}
                          </td>
                          <td className="px-3 py-2.5 text-right font-bold">{row.count}</td>
                          <td className="px-3 py-2.5 text-right font-semibold text-blue-600">
                            {formatCurrency(row.total_origin_price)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {reportTab === 'WAREHOUSE' && warehouseReport && (
            <div className="grid grid-cols-1 lg:grid-cols-2 print:grid-cols-1 gap-6 print:gap-5">
              <div className="bg-white rounded-2xl print:rounded-xl border border-slate-200/80 print:border-slate-300 p-5 print:p-4 shadow-xs break-inside-avoid">
                <h3 className="text-sm font-bold text-slate-900 mb-4">
                  Tổng hợp Giá trị Nhập kho theo Nhà cung cấp (BC06)
                </h3>
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 text-slate-500 uppercase">
                    <tr>
                      <th className="px-3 py-2 text-left">Nhà cung cấp</th>
                      <th className="px-3 py-2 text-right">Số phiếu nhập</th>
                      <th className="px-3 py-2 text-right">Tổng giá trị đã nhập</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(warehouseReport.importsBySupplier || []).map((row: any, i: number) => (
                      <tr key={i}>
                        <td className="px-3 py-2.5 font-semibold text-slate-800">
                          {row.supplier?.name || 'Nguồn cấp phát / Tài trợ'}
                        </td>
                        <td className="px-3 py-2.5 text-right">{row.receipt_count}</td>
                        <td className="px-3 py-2.5 text-right font-bold text-blue-600">
                          {formatCurrency(row.total_amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="bg-white rounded-2xl print:rounded-xl border border-slate-200/80 print:border-slate-300 p-5 print:p-4 shadow-xs break-inside-avoid">
                <h3 className="text-sm font-bold text-slate-900 mb-4">
                  Báo cáo Tồn kho Vật tư Hiện hành (BC08)
                </h3>
                <div className="max-h-80 print:max-h-none overflow-y-auto print:overflow-visible">
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50 text-slate-500 uppercase sticky top-0 print:static">
                      <tr>
                        <th className="px-3 py-2 text-left">Vật tư</th>
                        <th className="px-3 py-2 text-left">Kho</th>
                        <th className="px-3 py-2 text-right">Tồn thực tế</th>
                        <th className="px-3 py-2 text-right">Định mức tối thiểu</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(warehouseReport.currentStocks || []).map((st: any) => (
                        <tr key={st.id}>
                          <td className="px-3 py-2 font-semibold text-slate-800">
                            {st.supply?.name}
                          </td>
                          <td className="px-3 py-2 text-slate-500">{st.warehouse?.name}</td>
                          <td className="px-3 py-2 text-right font-bold text-emerald-700">
                            {st.quantity}
                          </td>
                          <td className="px-3 py-2 text-right text-slate-500">
                            {st.supply?.min_stock_level || 0}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {reportTab === 'OPERATIONS' && operationsReport && (
            <div className="grid grid-cols-1 lg:grid-cols-2 print:grid-cols-1 gap-6 print:gap-5">
              <div className="bg-white rounded-2xl print:rounded-xl border border-slate-200/80 print:border-slate-300 p-5 print:p-4 shadow-xs break-inside-avoid">
                <h3 className="text-sm font-bold text-slate-900 mb-4">
                  Thống kê Chi phí Sửa chữa & Bảo trì (BC11)
                </h3>
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 text-slate-500 uppercase">
                    <tr>
                      <th className="px-3 py-2 text-left">Trạng thái</th>
                      <th className="px-3 py-2 text-left">Nhóm lỗi</th>
                      <th className="px-3 py-2 text-right">Số ca</th>
                      <th className="px-3 py-2 text-right">Tổng chi phí</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(operationsReport.repairReport?.statsByStatusAndFault || []).map(
                      (r: any, idx: number) => (
                        <tr key={idx}>
                          <td className="px-3 py-2 font-semibold">
                            {WORKFLOW_STATUS_MAP[r.status]?.label || r.status}
                          </td>
                          <td className="px-3 py-2 text-slate-500">
                            {r.fault_category === 'HARDWARE'
                              ? 'Phần cứng / Linh kiện'
                              : r.fault_category === 'SOFTWARE'
                                ? 'Phần mềm / Hệ điều hành'
                                : r.fault_category === 'ELECTRICAL'
                                  ? 'Nguồn điện / Chập cháy'
                                  : r.fault_category === 'MECHANICAL'
                                    ? 'Cơ khí / Vật lý'
                                    : r.fault_category}
                          </td>
                          <td className="px-3 py-2 text-right font-bold">{r.repair_count}</td>
                          <td className="px-3 py-2 text-right font-bold text-blue-600">
                            {formatCurrency(r.grand_total_cost)}
                          </td>
                        </tr>
                      )
                    )}
                  </tbody>
                </table>
              </div>

              <div className="bg-white rounded-2xl print:rounded-xl border border-slate-200/80 print:border-slate-300 p-5 print:p-4 shadow-xs break-inside-avoid">
                <h3 className="text-sm font-bold text-slate-900 mb-4">
                  Tổng hợp Thanh lý & Giá trị Thu hồi (BC13)
                </h3>
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 text-slate-500 uppercase">
                    <tr>
                      <th className="px-3 py-2 text-left">Phương thức</th>
                      <th className="px-3 py-2 text-right">Số đợt</th>
                      <th className="px-3 py-2 text-right">Nguyên giá TL</th>
                      <th className="px-3 py-2 text-right">Thu hồi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(operationsReport.disposalReport?.statsByMethod || []).map(
                      (d: any, idx: number) => (
                        <tr key={idx}>
                          <td className="px-3 py-2 font-semibold">
                            {d.disposal_method === 'SALE'
                              ? 'Bán thanh lý / Đấu giá'
                              : d.disposal_method === 'DESTRUCTION'
                                ? 'Tiêu hủy tại chỗ'
                                : d.disposal_method === 'TRANSFER'
                                  ? 'Điều chuyển ngoài'
                                  : d.disposal_method}
                          </td>
                          <td className="px-3 py-2 text-right">{d.receipt_count}</td>
                          <td className="px-3 py-2 text-right">
                            {formatCurrency(d.sum_original_value)}
                          </td>
                          <td className="px-3 py-2 text-right font-bold text-emerald-700">
                            {formatCurrency(d.sum_recovered_amount)}
                          </td>
                        </tr>
                      )
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Print Signature Block (Only visible when printing) */}
          <div className="hidden print:grid grid-cols-3 gap-6 text-center text-xs mt-10 pt-4 break-inside-avoid text-slate-900">
            <div>
              <div className="font-bold uppercase">NGƯỜI LẬP BIỂU</div>
              <div className="italic text-[11px] text-slate-600 mt-0.5">(Ký, ghi rõ họ tên)</div>
              <div className="mt-16 font-semibold">{user?.full_name || ''}</div>
            </div>
            <div>
              <div className="font-bold uppercase">KẾ TOÁN TÀI SẢN</div>
              <div className="italic text-[11px] text-slate-600 mt-0.5">(Ký, ghi rõ họ tên)</div>
            </div>
            <div>
              <div className="font-bold uppercase">THỦ TRƯỞNG ĐƠN VỊ</div>
              <div className="italic text-[11px] text-slate-600 mt-0.5">
                (Ký tên, đóng dấu)
              </div>
            </div>
          </div>
        </>
      )}

      {/* ==================== MODE: PHAN QUYEN & SETTINGS (TK05 - TK07) ==================== */}
      {(mode === 'phan-quyen' || mode === 'settings') && (
        <>
          {/* Action & Navigation Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setAdminTab('USERS')}
                className={`px-4 py-2 text-sm font-semibold rounded-xl transition-all ${
                  adminTab === 'USERS'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                Danh sách Tài khoản ({users.length})
              </button>
              <button
                onClick={() => setAdminTab('ROLES')}
                className={`px-4 py-2 text-sm font-semibold rounded-xl transition-all ${
                  adminTab === 'ROLES'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                Vai trò & Ma trận Phân quyền
              </button>
            </div>

            {adminTab === 'USERS' && isAdmin && (
              <button
                onClick={openCreateUser}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm transition"
              >
                <Plus className="w-4 h-4" />
                Thêm Tài khoản Nhân sự
              </button>
            )}
          </div>

          {adminTab === 'USERS' ? (
            <div className="space-y-4">
              <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex items-center justify-between gap-3">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Tìm theo mã NV, họ tên, username, email..."
                    className="w-full pl-10 pr-4 py-2 text-sm rounded-xl border border-slate-200"
                  />
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-slate-50/80 border-b border-slate-200/80 text-left text-xs font-semibold text-slate-500 uppercase">
                        <th className="px-4 py-3.5">Mã NV / Tài khoản</th>
                        <th className="px-4 py-3.5">Họ và tên / Chức vụ</th>
                        <th className="px-4 py-3.5">Vai trò (Role)</th>
                        <th className="px-4 py-3.5">Đơn vị / Bộ môn</th>
                        <th className="px-4 py-3.5">Trạng thái</th>
                        {isAdmin && <th className="px-4 py-3.5 text-right">Thao tác</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {users.map((u) => (
                        <tr key={u.id} className="hover:bg-slate-50/60">
                          <td className="px-4 py-3.5">
                            <div className="font-mono text-xs font-bold text-blue-600">
                              {u.employee_code}
                            </div>
                            <div className="text-xs text-slate-500">@{u.username}</div>
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="font-semibold text-slate-800">{u.full_name}</div>
                            <div className="text-xs text-slate-500">
                              {u.position || '—'} • {u.email}
                            </div>
                          </td>
                          <td className="px-4 py-3.5">
                            <span className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-semibold">
                              {u.role?.name || u.role?.code}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-xs text-slate-600">
                            {u.department?.name || 'Toàn trường'}
                          </td>
                          <td className="px-4 py-3.5">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                                u.status === 'ACTIVE'
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-red-50 text-red-700'
                              }`}
                            >
                              {u.status === 'ACTIVE' ? 'Hoạt động' : 'Đã khóa'}
                            </span>
                          </td>
                          {isAdmin && (
                            <td className="px-4 py-3.5 text-right">
                              <div className="inline-flex items-center gap-1">
                                <button
                                  onClick={() => openEditUser(u)}
                                  className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50"
                                  title="Chỉnh sửa thông tin"
                                >
                                  <Edit className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => handleResetPassword(u)}
                                  className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50"
                                  title="Đặt lại mật khẩu"
                                >
                                  <KeyRound className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => handleToggleUserStatus(u)}
                                  className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50"
                                  title={
                                    u.status === 'ACTIVE' ? 'Khóa tài khoản' : 'Mở khóa tài khoản'
                                  }
                                >
                                  {u.status === 'ACTIVE' ? (
                                    <Lock className="w-4 h-4" />
                                  ) : (
                                    <Unlock className="w-4 h-4 text-emerald-600" />
                                  )}
                                </button>
                              </div>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Role list */}
              <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-2 h-fit">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 px-2 mb-2">
                  Danh sách 6 Vai trò Hệ thống (TK06)
                </h3>
                {roles.map((r) => {
                  const active = r.id === selectedRoleId;
                  return (
                    <button
                      key={r.id}
                      onClick={() => {
                        setSelectedRoleId(r.id);
                        setSelectedRolePermIds((r.permissions || []).map((p: any) => p.id));
                      }}
                      className={`w-full text-left p-3 rounded-xl border transition-all ${
                        active
                          ? 'bg-blue-600 border-blue-600 text-white'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-sm">{r.name}</span>
                        <span
                          className={`text-[10px] font-mono px-2 py-0.5 rounded ${
                            active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {r.code}
                        </span>
                      </div>
                      <p
                        className={`text-xs mt-1 ${
                          active ? 'text-blue-100' : 'text-slate-500'
                        }`}
                      >
                        {r.description}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Permission Matrix */}
              <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      Phân quyền Chức năng Chi tiết (TK07)
                    </h3>
                    <p className="text-xs text-slate-500">
                      Đang chọn:{' '}
                      <b>{roles.find((r) => r.id === selectedRoleId)?.name}</b> (
                      {selectedRolePermIds.length}/{permissions.length} quyền được cấp)
                    </p>
                  </div>
                  {isAdmin && (
                    <button
                      onClick={handleSaveRolePermissions}
                      className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm"
                    >
                      <Save className="w-3.5 h-3.5" />
                      Lưu Phân quyền
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[460px] overflow-y-auto pr-1">
                  {permissions.map((perm) => {
                    const checked = selectedRolePermIds.includes(perm.id);
                    return (
                      <label
                        key={perm.id}
                        className={`flex items-start gap-2.5 p-3 rounded-xl border text-xs cursor-pointer transition-colors ${
                          checked
                            ? 'bg-blue-50/60 border-blue-200 text-slate-900'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <input
                          type="checkbox"
                          disabled={!isAdmin}
                          checked={checked}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedRolePermIds([...selectedRolePermIds, perm.id]);
                            } else {
                              setSelectedRolePermIds(
                                selectedRolePermIds.filter((id) => id !== perm.id)
                              );
                            }
                          }}
                          className="mt-0.5 rounded border-slate-300 text-blue-600"
                        />
                        <div>
                          <div className="font-semibold">{perm.name}</div>
                          <div className="font-mono text-[10px] text-slate-400">
                            {perm.module} • {perm.code}
                          </div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Create / Edit User Modal */}
          {showUserModal && (
            <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-lg">
                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
                  <h3 className="text-lg font-bold text-slate-900">
                    {editingUser ? 'Cập nhật Tài khoản Nhân sự' : 'Thêm Tài khoản Nhân sự mới'}
                  </h3>
                  <button
                    onClick={() => setShowUserModal(false)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <form onSubmit={handleSaveUser} className="p-6 space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Mã nhân sự
                      </label>
                      <input
                        type="text"
                        value={userForm.employee_code}
                        onChange={(e) =>
                          setUserForm({ ...userForm, employee_code: e.target.value })
                        }
                        placeholder="Tự sinh nếu để trống"
                        className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Tên đăng nhập *
                      </label>
                      <input
                        type="text"
                        required
                        disabled={Boolean(editingUser)}
                        value={userForm.username}
                        onChange={(e) => setUserForm({ ...userForm, username: e.target.value })}
                        className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 disabled:bg-slate-100"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Họ và tên *
                      </label>
                      <input
                        type="text"
                        required
                        value={userForm.full_name}
                        onChange={(e) => setUserForm({ ...userForm, full_name: e.target.value })}
                        className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Email *
                      </label>
                      <input
                        type="email"
                        required
                        value={userForm.email}
                        onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                        className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Vai trò (Role) *
                      </label>
                      <select
                        required
                        value={userForm.role_id}
                        onChange={(e) =>
                          setUserForm({ ...userForm, role_id: Number(e.target.value) })
                        }
                        className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                      >
                        {roles.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Thuộc Bộ môn / Phòng ban
                      </label>
                      <select
                        value={userForm.department_id}
                        onChange={(e) =>
                          setUserForm({ ...userForm, department_id: e.target.value })
                        }
                        className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                      >
                        <option value="">-- Cấp trường --</option>
                        {departments.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {!editingUser && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Mật khẩu khởi tạo *
                      </label>
                      <input
                        type="text"
                        required
                        value={userForm.password}
                        onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                        className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                      />
                    </div>
                  )}

                  <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setShowUserModal(false)}
                      className="px-4 py-2 rounded-xl border border-slate-200 text-sm"
                    >
                      Hủy
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold"
                    >
                      Lưu Tài khoản
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </>
      )}

      {/* ==================== MODE: NHAT KY HOAT DONG (TK09) ==================== */}
      {mode === 'nhat-ky' && (
        <>
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={logSearch}
                onChange={(e) => setLogSearch(e.target.value)}
                placeholder="Tìm theo nội dung hành động, mã phiếu..."
                className="w-full pl-10 pr-4 py-2 text-sm rounded-xl border border-slate-200"
              />
            </div>
            <div className="flex items-center gap-2">
              <select
                value={logModuleFilter}
                onChange={(e) => setLogModuleFilter(e.target.value)}
                className="px-3.5 py-2 text-sm rounded-xl border border-slate-200 bg-white"
              >
                <option value="">Tất cả phân hệ</option>
                <option value="AUTH">Xác thực (AUTH)</option>
                <option value="USER">Tài khoản (USER)</option>
                <option value="EQUIPMENT">Thiết bị (EQUIPMENT)</option>
                <option value="SUPPLY">Vật tư (SUPPLY)</option>
                <option value="IMPORT">Nhập kho (IMPORT)</option>
                <option value="ALLOCATION">Cấp phát (ALLOCATION)</option>
                <option value="TRANSFER">Điều chuyển (TRANSFER)</option>
                <option value="REPAIR">Sửa chữa (REPAIR)</option>
                <option value="INVENTORY_CHECK">Kiểm kê (INVENTORY_CHECK)</option>
                <option value="DISPOSAL">Thanh lý (DISPOSAL)</option>
              </select>
              <button
                onClick={loadAuditLogs}
                className="p-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                title="Làm mới"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-200/80 text-left text-xs font-semibold text-slate-500 uppercase">
                    <th className="px-4 py-3.5">Thời gian</th>
                    <th className="px-4 py-3.5">Người thao tác</th>
                    <th className="px-4 py-3.5">Phân hệ / Hành động</th>
                    <th className="px-4 py-3.5">Chi tiết thao tác</th>
                    <th className="px-4 py-3.5">IP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {auditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                        {formatDateTime(log.created_at)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-800 text-xs">
                          {log.user?.full_name || 'Hệ thống'}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {log.user?.employee_code || ''}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-mono text-[11px] font-bold">
                          {log.module} • {log.action}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-700">{log.description}</td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-400">
                        {log.ip_address || '127.0.0.1'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

