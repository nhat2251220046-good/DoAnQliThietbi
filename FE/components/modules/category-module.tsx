'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Layers,
  Plus,
  Search,
  Edit,
  Trash2,
  Power,
  RefreshCw,
  Building2,
  Warehouse as WarehouseIcon,
  Calendar,
  Truck,
  Scale,
  DoorOpen,
  Archive,
  Monitor,
  Package,
  X,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { apiRequest, formatDate } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';

type CategoryKey =
  | 'equipment-categories'
  | 'supply-categories'
  | 'units'
  | 'suppliers'
  | 'departments'
  | 'rooms'
  | 'school-years'
  | 'warehouses'
  | 'storage-locations';

interface CategoryTabConfig {
  key: CategoryKey;
  codeLabel: string;
  label: string;
  dmCode: string;
  icon: React.ElementType;
  description: string;
}

const CATEGORY_TABS: CategoryTabConfig[] = [
  {
    key: 'equipment-categories',
    codeLabel: 'Mã loại TB',
    label: 'Loại thiết bị',
    dmCode: 'DM01',
    icon: Monitor,
    description: 'Phân loại máy tính, máy chiếu, bàn ghế, thiết bị thí nghiệm và thời gian khấu hao mặc định',
  },
  {
    key: 'supply-categories',
    codeLabel: 'Mã loại VT',
    label: 'Loại vật tư',
    dmCode: 'DM02',
    icon: Package,
    description: 'Phân nhóm văn phòng phẩm, hóa chất thí nghiệm, vật tư vệ sinh, linh kiện thay thế',
  },
  {
    key: 'units',
    codeLabel: 'Mã ĐVT',
    label: 'Đơn vị tính',
    dmCode: 'DM03',
    icon: Scale,
    description: 'Đơn vị đo lường chuẩn: Cái, Bộ, Chiếc, Hộp, Ram, Chai, Lít, Kg...',
  },
  {
    key: 'suppliers',
    codeLabel: 'Mã NCC',
    label: 'Nhà cung cấp',
    dmCode: 'DM04',
    icon: Truck,
    description: 'Hồ sơ nhà cung cấp, đơn vị bảo hành, mã số thuế và thông tin liên hệ',
  },
  {
    key: 'departments',
    codeLabel: 'Mã phòng/tổ',
    label: 'Phòng ban / Bộ môn',
    dmCode: 'DM05',
    icon: Building2,
    description: 'Các tổ chuyên môn, phòng chức năng và bộ phận quản lý trong trường',
  },
  {
    key: 'rooms',
    codeLabel: 'Mã phòng',
    label: 'Phòng học / Thực hành',
    dmCode: 'DM06',
    icon: DoorOpen,
    description: 'Phòng học, phòng thực hành, phòng bộ môn, văn phòng và người phụ trách',
  },
  {
    key: 'school-years',
    codeLabel: 'Mã năm học',
    label: 'Năm học',
    dmCode: 'DM07',
    icon: Calendar,
    description: 'Kỳ năm học phục vụ kế hoạch mua sắm, cấp phát, kiểm kê và báo cáo',
  },
  {
    key: 'warehouses',
    codeLabel: 'Mã kho',
    label: 'Kho lưu trữ',
    dmCode: 'DM08',
    icon: WarehouseIcon,
    description: 'Kho thiết bị trung tâm, kho vật tư tiêu hao, kho hóa chất và thủ kho quản lý',
  },
  {
    key: 'storage-locations',
    codeLabel: 'Mã vị trí',
    label: 'Kệ / Tủ lưu trữ',
    dmCode: 'DM09',
    icon: Archive,
    description: 'Chi tiết khu vực (Zone), dãy kệ (Shelf), ngăn/hộc (Bin) bên trong từng kho',
  },
];

