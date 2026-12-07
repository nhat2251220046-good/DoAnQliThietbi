'use client';

import React from 'react';
import Link from 'next/link';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { AppShell } from '@/components/app-shell';
import { EquipmentModule } from '@/components/modules/equipment-module';
import { SupplyModule } from '@/components/modules/supply-module';
import { CategoryModule } from '@/components/modules/category-module';
import { ImportExportModule } from '@/components/modules/import-export-module';
import { OperationsModule } from '@/components/modules/operations-module';
import { AdminReportsModule } from '@/components/modules/admin-reports-module';
import { LandingPage } from '@/components/landing-page';

const MODULE_TITLES: Record<string, { title: string; subtitle: string }> = {
  'thiet-bi': {
    title: 'Quản lý Hồ sơ Thiết bị & Tài sản Cố định',
    subtitle: 'Theo dõi định danh từng chiếc, mã QR, khấu hao lũy kế và lịch sử vòng đời',
  },
  'vat-tu': {
    title: 'Quản lý Vật tư Tiêu hao & Tồn kho',
    subtitle: 'Theo dõi tồn kho theo kho, lô hạn dùng, cảnh báo dưới định mức',
  },
  'danh-muc': {
    title: 'Quản lý Danh mục Hệ thống',
    subtitle: 'Danh mục Loại thiết bị, Vật tư, Đơn vị tính, Nhà cung cấp, Phòng ban, Phòng học, Kho',
  },
  'nhap-xuat': {
    title: 'Quản lý Nhập kho & Xuất Cấp phát',
    subtitle: 'Quy trình phê duyệt phiếu nhập, ghi tăng tồn kho và bàn giao cấp phát',
  },
  'muon-tra': {
    title: 'Quản lý Mượn – Trả Thiết bị',
    subtitle: 'Kiểm tra trùng lịch tự động, duyệt mượn, bàn giao, hoàn trả và gia hạn',
  },
  'dieu-chuyen': {
    title: 'Quản lý Điều chuyển Thiết bị',
    subtitle: 'Điều chuyển giữa các kho, phòng bộ môn và cập nhật người phụ trách',
  },
  'sua-chua': {
    title: 'Quản lý Báo hỏng, Sửa chữa & Bảo trì',
    subtitle: 'Tiếp nhận sự cố, hạch toán chi phí linh kiện và nghiệm thu sau sửa chữa',
  },
  'kiem-ke': {
    title: 'Quản lý Kiểm kê Tài sản & Vật tư',
    subtitle: 'Đối chiếu sổ sách – thực tế, quét mã QR hiện trường và đồng bộ sau kiểm kê',
  },
  'thanh-ly': {
    title: 'Quản lý Thanh lý Tài sản',
    subtitle: 'Đề xuất thanh lý, hội đồng phê duyệt và ghi nhận giá trị thu hồi',
  },
  'bao-cao': {
    title: 'Báo cáo & Thống kê Tài sản',
    subtitle: 'Báo cáo tổng hợp thiết bị, khấu hao, nhập xuất tồn và xuất dữ liệu',
  },
  'phan-quyen': {
    title: 'Quản trị Tài khoản & Phân quyền',
    subtitle: 'Quản lý nhân sự, vai trò và ma trận phân quyền chức năng',
  },
  settings: {
    title: 'Cấu hình Hệ thống & Phân quyền',
    subtitle: 'Thiết lập tài khoản, vai trò và quyền hạn truy cập hệ thống',
  },
  'nhat-ky': {
    title: 'Nhật ký Hoạt động Hệ thống',
    subtitle: 'Truy vết toàn bộ lịch sử thao tác người dùng theo thời gian thực',
  },
};

