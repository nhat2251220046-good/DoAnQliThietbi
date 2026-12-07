'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpRight,
  Box,
  CalendarDays,
  Check,
  Clock3,
  Plus,
  RefreshCw,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import { AppShell } from './app-shell';
import { useAuth } from '@/lib/auth-context';
import {
  apiRequest,
  formatCurrency,
  formatDateTime,
  WORKFLOW_STATUS_MAP,
} from '@/lib/api';

export function Dashboard() {
  const { user, hasRole } = useAuth();
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState<any | null>(null);
  const [recentLogs, setRecentLogs] = useState<any[]>([]);
  const [pendingItems, setPendingItems] = useState<any[]>([]);
  const [actionMsg, setActionMsg] = useState('');

  const isScopedUser = user && ['TEACHER', 'DEPARTMENT_HEAD'].includes(user.role?.code || '');

  const loadDashboardData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [dashRes, logsRes, importsRes, allocRes, borrowRes, repairRes] =
        await Promise.all([
          apiRequest('/reports/dashboard'),
          apiRequest('/users/audit-logs/all', { params: { limit: 6 } }).catch(() => ({ data: [] })),
          isScopedUser
            ? Promise.resolve({ data: [] })
            : apiRequest('/import-receipts', { params: { limit: 5 } }).catch(() => ({ data: [] })),
          apiRequest('/allocations', { params: { limit: 5 } }).catch(() => ({ data: [] })),
          apiRequest('/borrows', { params: { limit: 5 } }).catch(() => ({ data: [] })),
          apiRequest('/repairs', { params: { limit: 5 } }).catch(() => ({ data: [] })),
        ]);

      setOverview(dashRes.data);
      setRecentLogs(Array.isArray(logsRes.data) ? logsRes.data : []);

      // Gom tất cả phiếu yêu cầu mới nhất từ CSDL
      const combined: any[] = [];
      (importsRes.data || []).forEach((item: any) =>
        combined.push({
          id: item.id,
          code: item.receipt_code,
          typeLabel: 'Phiếu nhập kho',
          typeKey: 'IMPORT',
          href: '/nhap-xuat',
          sender: item.creator?.full_name || 'Thủ kho',
          status: item.status,
          createdAt: item.created_at,
        })
      );
      (allocRes.data || []).forEach((item: any) =>
        combined.push({
          id: item.id,
          code: item.request_code,
          typeLabel: 'Đề nghị cấp phát',
          typeKey: 'ALLOCATION',
          href: '/nhap-xuat',
          sender: item.requester?.full_name || 'Giáo viên',
          status: item.status,
          createdAt: item.created_at,
        })
      );
      (borrowRes.data || []).forEach((item: any) =>
        combined.push({
          id: item.id,
          code: item.borrow_code,
          typeLabel: 'Mượn thiết bị',
          typeKey: 'BORROW',
          href: '/muon-tra',
          sender: item.borrower?.full_name || 'Giáo viên',
          status: item.status,
          createdAt: item.created_at,
        })
      );
      (repairRes.data || []).forEach((item: any) =>
        combined.push({
          id: item.id,
          code: item.repair_code,
          typeLabel: item.request_type === 'MAINTENANCE' ? 'Bảo trì định kỳ' : 'Báo hỏng thiết bị',
          typeKey: 'REPAIR',
          href: '/sua-chua',
          sender: item.reporter?.full_name || 'Nhân sự',
          status: item.status,
          createdAt: item.created_at,
        })
      );

      combined.sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      setPendingItems(combined.slice(0, 8));
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const handleQuickApprove = async (item: any) => {
    setActionMsg('');
    try {
      if (item.typeKey === 'IMPORT') {
        await apiRequest(`/import-receipts/${item.id}/approve`, {
          method: 'PATCH',
          body: { action: 'APPROVE' },
        });
      } else if (item.typeKey === 'ALLOCATION') {
        await apiRequest(`/allocations/${item.id}/approve`, {
          method: 'PATCH',
          body: { action: 'APPROVE' },
        });
      } else if (item.typeKey === 'BORROW') {
        await apiRequest(`/borrows/${item.id}/approve`, {
          method: 'PATCH',
          body: { action: 'APPROVE' },
        });
      }
      setActionMsg(`Đã phê duyệt phiếu ${item.code} thành công!`);
      loadDashboardData();
    } catch (err: any) {
      setActionMsg(err.message || 'Không thể phê duyệt');
    }
  };

  const byStatus: any[] = overview?.equipmentsByStatus || [];
  const totalEquipments = byStatus.reduce((s, r) => s + Number(r.count || 0), 0);

  const getStatusCount = (...statuses: string[]) =>
    byStatus
      .filter((r) => statuses.includes(r.status))
      .reduce((s, r) => s + Number(r.count || 0), 0);

  const inUseCount = getStatusCount('IN_USE');
  const availableCount = getStatusCount('AVAILABLE', 'NEW');
  const borrowedCount = getStatusCount('BORROWED');
  const damagedOrRepairCount = getStatusCount('DAMAGED', 'REPAIRING');
  const liquidatedCount = getStatusCount('LIQUIDATED', 'INACTIVE');

  const pct = (val: number) =>
    totalEquipments > 0 ? `${Math.round((val / totalEquipments) * 100)}%` : '0%';

  const pendingCounters = overview?.pendingCounters || {};
  const totalPendingRequests =
    Number(pendingCounters.pendingImports || 0) +
    Number(pendingCounters.pendingAllocations || 0) +
    Number(pendingCounters.pendingBorrows || 0) +
    Number(pendingCounters.openRepairs || 0);

  const stats = isScopedUser
    ? [
        {
          label: 'Thiết bị thuộc bộ môn / phụ trách',
          value: String(totalEquipments),
          change: `${availableCount} sẵn sàng`,
          note: `${inUseCount} đang sử dụng tại các phòng`,
          icon: Box,
          tone: 'blue',
        },
        {
          label: 'Lượt mượn thiết bị giảng dạy',
          value: String(pendingItems.filter((x) => x.typeKey === 'BORROW').length),
          change: `${pendingCounters.pendingBorrows || 0} phiếu chờ duyệt`,
          note: `${pendingCounters.overdueBorrows || 0} phiếu quá hạn trả`,
          icon: CalendarDays,
          tone: 'violet',
        },
        {
          label: 'Đề nghị cấp phát của bộ môn',
          value: String(pendingItems.filter((x) => x.typeKey === 'ALLOCATION').length),
          change: `${pendingCounters.pendingAllocations || 0} đề nghị chờ duyệt`,
          note: `Đơn vị: ${user?.department?.name || 'Bộ môn'}`,
          icon: ArrowDownToLine,
          tone: 'amber',
        },
        {
          label: 'Thiết bị báo hỏng / bảo trì',
          value: String(pendingCounters.openRepairs || 0),
          change: `${damagedOrRepairCount} thiết bị đang hỏng/sửa`,
          note: 'Theo dõi tiến độ khắc phục sự cố',
          icon: Wrench,
          tone: 'rose',
        },
      ]
    : [
        {
          label: 'Tổng thiết bị toàn trường',
          value: String(totalEquipments),
          change: `${availableCount} sẵn sàng`,
          note: `${inUseCount} đang sử dụng tại các phòng`,
          icon: Box,
          tone: 'blue',
        },
        {
          label: 'Giá trị tài sản còn lại',
          value: formatCurrency(overview?.assetValuation?.total_residual_value || 0),
          change: `Nguyên giá: ${formatCurrency(overview?.assetValuation?.total_origin_price || 0)}`,
          note: `Khấu hao lũy kế: ${formatCurrency(
            overview?.assetValuation?.total_accumulated_depreciation || 0
          )}`,
          icon: ShieldCheck,
          tone: 'violet',
        },
        {
          label: 'Vật tư chạm ngưỡng sắp hết',
          value: String(pendingCounters.lowStockCount || 0),
          change:
            Number(pendingCounters.lowStockCount || 0) > 0 ? 'Cần nhập bổ sung' : 'Đủ định mức',
          note: 'Theo dõi tồn tối thiểu từng kho',
          icon: AlertTriangle,
          tone: 'amber',
        },
        {
          label: 'Phiếu nghiệp vụ chờ xử lý',
          value: String(totalPendingRequests),
          change: `${pendingCounters.overdueBorrows || 0} phiếu mượn quá hạn`,
          note: `${pendingCounters.openRepairs || 0} thiết bị đang bảo trì/sửa chữa`,
          icon: Clock3,
          tone: 'rose',
        },
      ];

  const lowStockPreview: any[] = overview?.lowStockPreview || [];

  return (
    <AppShell activeSlug="" title="Tổng quan Dashboard">
      {/* Header chào mừng */}
      <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="mb-1.5 text-[12px] font-medium text-[#98a2b3]">
            Hệ thống Quản lý Thiết bị, Vật tư Trường học · Dữ liệu thời gian thực từ MySQL
          </p>
          <h1 className="text-[26px] font-bold tracking-[-.035em] text-[#172033] sm:text-[30px]">
            Xin chào, {user?.full_name} <span className="text-[#d99643]">✦</span>
          </h1>
          <p className="mt-1.5 text-[13px] text-[#667085]">
            Vai trò hiện tại:{' '}
            <b className="text-[#1e5a99]">{user?.role?.name || user?.role?.code}</b> · Đơn vị:{' '}
            <b>{user?.department?.name || 'Toàn trường'}</b>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={loadDashboardData}
            className="flex items-center gap-1.5 rounded-lg border border-[#e7eaf0] bg-white px-3.5 py-2.5 text-[12px] font-semibold text-[#475467] hover:bg-[#f8fafc]"
          >
            <RefreshCw className={`size-3.5 ${loading ? 'animate-spin' : ''}`} />
            Làm mới số liệu
          </button>
          <Link
            href="/muon-tra"
            className="flex items-center gap-1.5 rounded-lg bg-[#1e4f86] px-4 py-2.5 text-[12px] font-semibold text-white shadow-[0_4px_10px_rgba(30,79,134,.18)] hover:bg-[#163d69]"
          >
            <Plus className="size-4" /> Đăng ký mượn / Cấp phát
          </Link>
        </div>
      </div>

      {actionMsg && (
        <div className="mb-5 rounded-xl bg-[#eef8f3] border border-[#b7e4ce] px-4 py-3 text-[12px] font-semibold text-[#2b6e52]">
          {actionMsg}
        </div>
      )}

      {/* 4 Thẻ thống kê KPI */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="rounded-xl border border-[#e7eaf0] bg-white p-5 shadow-[0_2px_8px_rgba(20,35,55,.025)]"
            >
              <div className="mb-4 flex items-start justify-between gap-2">
                <span
                  className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${
                    stat.tone === 'blue'
                      ? 'bg-[#edf4fb] text-[#3c76ab]'
                      : stat.tone === 'violet'
                      ? 'bg-[#f1effb] text-[#7568b7]'
                      : stat.tone === 'amber'
                      ? 'bg-[#fff6e7] text-[#c88b32]'
                      : 'bg-[#fdf0f1] text-[#c65d69]'
                  }`}
                >
                  <Icon className="size-[18px]" />
                </span>
                <span
                  className={`text-[10px] font-semibold text-right ${
                    stat.tone === 'amber' || stat.tone === 'rose'
                      ? 'text-[#c88b32]'
                      : 'text-[#4e9b7a]'
                  }`}
                >
                  {stat.change}
                </span>
              </div>
              <p className="text-[12px] font-medium text-[#7b8798]">{stat.label}</p>
              <p className="mt-1 text-[22px] font-bold tracking-[-.03em] text-[#172033]">
                {stat.value}
              </p>
              <p className="mt-1 text-[11px] text-[#98a2b3]">{stat.note}</p>
            </div>
          );
        })}
      </section>

      {/* Hàng 2: Phân bổ trạng thái thiết bị + Nhật ký hoạt động mới nhất */}
      <section className="mt-5 grid gap-5 xl:grid-cols-[1.35fr_1fr]">
        <div className="rounded-xl border border-[#e7eaf0] bg-white p-5 sm:p-6">
          <div className="mb-6 flex items-start justify-between">
            <div>
              <h2 className="text-[15px] font-bold">Tổng quan thiết bị theo trạng thái</h2>
              <p className="mt-1 text-[11px] text-[#98a2b3]">
                Số liệu tổng hợp trực tiếp từ cơ sở dữ liệu
              </p>
            </div>
            <Link
              href="/thiet-bi"
              className="text-[11px] font-semibold text-[#1e5a99] hover:underline flex items-center gap-1"
            >
              Xem toàn bộ thiết bị <ArrowUpRight className="size-3.5" />
            </Link>
          </div>

          <div className="flex flex-col gap-7 sm:flex-row sm:items-center">
            <div className="relative mx-auto size-[165px] shrink-0 sm:mx-0">
              <div
                className="size-full rounded-full"
                style={{
                  background:
                    'conic-gradient(#4d9b7c 0deg 150deg, #709bc1 150deg 250deg, #e1a350 250deg 300deg, #d3787d 300deg 335deg, #dce2e9 335deg 360deg)',
                }}
              />
              <div className="absolute inset-[18px] flex flex-col items-center justify-center rounded-full bg-white">
                <span className="text-[26px] font-bold tracking-[-.04em]">
                  {totalEquipments}
                </span>
                <span className="text-[10px] text-[#98a2b3]">tổng thiết bị</span>
              </div>
            </div>

            <div className="grid flex-1 grid-cols-2 gap-x-6 gap-y-4">
              {[
                ['Đang sử dụng', inUseCount, pct(inUseCount), 'bg-[#4d9b7c]'],
                ['Sẵn sàng tại kho', availableCount, pct(availableCount), 'bg-[#709bc1]'],
                ['Đang cho mượn', borrowedCount, pct(borrowedCount), 'bg-[#e1a350]'],
                [
                  'Hỏng / Đang sửa chữa',
                  damagedOrRepairCount,
                  pct(damagedOrRepairCount),
                  'bg-[#d3787d]',
                ],
                ['Đã thanh lý / Ngừng sử dụng', liquidatedCount, pct(liquidatedCount), 'bg-[#dce2e9]'],
              ].map(([label, value, percent, color]) => (
                <div key={String(label)}>
                  <div className="flex items-center gap-2">
                    <span className={`size-2.5 rounded-full ${color}`} />
                    <span className="text-[11px] text-[#667085]">{label}</span>
                  </div>
                  <p className="mt-1 pl-4 text-[15px] font-bold">
                    {value}{' '}
                    <span className="text-[11px] font-medium text-[#98a2b3]">({percent})</span>
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Thống kê theo nhóm thiết bị */}
          <div className="mt-6 pt-5 border-t border-[#edf0f4]">
            <p className="text-[12px] font-bold text-[#344054] mb-3">
              Thống kê theo Nhóm / Loại thiết bị:
            </p>
            <div className="grid sm:grid-cols-3 gap-2.5">
              {(overview?.equipmentsByCategory || []).map((cat: any) => (
                <div
                  key={cat.category_id}
                  className="rounded-lg border border-[#edf0f4] bg-[#f8fafc] px-3 py-2 text-[11px]"
                >
                  <p className="font-semibold text-[#172033] truncate">
                    {cat.category?.name || `Nhóm #${cat.category_id}`}
                  </p>
                  <p className="text-[#667085] mt-0.5">
                    Số lượng: <b className="text-[#1e5a99]">{cat.count}</b>
                    {!isScopedUser && ` · ${formatCurrency(cat.total_origin_price)}`}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Nhật ký hoạt động mới nhất */}
        <div className="rounded-xl border border-[#e7eaf0] bg-white p-5 sm:p-6">
          <div className="mb-5 flex items-start justify-between">
            <div>
              <h2 className="text-[15px] font-bold">
                {isScopedUser ? 'Hoạt động gần đây của tôi' : 'Hoạt động gần đây'}
              </h2>
              <p className="mt-1 text-[11px] text-[#98a2b3]">
                {isScopedUser
                  ? 'Lịch sử thao tác của cá nhân bạn trên hệ thống'
                  : 'Nhật ký thao tác thực tế từ hệ thống'}
              </p>
            </div>
            {!isScopedUser && (
              <Link href="/nhat-ky" className="text-[11px] font-semibold text-[#2d6a9f] hover:underline">
                Xem tất cả
              </Link>
            )}
          </div>

          <div className="flex flex-col gap-3.5">
            {recentLogs.length === 0 ? (
              <p className="text-[12px] text-[#98a2b3] py-6 text-center">
                Chưa có nhật ký hoạt động
              </p>
            ) : (
              recentLogs.map((log: any) => (
                <div className="flex gap-3 items-start" key={log.id}>
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#edf4fb] text-[#1e5a99]">
                    {log.module === 'IMPORT' ? (
                      <ArrowDownToLine className="size-3.5" />
                    ) : log.module === 'REPAIR' ? (
                      <Wrench className="size-3.5" />
                    ) : (
                      <CalendarDays className="size-3.5" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[12px] font-semibold text-[#344054] line-clamp-2">
                      {log.description || `${log.action} (${log.module})`}
                    </p>
                    <p className="mt-0.5 text-[10px] text-[#98a2b3]">
                      Người thực hiện: <b>{log.user?.full_name || 'Hệ thống'}</b> ·{' '}
                      {formatDateTime(log.created_at)}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Hàng 3: Cảnh báo vật tư sắp hết (chỉ hiện cho cấp quản lý/kho/kế toán) + Bảng Yêu cầu nghiệp vụ */}
      <section
        className={`mt-5 grid gap-5 ${
          isScopedUser ? 'grid-cols-1' : 'xl:grid-cols-[1fr_1.45fr]'
        }`}
      >
        {!isScopedUser && (
          <div className="rounded-xl border border-[#e7eaf0] bg-white p-5 sm:p-6">
            <div className="mb-5 flex items-start justify-between">
              <div>
                <h2 className="text-[15px] font-bold">Cảnh báo Vật tư sắp hết</h2>
                <p className="mt-1 text-[11px] text-[#98a2b3]">
                  Các vật tư có số lượng khả dụng chạm hoặc dưới ngưỡng tồn tối thiểu
                </p>
              </div>
              <AlertTriangle className="size-4 text-[#d99a42]" />
            </div>

            <div className="flex flex-col gap-4">
              {lowStockPreview.length === 0 ? (
                <p className="text-[12px] text-[#4d9b7c] py-6 text-center font-medium">
                  Tất cả vật tư đều đang trên định mức tồn tối thiểu.
                </p>
              ) : (
                lowStockPreview.map((item: any) => {
                  const current = Number(item.current_available || 0);
                  const minLevel = Number(item.min_stock_level || 1);
                  const ratio = Math.min(100, Math.round((current / minLevel) * 100));
                  return (
                    <div key={item.supply_id}>
                      <div className="mb-1.5 flex items-end justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[12px] font-semibold truncate">{item.name}</p>
                          <p className="mt-0.5 text-[10px] text-[#98a2b3]">
                            {item.supply_code} · {item.category}
                          </p>
                        </div>
                        <p className="text-[12px] font-bold text-[#c04854] shrink-0">
                          Còn {current}{' '}
                          <span className="font-normal text-[#98a2b3]">
                            / Tối thiểu {minLevel} {item.unit}
                          </span>
                        </p>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-[#edf0f4]">
                        <div
                          className="h-full rounded-full bg-[#d3787d]"
                          style={{ width: `${ratio}%` }}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <Link
              href="/vat-tu"
              className="mt-6 inline-flex items-center gap-1 text-[11px] font-semibold text-[#2d6a9f] hover:underline"
            >
              Quản lý tồn kho & Lập phiếu nhập bổ sung <ArrowUpRight className="size-3" />
            </Link>
          </div>
        )}

        {/* Yêu cầu cần xử lý */}
        <div className="rounded-xl border border-[#e7eaf0] bg-white p-5 sm:p-6">
          <div className="mb-5 flex items-start justify-between">
            <div>
              <h2 className="text-[15px] font-bold">
                {isScopedUser
                  ? 'Các Phiếu Đề nghị, Mượn trả & Báo hỏng của Bộ môn'
                  : 'Các Phiếu Nghiệp vụ Gần đây & Chờ duyệt'}
              </h2>
              <p className="mt-1 text-[11px] text-[#98a2b3]">
                {isScopedUser
                  ? 'Danh sách các phiếu do bạn gửi hoặc thuộc Tổ bộ môn của bạn'
                  : 'Tổng hợp từ Nhập kho, Cấp phát, Mượn trả và Sửa chữa thiết bị'}
              </p>
            </div>
            <Link
              href={isScopedUser ? '/muon-tra' : '/nhap-xuat'}
              className="text-[11px] font-semibold text-[#1e5a99] hover:underline"
            >
              {isScopedUser ? 'Quản lý mượn trả' : 'Xem nghiệp vụ kho'}
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left">
              <thead>
                <tr className="border-b border-[#edf0f4] text-[10px] uppercase tracking-wider text-[#a2acbc]">
                  <th className="pb-3 font-semibold">Mã chứng từ</th>
                  <th className="pb-3 font-semibold">Phân hệ</th>
                  <th className="pb-3 font-semibold">Người lập / Gửi</th>
                  <th className="pb-3 font-semibold">Trạng thái</th>
                  <th className="pb-3 text-right font-semibold">Thao tác</th>
                </tr>
              </thead>
              <tbody className="text-[12px]">
                {pendingItems.map((item) => {
                  const statusObj = WORKFLOW_STATUS_MAP[item.status] || {
                    label: item.status,
                    badge: 'bg-gray-100 text-gray-700',
                  };
                  const canApprove =
                    item.status === 'PENDING' &&
                    hasRole('ADMIN', 'PRINCIPAL', 'WAREHOUSE_STAFF', 'DEPARTMENT_HEAD');

                  return (
                    <tr
                      key={`${item.typeKey}-${item.id}`}
                      className="border-b border-[#f1f3f6] last:border-0 hover:bg-[#fbfcfd]"
                    >
                      <td className="py-3 font-semibold text-[#1e4f86]">
                        <Link href={item.href} className="hover:underline">
                          {item.code}
                        </Link>
                      </td>
                      <td className="py-3 text-[#475467]">{item.typeLabel}</td>
                      <td className="py-3 text-[#667085]">{item.sender}</td>
                      <td className="py-3">
                        <span
                          className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ${statusObj.badge}`}
                        >
                          {statusObj.label}
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {canApprove && (
                            <button
                              type="button"
                              onClick={() => handleQuickApprove(item)}
                              className="inline-flex items-center gap-1 rounded-md bg-[#eef8f3] px-2.5 py-1 text-[11px] font-semibold text-[#2b6e52] hover:bg-[#d8f1e4]"
                            >
                              <Check className="size-3" /> Duyệt nhanh
                            </button>
                          )}
                          <Link
                            href={item.href}
                            className="rounded-md border border-[#e7eaf0] px-2.5 py-1 text-[11px] font-medium text-[#475467] hover:bg-[#f3f5f8]"
                          >
                            Chi tiết
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </AppShell>
  );
}
