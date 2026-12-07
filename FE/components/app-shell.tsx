'use client';

import { QrScannerButton } from './qr-scanner-button';
import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  Archive,
  ArrowDownToLine,
  Bell,
  Box,
  CalendarDays,
  CheckCheck,
  ChevronDown,
  ClipboardCheck,
  Clock3,
  FileBarChart2,
  FileText,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  QrCode,
  RefreshCw,
  Search,
  Settings,
  Truck,
  User,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { DEMO_ACCOUNTS, useAuth } from '@/lib/auth-context';
import { apiRequest, EQUIPMENT_STATUS_MAP, formatCurrency, formatDateTime } from '@/lib/api';
import { LoginScreen } from './login-screen';

interface AppShellProps {
  activeSlug: string;
  title: string;
  description?: string;
  headerActions?: React.ReactNode;
  children: React.ReactNode;
}

export function AppShell({
  activeSlug,
  title,
  description,
  headerActions,
  children,
}: AppShellProps) {
  const { user, loading, logout, quickSwitchAccount, refreshProfile, hasPermission } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Counters trên thanh menu trái lấy từ DB
  const [counters, setCounters] = useState<{
    totalEquipments: number;
    lowStockCount: number;
    pendingBorrows: number;
    openRepairs: number;
  }>({
    totalEquipments: 0,
    lowStockCount: 0,
    pendingBorrows: 0,
    openRepairs: 0,
  });

  // Notifications
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  // Account & Profile Modal
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [profileForm, setProfileForm] = useState({
    full_name: '',
    email: '',
    phone: '',
  });
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
  });
  const [profileMsg, setProfileMsg] = useState('');

  // Quick QR / Code Lookup Modal
  const [qrLookupOpen, setQrLookupOpen] = useState(false);
  const [qrInput, setQrInput] = useState('');
  const [qrResult, setQrResult] = useState<any | null>(null);
  const [qrError, setQrError] = useState('');

  const fetchShellData = useCallback(async () => {
    if (!user) return;
    try {
      const [dashRes, notifRes] = await Promise.all([
        apiRequest('/reports/dashboard').catch(() => null),
        apiRequest('/notifications', { params: { limit: 12 } }).catch(() => null),
      ]);

      if (dashRes?.data) {
        const d = dashRes.data;
        const totalEq = (d.equipmentsByStatus || []).reduce(
          (sum: number, item: any) => sum + Number(item.count || 0),
          0
        );
        setCounters({
          totalEquipments: totalEq,
          lowStockCount: Number(d.pendingCounters?.lowStockCount || 0),
          pendingBorrows: Number(d.pendingCounters?.pendingBorrows || 0),
          openRepairs: Number(d.pendingCounters?.openRepairs || 0),
        });
      }

      if (notifRes?.data) {
        setNotifications(notifRes.data.notifications || []);
        setUnreadCount(Number(notifRes.data.unreadCount || 0));
      }
    } catch {
      // ignore
    }
  }, [user]);

  useEffect(() => {
    fetchShellData();
  }, [fetchShellData]);

  useEffect(() => {
    if (user) {
      setProfileForm({
        full_name: user.full_name || '',
        email: user.email || '',
        phone: user.phone || '',
      });
    }
  }, [user]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f7f8fa] flex items-center justify-center text-[#172033]">
        <div className="flex items-center gap-3 rounded-xl bg-white px-6 py-4 shadow-sm border border-[#e7eaf0]">
          <RefreshCw className="size-5 animate-spin text-[#1e4f86]" />
          <span className="text-[13px] font-semibold">Đang tải dữ liệu hệ thống từ MySQL...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginScreen />;
  }

  const initials = user.full_name
    ? user.full_name
        .split(' ')
        .slice(-2)
        .map((w) => w[0])
        .join('')
        .toUpperCase()
    : 'U';

  const roleCode = user.role?.code || 'TEACHER';
  const isAdmin = roleCode === 'ADMIN';
  const isPrincipal = roleCode === 'PRINCIPAL';
  const isWarehouse = roleCode === 'WAREHOUSE_STAFF';
  const isAccountant = roleCode === 'ACCOUNTANT';
  const isDeptHead = roleCode === 'DEPARTMENT_HEAD';

  const navGroups = [
    {
      label: 'Tổng quan',
      items: [
        { label: 'Dashboard', icon: LayoutDashboard, href: '/', slug: '' },
      ],
    },
    {
      label: 'Quản lý tài sản',
      items: [
        ...(isAdmin || hasPermission('EQUIPMENT_VIEW', 'EQUIPMENT_MANAGE')
          ? [
              {
                label: 'Thiết bị',
                icon: Box,
                href: '/thiet-bi',
                slug: 'thiet-bi',
              },
            ]
          : []),
        ...(isAdmin || hasPermission('SUPPLY_VIEW', 'SUPPLY_MANAGE')
          ? [
              {
                label: 'Vật tư & kho',
                icon: Package,
                href: '/vat-tu',
                slug: 'vat-tu',
              },
            ]
          : []),
        ...(isAdmin || hasPermission('CATEGORY_VIEW', 'CATEGORY_MANAGE')
          ? [{ label: 'Danh mục', icon: FileText, href: '/danh-muc', slug: 'danh-muc' }]
          : []),
      ],
    },
    {
      label: 'Nghiệp vụ',
      items: [
        ...(isAdmin ||
        isAccountant ||
        hasPermission(
          'IMPORT_CREATE',
          'IMPORT_APPROVE',
          'ALLOCATION_CREATE',
          'ALLOCATION_APPROVE',
          'ALLOCATION_HANDOVER'
        )
          ? [
              {
                label: 'Nhập – xuất & Cấp phát',
                icon: ArrowDownToLine,
                href: '/nhap-xuat',
                slug: 'nhap-xuat',
              },
            ]
          : []),
        ...(isAdmin || isPrincipal || isAccountant || hasPermission('BORROW_REQUEST', 'BORROW_MANAGE')
          ? [
              {
                label: 'Mượn – trả',
                icon: CalendarDays,
                href: '/muon-tra',
                slug: 'muon-tra',
              },
            ]
          : []),
        ...(isAdmin || isAccountant || hasPermission('TRANSFER_MANAGE', 'TRANSFER_APPROVE')
          ? [{ label: 'Điều chuyển', icon: Truck, href: '/dieu-chuyen', slug: 'dieu-chuyen' }]
          : []),
        ...(isAdmin || isAccountant || hasPermission('REPAIR_REPORT', 'REPAIR_MANAGE')
          ? [
              {
                label: 'Sửa chữa & Bảo trì',
                icon: Wrench,
                href: '/sua-chua',
                slug: 'sua-chua',
              },
            ]
          : []),
        ...(isAdmin ||
        isAccountant ||
        hasPermission('INVENTORY_CHECK_MANAGE', 'INVENTORY_CHECK_APPROVE')
          ? [{ label: 'Kiểm kê', icon: ClipboardCheck, href: '/kiem-ke', slug: 'kiem-ke' }]
          : []),
        ...(isAdmin || isAccountant || hasPermission('DISPOSAL_MANAGE', 'DISPOSAL_APPROVE')
          ? [{ label: 'Thanh lý tài sản', icon: Archive, href: '/thanh-ly', slug: 'thanh-ly' }]
          : []),
      ],
    },
    {
      label: 'Phân tích & Quản trị',
      items: [
        ...(isAdmin || hasPermission('REPORT_VIEW')
          ? [{ label: 'Báo cáo thống kê', icon: FileBarChart2, href: '/bao-cao', slug: 'bao-cao' }]
          : []),
        ...(isAdmin || hasPermission('USER_VIEW', 'USER_MANAGE')
          ? [
              { label: 'Nhật ký hoạt động', icon: Clock3, href: '/nhat-ky', slug: 'nhat-ky' },
              { label: 'Tài khoản & Phân quyền', icon: Users, href: '/phan-quyen', slug: 'phan-quyen' },
            ]
          : []),
      ],
    },
  ].filter((group) => group.items.length > 0);

  const handleMarkNotificationRead = async (id: number) => {
    try {
      await apiRequest(`/notifications/${id}/read`, { method: 'PATCH' });
      fetchShellData();
    } catch {
      // ignore
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await apiRequest('/notifications/read-all', { method: 'PATCH' });
      fetchShellData();
    } catch {
      // ignore
    }
  };

  const handleTriggerAlerts = async () => {
    try {
      await apiRequest('/notifications/trigger-alerts', { method: 'POST' });
      fetchShellData();
    } catch {
      // ignore
    }
  };

  const lookupByCode = async (code: string) => {
    setQrError('');
    setQrResult(null);
    if (!code.trim()) return;
    try {
      const res = await apiRequest(`/equipments/lookup/${encodeURIComponent(code.trim())}`);
      setQrResult(res.data);
    } catch (err: any) {
      setQrError(err.message || 'Không tìm thấy thiết bị');
    }
  };

  const handleLookupQr = async (e: React.FormEvent) => {
    e.preventDefault();
    await lookupByCode(qrInput);
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg('');
    try {
      await apiRequest('/auth/me', {
        method: 'PUT',
        body: profileForm,
      });
      await refreshProfile();
      setProfileMsg('Cập nhật thông tin cá nhân thành công!');
    } catch (err: any) {
      setProfileMsg(err.message || 'Lỗi cập nhật thông tin');
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg('');
    try {
      await apiRequest('/auth/change-password', {
        method: 'PUT',
        body: passwordForm,
      });
      setPasswordForm({ currentPassword: '', newPassword: '' });
      setProfileMsg('Đổi mật khẩu thành công!');
    } catch (err: any) {
      setProfileMsg(err.message || 'Lỗi đổi mật khẩu');
    }
  };

  return (
    <div className="min-h-screen bg-[#f7f8fa] text-[#172033]">
      {/* SIDEBAR */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[256px] flex-col border-r border-[#e7eaf0] bg-white transition-transform duration-300 lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-[72px] items-center justify-between px-6">
          <Link href="/" className="flex items-center gap-3" onClick={() => setSidebarOpen(false)}>
            <span className="flex size-9 items-center justify-center rounded-xl bg-[#1e4f86] text-white shadow-[0_5px_12px_rgba(30,79,134,.2)]">
              <Box className="size-[19px]" strokeWidth={2.5} />
            </span>
            <span>
              <span className="block text-[15px] font-bold tracking-[-.02em]">EduAsset</span>
              <span className="block text-[10px] font-medium uppercase tracking-[.15em] text-[#98a2b3]">
                Quản lý tài sản
              </span>
            </span>
          </Link>
          <button
            className="rounded-lg p-1.5 text-[#98a2b3] hover:bg-[#f3f5f8] lg:hidden"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="size-5" />
          </button>
        </div>

        <div className="mx-4 mb-4 h-px bg-[#edf0f4]" />

        <nav className="flex-1 overflow-y-auto px-3 pb-4">
          {navGroups.map((group) => (
            <div key={group.label} className="mb-5">
              <p className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-[.13em] text-[#a2acbc]">
                {group.label}
              </p>
              <div className="flex flex-col gap-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = item.slug === activeSlug;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setSidebarOpen(false)}
                      className={`group flex items-center justify-between rounded-[9px] px-3 py-2.5 text-[13px] font-medium transition-colors ${
                        active
                          ? 'bg-[#edf4fb] text-[#1e5a99] font-semibold'
                          : 'text-[#667085] hover:bg-[#f7f8fa] hover:text-[#1e4f86]'
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <Icon
                          className={`size-[17px] ${
                            active
                              ? 'text-[#1e5a99]'
                              : 'text-[#98a2b3] group-hover:text-[#1e4f86]'
                          }`}
                        />
                        {item.label}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-[#edf0f4] p-3">
          <button
            type="button"
            onClick={() => setProfileModalOpen(true)}
            className="w-full flex items-center gap-3 rounded-[9px] px-3 py-2 text-[12px] font-medium text-[#667085] hover:bg-[#f7f8fa]"
          >
            <Settings className="size-[16px] text-[#98a2b3]" />
            Thông tin cá nhân & Mật khẩu
          </button>

          <div className="mt-2 flex items-center gap-2.5 rounded-xl bg-[#f7f8fa] p-2.5">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#d9e9f8] text-[11px] font-bold text-[#1e5a99]">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[12px] font-semibold text-[#172033]">
                {user.full_name}
              </p>
              <p className="truncate text-[10px] text-[#1e5a99] font-medium">
                {user.role?.name || user.role?.code}
              </p>
            </div>
            <button
              type="button"
              onClick={logout}
              title="Đăng xuất"
              className="rounded-lg p-1.5 text-[#98a2b3] hover:bg-[#fdf0f1] hover:text-[#c04854]"
            >
              <LogOut className="size-4" />
            </button>
          </div>
        </div>
      </aside>

      {sidebarOpen && (
        <button
          className="fixed inset-0 z-30 bg-[#142033]/20 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-label="Đóng menu"
        />
      )}

      {/* MAIN CONTENT */}
      <main className="lg:pl-[256px]">
        <header className="sticky top-0 z-20 flex h-[72px] items-center justify-between border-b border-[#e7eaf0] bg-white/95 px-5 backdrop-blur-md sm:px-8">
          <div className="flex items-center gap-3">
            <button
              className="rounded-lg p-2 text-[#667085] hover:bg-[#f3f5f8] lg:hidden"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="size-5" />
            </button>
            <div className="hidden items-center gap-2 text-[12px] text-[#98a2b3] sm:flex">
              <Link href="/" className="hover:text-[#1e4f86]">
                EduAsset
              </Link>
              <span>/</span>
              <span className="font-semibold text-[#344054]">{title}</span>
            </div>
            <span className="text-[14px] font-semibold sm:hidden">{title}</span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Nút Tra cứu nhanh Mã QR / Serial (TB09, KK05) */}
            <button
              type="button"
              onClick={() => {
                setQrLookupOpen(true);
                setQrError('');
              }}
              className="hidden md:flex items-center gap-2 rounded-lg border border-[#e7eaf0] bg-[#f8fafc] px-3 py-1.5 text-[12px] font-medium text-[#475467] hover:border-[#1e4f86]"
            >
              <QrCode className="size-3.5 text-[#1e5a99]" />
              Tra cứu QR / Serial
            </button>

            {/* Hiển thị Đơn vị công tác & Vai trò hiện hành */}
            <div className="hidden xl:flex items-center gap-2 rounded-lg border border-[#e7eaf0] bg-[#f8fafc] px-3 py-1.5 text-[11px]">
              <span className="font-semibold text-[#1e4f86]">
                {user.department?.name || 'Trường THPT Chuyên'}
              </span>
              <span className="text-[#d0d5dd]">•</span>
              <span className="font-medium text-[#475467]">
                {user.role?.name || user.position || 'Cán bộ'}
              </span>
            </div>

            {/* Chuông thông báo (TBM01-TBM07) */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen(!notifOpen)}
                className="relative rounded-lg p-2 text-[#667085] hover:bg-[#f3f5f8]"
              >
                <Bell className="size-[18px]" />
                {unreadCount > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex size-4 items-center justify-center rounded-full bg-[#e06461] text-[9px] font-bold text-white">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-[360px] rounded-xl border border-[#e7eaf0] bg-white shadow-xl z-50 overflow-hidden">
                  <div className="flex items-center justify-between border-b border-[#edf0f4] px-4 py-3">
                    <div>
                      <p className="text-[13px] font-bold text-[#172033]">Thông báo hệ thống</p>
                      <p className="text-[10px] text-[#98a2b3]">{unreadCount} chưa đọc</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleTriggerAlerts}
                        className="text-[10px] font-semibold text-[#667085] hover:text-[#1e4f86]"
                        title="Quét cảnh báo tồn thấp, quá hạn mượn & lịch bảo trì"
                      >
                        Quét cảnh báo
                      </button>
                      <button
                        type="button"
                        onClick={handleMarkAllRead}
                        className="flex items-center gap-1 text-[11px] font-semibold text-[#1e5a99] hover:underline"
                      >
                        <CheckCheck className="size-3.5" /> Đọc tất cả
                      </button>
                    </div>
                  </div>
                  <div className="max-h-[340px] overflow-y-auto divide-y divide-[#f1f3f6]">
                    {notifications.length === 0 ? (
                      <p className="p-6 text-center text-[12px] text-[#98a2b3]">
                        Không có thông báo nào
                      </p>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          onClick={() => !n.is_read && handleMarkNotificationRead(n.id)}
                          className={`p-3.5 cursor-pointer hover:bg-[#f8fafc] transition ${
                            !n.is_read ? 'bg-[#edf4fb]/40' : ''
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-[12px] font-semibold text-[#172033]">{n.title}</p>
                            {!n.is_read && (
                              <span className="size-2 shrink-0 rounded-full bg-[#1e5a99] mt-1" />
                            )}
                          </div>
                          <p className="mt-1 text-[11px] text-[#667085] line-clamp-2">
                            {n.message}
                          </p>
                          <p className="mt-1 text-[10px] text-[#98a2b3]">
                            {formatDateTime(n.created_at)}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                className="flex items-center gap-2 rounded-lg border border-[#e7eaf0] px-2.5 py-1.5 hover:bg-[#f8fafc]"
              >
                <div className="flex size-7 items-center justify-center rounded-full bg-[#d9e9f8] text-[11px] font-bold text-[#1e5a99]">
                  {initials}
                </div>
                <div className="hidden text-left sm:block">
                  <p className="text-[11px] font-bold leading-none text-[#172033]">
                    {user.full_name}
                  </p>
                  <p className="mt-0.5 text-[10px] text-[#667085]">
                    {user.role?.name || user.role?.code}
                  </p>
                </div>
                <ChevronDown className="size-3.5 text-[#98a2b3]" />
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 mt-2 w-64 rounded-xl border border-[#e7eaf0] bg-white p-2 shadow-xl z-50">
                  <div className="border-b border-[#edf0f4] px-3 py-2.5 mb-1">
                    <p className="text-[12px] font-bold text-[#172033]">{user.full_name}</p>
                    <p className="text-[11px] text-[#667085]">{user.email}</p>
                    <p className="mt-1 text-[10px] font-semibold text-[#1e5a99]">
                      Mã NV: {user.employee_code} · {user.department?.name || 'Toàn trường'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false);
                      setProfileModalOpen(true);
                    }}
                    className="w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-[12px] font-medium text-[#344054] hover:bg-[#f3f5f8]"
                  >
                    <User className="size-4 text-[#667085]" /> Hồ sơ cá nhân & Đổi mật khẩu
                  </button>
                  <button
                    type="button"
                    onClick={logout}
                    className="w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-[12px] font-medium text-[#c04854] hover:bg-[#fdf0f1]"
                  >
                    <LogOut className="size-4" /> Đăng xuất
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <div className="mx-auto max-w-[1440px] px-5 py-5 sm:px-8 lg:px-10">
          {headerActions && (
            <div className="mb-4 flex flex-wrap items-center justify-end gap-2">
              {headerActions}
            </div>
          )}

          {children}

          <footer className="mt-10 flex flex-col justify-between gap-3 border-t border-[#e7eaf0] pt-5 text-[11px] text-[#667085] lg:flex-row lg:items-center">
            <span>
              <b className="text-[#344054]">EduAsset</b> ·{' '}
              {user.department?.name || 'Toàn trường'} ·{' '}
              {new Date().toLocaleDateString('vi-VN', {
                weekday: 'long',
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
              })}
            </span>
            <span className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
              <span className="text-[#98a2b3]">Cần xử lý:</span>
              <Link
                href="/muon-tra"
                className="font-medium hover:text-[#1e4f86]"
              >
                Mượn chờ duyệt:{' '}
                <b className={counters.pendingBorrows > 0 ? 'text-[#b96815]' : 'text-[#2b6e52]'}>
                  {counters.pendingBorrows}
                </b>
              </Link>
              <Link href="/sua-chua" className="font-medium hover:text-[#1e4f86]">
                Đang sửa chữa:{' '}
                <b className={counters.openRepairs > 0 ? 'text-[#b96815]' : 'text-[#2b6e52]'}>
                  {counters.openRepairs}
                </b>
              </Link>
              <Link href="/vat-tu" className="font-medium hover:text-[#1e4f86]">
                Vật tư sắp hết:{' '}
                <b className={counters.lowStockCount > 0 ? 'text-[#c04854]' : 'text-[#2b6e52]'}>
                  {counters.lowStockCount}
                </b>
              </Link>
            </span>
          </footer>
        </div>
      </main>

      {/* MODAL TRA CỨU NHANH QR / SERIAL (TB09, KK05) */}
      {qrLookupOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#edf0f4] pb-3">
              <h3 className="text-[16px] font-bold flex items-center gap-2">
                <QrCode className="size-5 text-[#1e5a99]" /> Tra cứu nhanh Thiết bị bằng Mã / QR / Serial
              </h3>
              <button onClick={() => setQrLookupOpen(false)} className="text-[#98a2b3] hover:text-[#172033]">
                <X className="size-5" />
              </button>
            </div>

            <form onSubmit={handleLookupQr} className="mt-4 flex gap-2">
              <input
                type="text"
                value={qrInput}
                onChange={(e) => setQrInput(e.target.value)}
                placeholder="Nhập Mã TB (VD: TB-CNTT-0001), QR (QR-TB-CNTT-0001) hoặc Serial..."
                className="flex-1 rounded-lg border border-[#d0d5dd] px-3 py-2 text-[13px]"
              />
              <button
                type="submit"
                className="rounded-lg bg-[#1e4f86] px-4 py-2 text-[12px] font-semibold text-white"
              >
                Tra cứu
              </button>
              <QrScannerButton
                onScan={(text) => {
                  setQrInput(text);
                  lookupByCode(text);
                }}
              />
            </form>

            {qrError && (
              <p className="mt-3 rounded-lg bg-[#fdf0f1] p-3 text-[12px] text-[#c04854]">{qrError}</p>
            )}

            {qrResult && (
              <div className="mt-4 rounded-xl border border-[#e7eaf0] bg-[#f8fafc] p-4 space-y-2 text-[12px]">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[14px] text-[#1e4f86]">{qrResult.name}</span>
                  <span
                    className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                      EQUIPMENT_STATUS_MAP[qrResult.status]?.badge || 'bg-gray-100'
                    }`}
                  >
                    {EQUIPMENT_STATUS_MAP[qrResult.status]?.label || qrResult.status}
                  </span>
                </div>
                <p>
                  <b>Mã thiết bị:</b> {qrResult.equipment_code} · <b>Mã QR:</b> {qrResult.qr_code}
                </p>
                <p>
                  <b>Số Serial:</b> {qrResult.serial_number || '—'} · <b>Danh mục:</b>{' '}
                  {qrResult.category?.name}
                </p>
                <p>
                  <b>Vị trí hiện tại:</b>{' '}
                  {qrResult.room?.name || qrResult.warehouse?.name || 'Chưa phân bổ'} ·{' '}
                  <b>Đơn vị:</b> {qrResult.department?.name || '—'}
                </p>
                <p>
                  <b>Nguyên giá:</b> {formatCurrency(qrResult.origin_price)} ·{' '}
                  <b>Giá trị còn lại:</b> {formatCurrency(qrResult.residual_value)}
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL HỒ SƠ CÁ NHÂN & ĐỔI MẬT KHẨU (TK04, TK08) */}
      {profileModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#edf0f4] pb-3">
              <h3 className="text-[16px] font-bold">Hồ sơ Cá nhân & Đổi mật khẩu</h3>
              <button
                onClick={() => {
                  setProfileModalOpen(false);
                  setProfileMsg('');
                }}
                className="text-[#98a2b3] hover:text-[#172033]"
              >
                <X className="size-5" />
              </button>
            </div>

            {profileMsg && (
              <div className="mt-3 rounded-lg bg-[#edf4fb] px-3.5 py-2.5 text-[12px] font-medium text-[#1e5a99]">
                {profileMsg}
              </div>
            )}

            <form onSubmit={handleUpdateProfile} className="mt-4 space-y-3">
              <h4 className="text-[13px] font-bold text-[#344054]">1. Cập nhật thông tin cá nhân</h4>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold mb-1">Họ và tên</label>
                  <input
                    type="text"
                    required
                    value={profileForm.full_name}
                    onChange={(e) => setProfileForm({ ...profileForm, full_name: e.target.value })}
                    className="w-full rounded-lg border border-[#d0d5dd] px-3 py-2 text-[12px]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold mb-1">Số điện thoại</label>
                  <input
                    type="text"
                    value={profileForm.phone}
                    onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                    className="w-full rounded-lg border border-[#d0d5dd] px-3 py-2 text-[12px]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-semibold mb-1">Email</label>
                <input
                  type="email"
                  required
                  value={profileForm.email}
                  onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                  className="w-full rounded-lg border border-[#d0d5dd] px-3 py-2 text-[12px]"
                />
              </div>
              <button
                type="submit"
                className="rounded-lg bg-[#1e4f86] px-4 py-2 text-[12px] font-semibold text-white"
              >
                Lưu thông tin cá nhân
              </button>
            </form>

            <form onSubmit={handleChangePassword} className="mt-6 pt-5 border-t border-[#edf0f4] space-y-3">
              <h4 className="text-[13px] font-bold text-[#344054] flex items-center gap-1.5">
                <KeyRound className="size-4 text-[#1e5a99]" /> 2. Đổi mật khẩu bảo mật
              </h4>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold mb-1">Mật khẩu hiện tại</label>
                  <input
                    type="password"
                    required
                    value={passwordForm.currentPassword}
                    onChange={(e) =>
                      setPasswordForm({ ...passwordForm, currentPassword: e.target.value })
                    }
                    className="w-full rounded-lg border border-[#d0d5dd] px-3 py-2 text-[12px]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold mb-1">Mật khẩu mới</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={passwordForm.newPassword}
                    onChange={(e) =>
                      setPasswordForm({ ...passwordForm, newPassword: e.target.value })
                    }
                    className="w-full rounded-lg border border-[#d0d5dd] px-3 py-2 text-[12px]"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="rounded-lg bg-[#344054] px-4 py-2 text-[12px] font-semibold text-white"
              >
                Đổi mật khẩu
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