export function ModulePage({ slug }: { slug: string }) {
  const { user, hasPermission } = useAuth();
  const normalizedSlug = slug.replace(/^\/+|\/+$/g, '');

  if (normalizedSlug === 'landing') {
    return <LandingPage />;
  }

  const roleCode = user?.role?.code || 'TEACHER';
  const isAdmin = roleCode === 'ADMIN';
  const isPrincipal = roleCode === 'PRINCIPAL';
  const isWarehouse = roleCode === 'WAREHOUSE_STAFF';
  const isAccountant = roleCode === 'ACCOUNTANT';
  const isDeptHead = roleCode === 'DEPARTMENT_HEAD';

  // Kiểm tra quyền truy cập module theo ma trận phân quyền động từ DB
  const isAllowed = (() => {
    if (isAdmin) return true;
    switch (normalizedSlug) {
      case 'thiet-bi':
        return hasPermission('EQUIPMENT_VIEW', 'EQUIPMENT_MANAGE');
      case 'vat-tu':
        return hasPermission('SUPPLY_VIEW', 'SUPPLY_MANAGE');
      case 'danh-muc':
        return hasPermission('CATEGORY_VIEW', 'CATEGORY_MANAGE');
      case 'nhap-xuat':
        return (
          isAccountant ||
          hasPermission(
            'IMPORT_CREATE',
            'IMPORT_APPROVE',
            'ALLOCATION_CREATE',
            'ALLOCATION_APPROVE',
            'ALLOCATION_HANDOVER'
          )
        );
      case 'muon-tra':
        return isPrincipal || isAccountant || hasPermission('BORROW_REQUEST', 'BORROW_MANAGE');
      case 'dieu-chuyen':
        return isAccountant || hasPermission('TRANSFER_MANAGE', 'TRANSFER_APPROVE');
      case 'sua-chua':
        return isAccountant || hasPermission('REPAIR_REPORT', 'REPAIR_MANAGE');
      case 'kiem-ke':
        return (
          isAccountant ||
          hasPermission('INVENTORY_CHECK_MANAGE', 'INVENTORY_CHECK_APPROVE')
        );
      case 'thanh-ly':
        return isAccountant || hasPermission('DISPOSAL_MANAGE', 'DISPOSAL_APPROVE');
      case 'bao-cao':
        return hasPermission('REPORT_VIEW');
      case 'phan-quyen':
      case 'settings':
      case 'nhat-ky':
        return hasPermission('USER_VIEW', 'USER_MANAGE');
      default:
        return true;
    }
  })();

  const meta = MODULE_TITLES[normalizedSlug] || MODULE_TITLES['thiet-bi'];

  const renderModuleContent = () => {
    if (!isAllowed) {
      return (
        <div className="flex flex-col items-center justify-center p-12 text-center bg-white rounded-2xl border border-slate-200 shadow-xs my-6">
          <div className="size-16 rounded-full bg-rose-50 flex items-center justify-center mb-4">
            <ShieldAlert className="size-8 text-rose-500" />
          </div>
          <h3 className="text-base font-bold text-slate-800">Không có quyền truy cập chức năng này</h3>
          <p className="mt-1 text-xs text-slate-500 max-w-md leading-relaxed">
            Theo ma trận phân quyền hệ thống trường học, vai trò <b>{user?.role?.name || roleCode}</b> không có quyền truy cập phân hệ này.
          </p>
          <Link
            href="/"
            className="mt-5 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1e4f86] text-white text-xs font-semibold hover:bg-[#163d69] transition"
          >
            Quay lại Bàn làm việc
          </Link>
        </div>
      );
    }

    switch (normalizedSlug) {
      case 'thiet-bi':
        return <EquipmentModule />;
      case 'vat-tu':
        return <SupplyModule />;
      case 'danh-muc':
        return <CategoryModule />;
      case 'nhap-xuat':
        return <ImportExportModule />;
      case 'muon-tra':
        return <OperationsModule mode="muon-tra" />;
      case 'dieu-chuyen':
        return <OperationsModule mode="dieu-chuyen" />;
      case 'sua-chua':
        return <OperationsModule mode="sua-chua" />;
      case 'kiem-ke':
        return <OperationsModule mode="kiem-ke" />;
      case 'thanh-ly':
        return <OperationsModule mode="thanh-ly" />;
      case 'bao-cao':
        return <AdminReportsModule mode="bao-cao" />;
      case 'phan-quyen':
        return <AdminReportsModule mode="phan-quyen" />;
      case 'settings':
        return <AdminReportsModule mode="settings" />;
      case 'nhat-ky':
        return <AdminReportsModule mode="nhat-ky" />;
      default:
        return <EquipmentModule />;
    }
  };

  return (
    <AppShell activeSlug={normalizedSlug} title={meta.title} description={meta.subtitle}>
      {renderModuleContent()}
    </AppShell>
  );
}