export function CategoryModule() {
  const { hasPermission } = useAuth();
  const canManage = hasPermission('CATEGORY_MANAGE');

  const [activeTab, setActiveTab] = useState<CategoryKey>('equipment-categories');
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Reference lists for relational selects
  const [departments, setDepartments] = useState<any[]>([]);
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);

  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState<any | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState<Record<string, any>>({});

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  const loadReferenceData = useCallback(async () => {
    try {
      const [deptRes, whRes, userRes] = await Promise.all([
        apiRequest<any[]>('/categories/departments?limit=100'),
        apiRequest<any[]>('/categories/warehouses?limit=100'),
        apiRequest<any[]>('/users?limit=100').catch(() => ({ data: [] })),
      ]);
      setDepartments(deptRes.data || []);
      setWarehouses(whRes.data || []);
      setUsers(userRes.data || []);
    } catch {
      // Ignore reference error
    }
  }, []);

  const loadCategoryItems = useCallback(async () => {
    setLoading(true);
    try {
      const query = new URLSearchParams({ limit: '100' });
      if (search.trim()) query.set('search', search.trim());
      const res = await apiRequest<any[]>(`/categories/${activeTab}?${query.toString()}`);
      setItems(res.data || []);
    } catch (err: any) {
      showToast('error', err.message || 'Lỗi tải dữ liệu danh mục');
    } finally {
      setLoading(false);
    }
  }, [activeTab, search]);

  useEffect(() => {
    loadReferenceData();
  }, [loadReferenceData]);

  useEffect(() => {
    loadCategoryItems();
  }, [loadCategoryItems]);

  const currentTabConfig = CATEGORY_TABS.find((t) => t.key === activeTab)!;

  const openCreateModal = () => {
    setEditingItem(null);
    const defaults: Record<string, any> = {
      code: '',
      name: '',
      description: '',
      is_active: true,
    };
    if (activeTab === 'equipment-categories') {
      defaults.useful_life_years = 5;
      defaults.depreciation_rate = 20;
    } else if (activeTab === 'suppliers') {
      defaults.tax_code = '';
      defaults.contact_person = '';
      defaults.phone = '';
      defaults.email = '';
      defaults.address = '';
    } else if (activeTab === 'departments') {
      defaults.location = '';
      defaults.phone = '';
      defaults.email = '';
    } else if (activeTab === 'rooms') {
      defaults.room_type = 'CLASSROOM';
      defaults.building = 'Tòa A';
      defaults.floor = 1;
      defaults.capacity = 40;
      defaults.department_id = departments[0]?.id || '';
      defaults.manager_id = '';
      defaults.status = 'ACTIVE';
    } else if (activeTab === 'school-years') {
      defaults.start_date = '2025-09-05';
      defaults.end_date = '2026-05-31';
      defaults.is_current = false;
      defaults.status = 'PLANNING';
    } else if (activeTab === 'warehouses') {
      defaults.location = '';
      defaults.capacity_info = '';
      defaults.manager_id = '';
    } else if (activeTab === 'storage-locations') {
      defaults.warehouse_id = warehouses[0]?.id || '';
      defaults.zone = 'Khu A';
      defaults.shelf = 'Kệ 01';
      defaults.bin = 'Ngăn 01';
    }
    setFormData(defaults);
    setShowModal(true);
  };

  const openEditModal = (item: any) => {
    setEditingItem(item);
    setFormData({ ...item });
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = { ...formData };
      // Clean up nested objects before PUT/POST
      delete payload.id;
      delete payload.created_at;
      delete payload.updated_at;
      delete payload.parent;
      delete payload.department;
      delete payload.manager;
      delete payload.warehouse;
      delete payload.storageLocations;

      if (payload.department_id === '') payload.department_id = null;
      if (payload.manager_id === '') payload.manager_id = null;
      if (payload.parent_id === '') payload.parent_id = null;

      if (editingItem) {
        await apiRequest(`/categories/${activeTab}/${editingItem.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showToast('success', `Đã cập nhật ${currentTabConfig.label} thành công`);
      } else {
        await apiRequest(`/categories/${activeTab}`, {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast('success', `Đã thêm mới ${currentTabConfig.label} thành công`);
      }
      setShowModal(false);
      loadCategoryItems();
      loadReferenceData();
    } catch (err: any) {
      showToast('error', err.message || 'Không thể lưu dữ liệu danh mục');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleDeactivate = async (item: any) => {
    try {
      if (item.is_active === false || item.status === 'CLOSED') {
        await apiRequest(`/categories/${activeTab}/${item.id}`, {
          method: 'PUT',
          body: JSON.stringify(
            item.is_active !== undefined ? { is_active: true } : { status: 'ACTIVE' }
          ),
        });
        showToast('success', `Đã kích hoạt lại "${item.name}"`);
      } else {
        await apiRequest(`/categories/${activeTab}/${item.id}/deactivate`, {
          method: 'PATCH',
        });
        showToast('success', `Đã chuyển "${item.name}" sang trạng thái ngừng sử dụng (QĐ10)`);
      }
      loadCategoryItems();
    } catch (err: any) {
      showToast('error', err.message || 'Lỗi thay đổi trạng thái');
    }
  };

  const handleDelete = async (item: any) => {
    if (!confirm(`Bạn có chắc muốn xóa "${item.name}" (${item.code})? Nếu dữ liệu đã phát sinh giao dịch, hệ thống sẽ tự động chuyển sang ngừng sử dụng theo QĐ10.`)) {
      return;
    }
    try {
      const res = await apiRequest<any>(`/categories/${activeTab}/${item.id}`, {
        method: 'DELETE',
      });
      showToast('success', res.message || 'Đã xử lý xóa danh mục');
      loadCategoryItems();
    } catch (err: any) {
      showToast('error', err.message || 'Không thể xóa mục này');
    }
  };

  return (
    <div className="space-y-6">
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-[99999] flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-2xl border text-sm font-semibold transition-all ${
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

      {/* Action Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <h2 className="text-sm font-bold text-slate-800">Danh mục {currentTabConfig.label}</h2>
          <p className="text-xs text-slate-500">{currentTabConfig.description}</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={loadCategoryItems}
            className="p-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            title="Làm mới dữ liệu"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          {canManage && (
            <button
              onClick={openCreateModal}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm"
            >
              <Plus className="w-4 h-4" />
              Thêm {currentTabConfig.label}
            </button>
          )}
        </div>
      </div>

      {/* Category Selector Pills */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
        {CATEGORY_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => {
                setActiveTab(tab.key);
                setSearch('');
              }}
              className={`flex items-center gap-3 p-3 rounded-xl border text-left transition-all ${
                isActive
                  ? 'bg-blue-600 border-blue-600 text-white shadow-sm'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <div
                className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                  isActive ? 'bg-white/20 text-white' : 'bg-blue-50 text-blue-600'
                }`}
              >
                <Icon className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div
                  className={`text-[10px] font-bold uppercase tracking-wider ${
                    isActive ? 'text-blue-100' : 'text-slate-400'
                  }`}
                >
                  {tab.dmCode}
                </div>
                <div className="text-xs font-semibold truncate">{tab.label}</div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Tìm kiếm theo mã, tên ${currentTabConfig.label.toLowerCase()}...`}
            className="w-full pl-10 pr-4 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
          />
        </div>
        <div className="text-xs text-slate-500">
          Tổng số: <span className="font-bold text-slate-800">{items.length}</span> bản ghi trong MySQL
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200/80 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
                <th className="px-4 py-3.5">{currentTabConfig.codeLabel}</th>
                <th className="px-4 py-3.5">Tên danh mục</th>
                <th className="px-4 py-3.5">Thông tin chi tiết</th>
                <th className="px-4 py-3.5">Trạng thái</th>
                {canManage && <th className="px-4 py-3.5 text-right">Thao tác</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center text-slate-400">
                    Đang tải dữ liệu {currentTabConfig.label} từ MySQL...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center text-slate-400">
                    Không có bản ghi nào phù hợp
                  </td>
                </tr>
              ) : (
                items.map((item) => {
                  const isActive =
                    item.is_active !== undefined ? item.is_active : item.status !== 'CLOSED';
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="px-4 py-3.5 font-mono text-xs font-bold text-blue-600">
                        {item.code}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-slate-800">{item.name}</div>
                        {item.description && (
                          <div className="text-xs text-slate-500 line-clamp-1 mt-0.5">
                            {item.description}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600">
                        {activeTab === 'equipment-categories' && (
                          <span>
                            Khấu hao: <b>{item.useful_life_years || 5} năm</b> ({item.depreciation_rate || 20}%/năm)
                          </span>
                        )}
                        {activeTab === 'suppliers' && (
                          <div className="space-y-0.5">
                            <div>
                              Liên hệ: <b>{item.contact_person || '—'}</b> • SĐT: <b>{item.phone || '—'}</b>
                            </div>
                            <div className="text-slate-400">
                              MST: {item.tax_code || '—'} • {item.email || ''}
                            </div>
                          </div>
                        )}
                        {activeTab === 'departments' && (
                          <div>
                            Vị trí: <b>{item.location || '—'}</b> • ĐT: {item.phone || '—'}
                          </div>
                        )}
                        {activeTab === 'rooms' && (
                          <div className="space-y-0.5">
                            <div>
                              {item.building} - Tầng {item.floor} • Sức chứa: <b>{item.capacity} chỗ</b>
                            </div>
                            <div className="text-slate-400">
                              Bộ môn: {item.department?.name || 'Dùng chung'} • Phụ trách:{' '}
                              {item.manager?.full_name || '—'}
                            </div>
                          </div>
                        )}
                        {activeTab === 'school-years' && (
                          <div>
                            Từ <b>{formatDate(item.start_date)}</b> đến <b>{formatDate(item.end_date)}</b>
                            {item.is_current && (
                              <span className="ml-2 px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 font-semibold text-[10px]">
                                Năm học hiện hành
                              </span>
                            )}
                          </div>
                        )}
                        {activeTab === 'warehouses' && (
                          <div className="space-y-0.5">
                            <div>
                              Vị trí: <b>{item.location || '—'}</b>
                            </div>
                            <div className="text-slate-400">
                              Thủ kho: {item.manager?.full_name || '—'} • Số kệ/tủ:{' '}
                              {item.storageLocations?.length || 0}
                            </div>
                          </div>
                        )}
                        {activeTab === 'storage-locations' && (
                          <div>
                            Kho: <b>{item.warehouse?.name || '—'}</b> • Khu: {item.zone || '—'} /{' '}
                            {item.shelf || '—'} / {item.bin || '—'}
                          </div>
                        )}
                        {(activeTab === 'supply-categories' || activeTab === 'units') && (
                          <span>{item.description || 'Đang áp dụng trên toàn hệ thống'}</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            isActive
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-slate-100 text-slate-600 border border-slate-200'
                          }`}
                        >
                          {isActive ? 'Đang hoạt động' : 'Ngừng sử dụng'}
                        </span>
                      </td>
                      {canManage && (
                        <td className="px-4 py-3.5 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              onClick={() => openEditModal(item)}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50"
                              title="Chỉnh sửa"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleToggleDeactivate(item)}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50"
                              title={isActive ? 'Ngừng sử dụng (QĐ10)' : 'Kích hoạt lại'}
                            >
                              <Power className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(item)}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50"
                              title="Xóa danh mục"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600">
                  {currentTabConfig.dmCode}
                </span>
                <h3 className="text-lg font-bold text-slate-900">
                  {editingItem
                    ? `Cập nhật ${currentTabConfig.label}`
                    : `Thêm mới ${currentTabConfig.label}`}
                </h3>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {currentTabConfig.codeLabel} *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.code || ''}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                    placeholder="VD: DM-001"
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 font-mono"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tên {currentTabConfig.label.toLowerCase()} *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name || ''}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder={`Nhập tên ${currentTabConfig.label.toLowerCase()}...`}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                  />
                </div>
              </div>

              {activeTab === 'equipment-categories' && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Số năm sử dụng (Khấu hao)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={50}
                      value={formData.useful_life_years ?? 5}
                      onChange={(e) =>
                        setFormData({ ...formData, useful_life_years: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Tỷ lệ hao mòn (%/năm)
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      min={0}
                      max={100}
                      value={formData.depreciation_rate ?? 20}
                      onChange={(e) =>
                        setFormData({ ...formData, depreciation_rate: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                    />
                  </div>
                </div>
              )}

              {activeTab === 'suppliers' && (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Mã số thuế
                      </label>
                      <input
                        type="text"
                        value={formData.tax_code || ''}
                        onChange={(e) => setFormData({ ...formData, tax_code: e.target.value })}
                        className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Người liên hệ
                      </label>
                      <input
                        type="text"
                        value={formData.contact_person || ''}
                        onChange={(e) =>
                          setFormData({ ...formData, contact_person: e.target.value })
                        }
                        className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Số điện thoại
                      </label>
                      <input
                        type="text"
                        value={formData.phone || ''}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Email
                      </label>
                      <input
                        type="email"
                        value={formData.email || ''}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Địa chỉ trụ sở
                    </label>
                    <input
                      type="text"
                      value={formData.address || ''}
                      onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                    />
                  </div>
                </>
              )}

              {activeTab === 'departments' && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Vị trí văn phòng
                    </label>
                    <input
                      type="text"
                      value={formData.location || ''}
                      onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Điện thoại nội bộ
                    </label>
                    <input
                      type="text"
                      value={formData.phone || ''}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                    />
                  </div>
                </div>
              )}

              {activeTab === 'rooms' && (
                <>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Loại phòng
                      </label>
                      <select
                        value={formData.room_type || 'CLASSROOM'}
                        onChange={(e) => setFormData({ ...formData, room_type: e.target.value })}
                        className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                      >
                        <option value="CLASSROOM">Phòng học</option>
                        <option value="LAB">Phòng thí nghiệm / Thực hành</option>
                        <option value="SUBJECT_ROOM">Phòng bộ môn</option>
                        <option value="OFFICE">Văn phòng</option>
                        <option value="HALL">Hội trường</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Tòa nhà
                      </label>
                      <input
                        type="text"
                        value={formData.building || ''}
                        onChange={(e) => setFormData({ ...formData, building: e.target.value })}
                        className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Sức chứa (chỗ)
                      </label>
                      <input
                        type="number"
                        value={formData.capacity ?? 40}
                        onChange={(e) =>
                          setFormData({ ...formData, capacity: Number(e.target.value) })
                        }
                        className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Thuộc Bộ môn / Phòng ban
                      </label>
                      <select
                        value={formData.department_id || ''}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            department_id: e.target.value ? Number(e.target.value) : '',
                          })
                        }
                        className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                      >
                        <option value="">-- Dùng chung toàn trường --</option>
                        {departments.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Cán bộ phụ trách phòng
                      </label>
                      <select
                        value={formData.manager_id || ''}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            manager_id: e.target.value ? Number(e.target.value) : '',
                          })
                        }
                        className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                      >
                        <option value="">-- Chọn người phụ trách --</option>
                        {users.map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.full_name} ({u.employee_code})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </>
              )}

              {activeTab === 'school-years' && (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Ngày khai giảng / Bắt đầu *
                      </label>
                      <input
                        type="date"
                        required
                        value={formData.start_date ? String(formData.start_date).slice(0, 10) : ''}
                        onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                        className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Ngày tổng kết / Kết thúc *
                      </label>
                      <input
                        type="date"
                        required
                        value={formData.end_date ? String(formData.end_date).slice(0, 10) : ''}
                        onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                        className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                      />
                    </div>
                  </div>
                  <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(formData.is_current)}
                      onChange={(e) => setFormData({ ...formData, is_current: e.target.checked })}
                      className="rounded border-slate-300 text-blue-600"
                    />
                    Đặt làm Năm học hiện hành của toàn hệ thống
                  </label>
                </>
              )}

              {activeTab === 'warehouses' && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Vị trí kho
                    </label>
                    <input
                      type="text"
                      value={formData.location || ''}
                      onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                      placeholder="VD: Tầng 1 - Dãy nhà C"
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Thủ kho quản lý
                    </label>
                    <select
                      value={formData.manager_id || ''}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          manager_id: e.target.value ? Number(e.target.value) : '',
                        })
                      }
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                    >
                      <option value="">-- Chọn thủ kho --</option>
                      {users.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.full_name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {activeTab === 'storage-locations' && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Thuộc Kho lưu trữ *
                    </label>
                    <select
                      required
                      value={formData.warehouse_id || ''}
                      onChange={(e) =>
                        setFormData({ ...formData, warehouse_id: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                    >
                      <option value="">-- Chọn kho --</option>
                      {warehouses.map((w) => (
                        <option key={w.id} value={w.id}>
                          {w.name} ({w.code})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Khu vực (Zone)
                      </label>
                      <input
                        type="text"
                        value={formData.zone || ''}
                        onChange={(e) => setFormData({ ...formData, zone: e.target.value })}
                        className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Dãy kệ (Shelf)
                      </label>
                      <input
                        type="text"
                        value={formData.shelf || ''}
                        onChange={(e) => setFormData({ ...formData, shelf: e.target.value })}
                        className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Ngăn / Hộc (Bin)
                      </label>
                      <input
                        type="text"
                        value={formData.bin || ''}
                        onChange={(e) => setFormData({ ...formData, bin: e.target.value })}
                        className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                      />
                    </div>
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Mô tả / Ghi chú
                </label>
                <textarea
                  rows={2}
                  value={formData.description || ''}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Ghi chú bổ sung..."
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-sm font-medium hover:bg-slate-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold disabled:opacity-50"
                >
                  {submitting ? 'Đang lưu...' : editingItem ? 'Lưu thay đổi' : 'Thêm mới'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

