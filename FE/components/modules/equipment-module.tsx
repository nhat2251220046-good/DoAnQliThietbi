'use client';

import { QRCodeSVG } from 'qrcode.react';
import React, { useEffect, useState, useCallback } from 'react';
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  Edit3,
  Eye,
  History,
  Plus,
  Printer,
  QrCode,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import {
  apiRequest,
  CONDITION_STATUS_MAP,
  EQUIPMENT_STATUS_MAP,
  formatCurrency,
  formatDate,
  formatDateTime,
} from '@/lib/api';

export function EquipmentModule() {
  const { hasPermission } = useAuth();
  const canManage = hasPermission('EQUIPMENT_MANAGE');

  const [equipments, setEquipments] = useState<any[]>([]);
  const [meta, setMeta] = useState<any>({ page: 1, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [modalError, setModalError] = useState('');

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  // Bộ lọc (TB05, TB06)
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [roomId, setRoomId] = useState('');
  const [warehouseId, setWarehouseId] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [page, setPage] = useState(1);

  // Danh mục tham chiếu cho Form & Filter
  const [categories, setCategories] = useState<any[]>([]);
  const [units, setUnits] = useState<any[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [schoolYears, setSchoolYears] = useState<any[]>([]);
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [rooms, setRooms] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);

  // Modal Tạo / Sửa thiết bị (TB01, TB02)
  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<any | null>(null);
  const [formData, setFormData] = useState<any>({
    equipment_code: '',
    name: '',
    category_id: '',
    unit_id: '',
    supplier_id: '',
    school_year_id: '',
    serial_number: '',
    brand: '',
    model: '',
    specifications: '',
    origin_country: 'Việt Nam',
    manufacture_year: 2026,
    purchase_date: '2026-09-01',
    warranty_until: '2028-09-01',
    origin_price: 0,
    depreciation_years: 5,
    status: 'AVAILABLE',
    condition_status: 'GOOD',
    warehouse_id: '',
    room_id: '',
    department_id: '',
    assigned_to: '',
    is_borrowable: true,
    notes: '',
  });

  // Modal Chi tiết & Lịch sử vòng đời (TB07, TB13)
  const [detailItem, setDetailItem] = useState<any | null>(null);
  const [histories, setHistories] = useState<any[]>([]);

  // Modal In tem QR / Xuất danh sách (TB14)
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [qrLabels, setQrLabels] = useState<any[]>([]);

  const loadMasterData = useCallback(async () => {
    try {
      const [catRes, unitRes, supRes, syRes, whRes, roomRes, deptRes, userRes] =
        await Promise.all([
          apiRequest('/categories/equipment-categories'),
          apiRequest('/categories/units'),
          apiRequest('/categories/suppliers'),
          apiRequest('/categories/school-years'),
          apiRequest('/categories/warehouses'),
          apiRequest('/categories/rooms'),
          apiRequest('/categories/departments'),
          apiRequest('/users', { params: { limit: 100 } }),
        ]);

      setCategories(catRes.data || []);
      setUnits(unitRes.data || []);
      setSuppliers(supRes.data || []);
      setSchoolYears(syRes.data || []);
      setWarehouses(whRes.data || []);
      setRooms(roomRes.data || []);
      setDepartments(deptRes.data || []);
      setUsers(userRes.data || []);
    } catch {
      // ignore
    }
  }, []);

  const loadEquipments = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest('/equipments', {
        params: {
          page,
          limit: 15,
          search: search.trim() || undefined,
          category_id: categoryId || undefined,
          status: statusFilter || undefined,
          room_id: roomId || undefined,
          warehouse_id: warehouseId || undefined,
          department_id: departmentId || undefined,
        },
      });
      setEquipments(res.data || []);
      if (res.meta) setMeta(res.meta);
    } catch (err: any) {
      showToast('error', err.message || 'Không thể tải danh sách thiết bị');
    } finally {
      setLoading(false);
    }
  }, [page, search, categoryId, statusFilter, roomId, warehouseId, departmentId]);

  useEffect(() => {
    loadMasterData();
  }, [loadMasterData]);

  useEffect(() => {
    loadEquipments();
  }, [loadEquipments]);

  const openCreateModal = () => {
    setEditingItem(null);
    setFormData({
      equipment_code: '',
      name: '',
      category_id: categories[0]?.id || 1,
      unit_id: units[0]?.id || 1,
      supplier_id: suppliers[0]?.id || '',
      school_year_id: schoolYears.find((s) => s.is_current)?.id || schoolYears[0]?.id || '',
      serial_number: '',
      brand: '',
      model: '',
      specifications: '',
      origin_country: 'Việt Nam',
      manufacture_year: 2026,
      purchase_date: new Date().toISOString().slice(0, 10),
      warranty_until: '2028-09-01',
      origin_price: 15000000,
      depreciation_years: 5,
      status: 'AVAILABLE',
      condition_status: 'GOOD',
      warehouse_id: warehouses[0]?.id || '',
      room_id: '',
      department_id: departments[0]?.id || '',
      assigned_to: '',
      is_borrowable: true,
      notes: '',
    });
    setModalError('');
    setFormOpen(true);
  };

  const openEditModal = (item: any) => {
    setEditingItem(item);
    setFormData({
      equipment_code: item.equipment_code || '',
      name: item.name || '',
      category_id: item.category_id || '',
      unit_id: item.unit_id || '',
      supplier_id: item.supplier_id || '',
      school_year_id: item.school_year_id || '',
      serial_number: item.serial_number || '',
      brand: item.brand || '',
      model: item.model || '',
      specifications: item.specifications || '',
      origin_country: item.origin_country || '',
      manufacture_year: item.manufacture_year || 2026,
      purchase_date: item.purchase_date || '',
      warranty_until: item.warranty_until || '',
      origin_price: Number(item.origin_price || 0),
      depreciation_years: Number(item.depreciation_years || 5),
      status: item.status || 'AVAILABLE',
      condition_status: item.condition_status || 'GOOD',
      warehouse_id: item.warehouse_id || '',
      room_id: item.room_id || '',
      department_id: item.department_id || '',
      assigned_to: item.assigned_to || '',
      is_borrowable: Boolean(item.is_borrowable),
      notes: item.notes || '',
    });
    setModalError('');
    setFormOpen(true);
  };

  const handleSaveEquipment = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError('');

    if (!formData.name || formData.name.trim().length < 2) {
      const msg = 'Tên thiết bị phải có độ dài tối thiểu 2 ký tự!';
      setModalError(msg);
      showToast('error', msg);
      return;
    }
    if (!formData.category_id) {
      const msg = 'Vui lòng chọn Loại thiết bị!';
      setModalError(msg);
      showToast('error', msg);
      return;
    }
    if (!formData.unit_id) {
      const msg = 'Vui lòng chọn Đơn vị tính!';
      setModalError(msg);
      showToast('error', msg);
      return;
    }

    const payload: any = {
      ...formData,
      category_id: Number(formData.category_id),
      unit_id: Number(formData.unit_id),
      supplier_id: formData.supplier_id ? Number(formData.supplier_id) : null,
      school_year_id: formData.school_year_id ? Number(formData.school_year_id) : null,
      warehouse_id: formData.warehouse_id ? Number(formData.warehouse_id) : null,
      room_id: formData.room_id ? Number(formData.room_id) : null,
      department_id: formData.department_id ? Number(formData.department_id) : null,
      assigned_to: formData.assigned_to ? Number(formData.assigned_to) : null,
      origin_price: Number(formData.origin_price || 0),
      depreciation_years: Number(formData.depreciation_years || 5),
      manufacture_year: Number(formData.manufacture_year || 2026),
    };

    if (!payload.equipment_code) delete payload.equipment_code;
    if (!payload.serial_number) delete payload.serial_number;

    try {
      if (editingItem) {
        await apiRequest(`/equipments/${editingItem.id}`, {
          method: 'PUT',
          body: payload,
        });
        showToast('success', `Đã cập nhật thiết bị "${formData.name}" thành công!`);
      } else {
        await apiRequest('/equipments', { method: 'POST', body: payload });
        showToast('success', `Đã thêm mới hồ sơ thiết bị "${formData.name}" thành công!`);
        // Reset bộ lọc để thiết bị mới thêm ở đầu danh sách hiển thị ngay
        setSearch('');
        setCategoryId('');
        setStatusFilter('');
        setRoomId('');
        setWarehouseId('');
        setDepartmentId('');
        setPage(1);
      }
      setFormOpen(false);
      setModalError('');
      await loadEquipments();
    } catch (err: any) {
      const errMsg = err.message || 'Lỗi lưu hồ sơ thiết bị';
      setModalError(errMsg);
      showToast('error', errMsg);
    }
  };

  const handleOpenDetail = async (id: number) => {
    try {
      const [detailRes, histRes] = await Promise.all([
        apiRequest(`/equipments/${id}`),
        apiRequest(`/equipments/${id}/histories`),
      ]);
      setDetailItem(detailRes.data);
      setHistories(histRes.data?.histories || []);
    } catch (err: any) {
      showToast('error', err.message || 'Không thể tải chi tiết thiết bị');
    }
  };

  const handleDeactivate = async (item: any) => {
    const reason = window.prompt(
      `Nhập lý do ngừng theo dõi thiết bị "${item.name}" (${item.equipment_code}) (Quy tắc QĐ10 không xóa cứng):`,
      'Thiết bị hết nhu cầu sử dụng / Chờ hội đồng xử lý'
    );
    if (reason === null) return;

    try {
      await apiRequest(`/equipments/${item.id}/deactivate`, {
        method: 'PATCH',
        body: { reason },
      });
      showToast('success', `Đã chuyển thiết bị "${item.equipment_code}" sang trạng thái Ngừng theo dõi (INACTIVE).`);
      await loadEquipments();
    } catch (err: any) {
      showToast('error', err.message || 'Không thể ngừng theo dõi thiết bị');
    }
  };

  const handleDelete = async (item: any) => {
    if (
      !window.confirm(
        `Bạn có chắc chắn muốn xóa vĩnh viễn thiết bị "${item.name}" (${item.equipment_code})?`
      )
    ) {
      return;
    }

    try {
      const res = await apiRequest(`/equipments/${item.id}`, {
        method: 'DELETE',
      });
      showToast('success', res.message || `Đã xử lý xóa thiết bị "${item.equipment_code}" thành công!`);
      await loadEquipments();
    } catch (err: any) {
      showToast('error', err.message || 'Không thể xóa thiết bị');
    }
  };

  const handleOpenQrLabels = async () => {
    try {
      const res = await apiRequest('/equipments/qr-labels', {
        params: {
          category_id: categoryId || undefined,
          room_id: roomId || undefined,
          warehouse_id: warehouseId || undefined,
          department_id: departmentId || undefined,
        },
      });
      setQrLabels(res.data || []);
      setQrModalOpen(true);
    } catch (err: any) {
      showToast('error', err.message || 'Không thể xuất tem QR');
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Action Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <h2 className="text-base font-bold text-slate-800">Danh mục Thiết bị & Tài sản Cố định</h2>
          <p className="text-xs text-slate-500">Tra cứu, in nhãn QR và theo dõi hồ sơ định danh từng thiết bị trong trường</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleOpenQrLabels}
            className="flex items-center gap-1.5 rounded-lg border border-[#e7eaf0] bg-white px-3.5 py-2 text-[12px] font-semibold text-[#344054] hover:bg-[#f8fafc]"
          >
            <QrCode className="size-4 text-[#1e5a99]" /> In tem QR / Xuất danh sách
          </button>
          {canManage && (
            <button
              type="button"
              onClick={openCreateModal}
              className="flex items-center gap-1.5 rounded-lg bg-[#1e4f86] px-4 py-2 text-[12px] font-semibold text-white hover:bg-[#163d69]"
            >
              <Plus className="size-4" /> Thêm thiết bị mới
            </button>
          )}
        </div>
      </div>
      {/* Toast thông báo nổi */}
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

      {/* BỘ LỌC & TÌM KIẾM ĐA TIÊU CHÍ (TB05, TB06) */}
      <section className="rounded-xl border border-[#e7eaf0] bg-white p-5 shadow-xs">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div className="lg:col-span-2 flex items-center gap-2 rounded-lg border border-[#d0d5dd] px-3 py-2">
            <Search className="size-4 text-[#98a2b3]" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Tìm theo mã TB, tên, số Serial, mã QR, hãng..."
              className="w-full text-[12px] outline-none"
            />
          </div>

          <select
            value={categoryId}
            onChange={(e) => {
              setCategoryId(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-[#d0d5dd] px-3 py-2 text-[12px]"
          >
            <option value="">-- Tất cả Loại thiết bị --</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-[#d0d5dd] px-3 py-2 text-[12px]"
          >
            <option value="">-- Tất cả Trạng thái --</option>
            {Object.entries(EQUIPMENT_STATUS_MAP).map(([code, info]) => (
              <option key={code} value={code}>
                {info.label} ({code})
              </option>
            ))}
          </select>

          <select
            value={roomId}
            onChange={(e) => {
              setRoomId(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-[#d0d5dd] px-3 py-2 text-[12px]"
          >
            <option value="">-- Tất cả Phòng học --</option>
            {rooms.map((r) => (
              <option key={r.id} value={r.id}>
                {r.code} - {r.name}
              </option>
            ))}
          </select>

          <select
            value={warehouseId}
            onChange={(e) => {
              setWarehouseId(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-[#d0d5dd] px-3 py-2 text-[12px]"
          >
            <option value="">-- Tất cả Kho lưu trữ --</option>
            {warehouses.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>
        </div>

        {/* BẢNG DANH SÁCH THIẾT BỊ */}
        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[1000px] text-left">
            <thead>
              <tr className="border-b border-[#edf0f4] text-[10px] uppercase tracking-wider text-[#98a2b3]">
                <th className="px-3 py-3 font-semibold">Mã TB / Serial</th>
                <th className="px-3 py-3 font-semibold">Tên thiết bị & Thông số</th>
                <th className="px-3 py-3 font-semibold">Loại thiết bị</th>
                <th className="px-3 py-3 font-semibold">Vị trí / Đơn vị</th>
                <th className="px-3 py-3 font-semibold">Nguyên giá / Còn lại (TB12)</th>
                <th className="px-3 py-3 font-semibold">Trạng thái (TB11)</th>
                <th className="px-3 py-3 text-right font-semibold">Thao tác</th>
              </tr>
            </thead>
            <tbody className="text-[12px]">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-[#98a2b3]">
                    <RefreshCw className="size-5 animate-spin mx-auto mb-2 text-[#1e4f86]" />
                    Đang tải danh sách thiết bị...
                  </td>
                </tr>
              ) : equipments.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-[#98a2b3]">
                    Không tìm thấy thiết bị nào phù hợp bộ lọc.
                  </td>
                </tr>
              ) : (
                equipments.map((item) => {
                  const st = EQUIPMENT_STATUS_MAP[item.status] || {
                    label: item.status,
                    badge: 'bg-gray-100 text-gray-700',
                  };
                  const cond = CONDITION_STATUS_MAP[item.condition_status] || {
                    label: item.condition_status,
                    badge: 'bg-gray-100',
                  };
                  return (
                    <tr
                      key={item.id}
                      className="border-b border-[#f0f2f5] last:border-0 hover:bg-[#fbfcfd]"
                    >
                      <td className="px-3 py-3.5">
                        <p className="font-bold text-[#1e4f86]">{item.equipment_code}</p>
                        <p className="text-[10px] text-[#98a2b3]">
                          SN: {item.serial_number || '—'}
                        </p>
                      </td>
                      <td className="px-3 py-3.5 max-w-[260px]">
                        <p className="font-semibold text-[#172033]">{item.name}</p>
                        <p className="text-[11px] text-[#667085] truncate">
                          {item.brand} {item.model} · {item.specifications}
                        </p>
                      </td>
                      <td className="px-3 py-3.5 text-[#475467]">
                        {item.category?.name || '—'}
                      </td>
                      <td className="px-3 py-3.5">
                        <p className="font-medium text-[#344054]">
                          {item.room?.name || item.warehouse?.name || 'Chưa gắn vị trí'}
                        </p>
                        <p className="text-[10px] text-[#98a2b3]">
                          {item.department?.name || '—'} · Phụ trách:{' '}
                          {item.assignedUser?.full_name || '—'}
                        </p>
                      </td>
                      <td className="px-3 py-3.5">
                        <p className="font-semibold text-[#172033]">
                          {formatCurrency(item.origin_price)}
                        </p>
                        <p className="text-[10px] text-[#4d9b7c] font-medium">
                          Còn lại: {formatCurrency(item.residual_value)}
                        </p>
                      </td>
                      <td className="px-3 py-3.5">
                        <span
                          className={`inline-block rounded-md px-2 py-0.5 text-[10px] font-semibold ${st.badge}`}
                        >
                          {st.label}
                        </span>
                        <span
                          className={`ml-1 inline-block rounded-md px-1.5 py-0.5 text-[10px] font-medium ${cond.badge}`}
                        >
                          {cond.label}
                        </span>
                      </td>
                      <td className="px-3 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => handleOpenDetail(item.id)}
                            title="Chi tiết & Lịch sử vòng đời (TB07, TB13)"
                            className="rounded-md border border-[#e7eaf0] p-1.5 text-[#1e5a99] hover:bg-[#edf4fb]"
                          >
                            <Eye className="size-3.5" />
                          </button>
                          {canManage && (
                            <>
                              <button
                                type="button"
                                onClick={() => openEditModal(item)}
                                title="Cập nhật thiết bị (TB02)"
                                className="rounded-md border border-[#e7eaf0] p-1.5 text-[#475467] hover:bg-[#f3f5f8]"
                              >
                                <Edit3 className="size-3.5" />
                              </button>
                              {item.status !== 'INACTIVE' && (
                                <button
                                  type="button"
                                  onClick={() => handleDeactivate(item)}
                                  title="Ngừng theo dõi"
                                  className="rounded-md border border-[#e7eaf0] p-1.5 text-[#c04854] hover:bg-[#fdf0f1]"
                                >
                                  <Ban className="size-3.5" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleDelete(item)}
                                title="Xóa thiết bị"
                                className="rounded-md border border-rose-200 bg-rose-50/50 p-1.5 text-rose-600 hover:bg-rose-100 transition"
                              >
                                <Trash2 className="size-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* PHÂN TRANG */}
        <div className="mt-4 flex items-center justify-between border-t border-[#edf0f4] pt-4 text-[12px] text-[#667085]">
          <span>
            Tổng cộng: <b>{meta.total || equipments.length}</b> thiết bị · Trang {meta.page || 1} /{' '}
            {meta.totalPages || 1}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-[#d0d5dd] px-3 py-1.5 disabled:opacity-40"
            >
              Trang trước
            </button>
            <button
              type="button"
              disabled={page >= (meta.totalPages || 1)}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-lg border border-[#d0d5dd] px-3 py-1.5 disabled:opacity-40"
            >
              Trang tiếp
            </button>
          </div>
        </div>
      </section>

      {/* MODAL THÊM / CẬP NHẬT HỒ SƠ THIẾT BỊ (TB01, TB02) */}
      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-3xl rounded-2xl bg-white p-6 shadow-xl max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#edf0f4] pb-3">
              <h3 className="text-[16px] font-bold">
                {editingItem
                  ? `Cập nhật Thiết bị: ${editingItem.equipment_code} (TB02)`
                  : 'Khai báo Hồ sơ Thiết bị Mới (TB01)'}
              </h3>
              <button onClick={() => setFormOpen(false)} className="text-[#98a2b3] hover:text-[#172033]">
                <X className="size-5" />
              </button>
            </div>

            {modalError && (
              <div className="mt-3 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700">
                <AlertTriangle className="size-4 shrink-0 text-rose-500" />
                <span>{modalError}</span>
              </div>
            )}

            <form onSubmit={handleSaveEquipment} className="mt-4 space-y-4 text-[12px]">
              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold mb-1">
                    Mã thiết bị (Để trống tự sinh TB08)
                  </label>
                  <input
                    type="text"
                    value={formData.equipment_code}
                    onChange={(e) => setFormData({ ...formData, equipment_code: e.target.value })}
                    placeholder="VD: TB-CNTT-0099"
                    className="w-full rounded-lg border border-[#d0d5dd] px-3 py-2"
                  />
                </div>
                <div className="sm:col-span-2">
                  <div className="flex items-center justify-between mb-1">
                    <label className="block font-semibold">Tên thiết bị *</label>
                    {formData.name.trim().length > 0 && formData.name.trim().length < 2 && (
                      <span className="text-[11px] text-amber-600 font-semibold animate-pulse">
                        ⚠️ Cần tối thiểu 2 ký tự
                      </span>
                    )}
                    {formData.name.trim().length >= 2 && (
                      <span className="text-[11px] text-emerald-600 font-semibold">
                        ✓ Tên hợp lệ
                      </span>
                    )}
                  </div>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => {
                      setFormData({ ...formData, name: e.target.value });
                      if (modalError) setModalError('');
                    }}
                    placeholder="VD: Máy chiếu Đa năng Epson EB-E01"
                    className={`w-full rounded-lg border px-3 py-2 transition-colors outline-none ${
                      formData.name.trim().length === 0
                        ? 'border-[#d0d5dd] focus:border-blue-500'
                        : formData.name.trim().length < 2
                        ? 'border-amber-400 focus:border-amber-500 bg-amber-50/20'
                        : 'border-emerald-400 focus:border-emerald-500 bg-emerald-50/20'
                    }`}
                  />
                  {formData.name.trim().length === 1 && (
                    <p className="mt-1 text-[11px] text-amber-600">
                      ⚠️ Tên thiết bị quá ngắn, vui lòng nhập ít nhất 2 ký tự (VD: Máy in, Tivi, Máy tính...).
                    </p>
                  )}
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Loại thiết bị *</label>
                  <select
                    required
                    value={formData.category_id}
                    onChange={(e) => setFormData({ ...formData, category_id: e.target.value })}
                    className="w-full rounded-lg border border-[#d0d5dd] px-3 py-2"
                  >
                    <option value="">-- Chọn loại --</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Đơn vị tính *</label>
                  <select
                    required
                    value={formData.unit_id}
                    onChange={(e) => setFormData({ ...formData, unit_id: e.target.value })}
                    className="w-full rounded-lg border border-[#d0d5dd] px-3 py-2"
                  >
                    <option value="">-- Chọn ĐVT --</option>
                    {units.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Số Serial (TB09)</label>
                  <input
                    type="text"
                    value={formData.serial_number}
                    onChange={(e) => setFormData({ ...formData, serial_number: e.target.value })}
                    placeholder="VD: SN-2026-88991"
                    className="w-full rounded-lg border border-[#d0d5dd] px-3 py-2"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Hãng sản xuất</label>
                  <input
                    type="text"
                    value={formData.brand}
                    onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                    placeholder="VD: Dell, Epson, Sony..."
                    className="w-full rounded-lg border border-[#d0d5dd] px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Model</label>
                  <input
                    type="text"
                    value={formData.model}
                    onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                    className="w-full rounded-lg border border-[#d0d5dd] px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Nhà cung cấp</label>
                  <select
                    value={formData.supplier_id}
                    onChange={(e) => setFormData({ ...formData, supplier_id: e.target.value })}
                    className="w-full rounded-lg border border-[#d0d5dd] px-3 py-2"
                  >
                    <option value="">-- Chọn NCC --</option>
                    {suppliers.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid sm:grid-cols-4 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Nguyên giá (VNĐ) (TB12)</label>
                  <input
                    type="number"
                    min={0}
                    value={formData.origin_price}
                    onChange={(e) => setFormData({ ...formData, origin_price: e.target.value })}
                    className="w-full rounded-lg border border-[#d0d5dd] px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Số năm khấu hao</label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={formData.depreciation_years}
                    onChange={(e) =>
                      setFormData({ ...formData, depreciation_years: e.target.value })
                    }
                    className="w-full rounded-lg border border-[#d0d5dd] px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Ngày mua / Nhập</label>
                  <input
                    type="date"
                    value={formData.purchase_date}
                    onChange={(e) => setFormData({ ...formData, purchase_date: e.target.value })}
                    className="w-full rounded-lg border border-[#d0d5dd] px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Hạn bảo hành</label>
                  <input
                    type="date"
                    value={formData.warranty_until}
                    onChange={(e) => setFormData({ ...formData, warranty_until: e.target.value })}
                    className="w-full rounded-lg border border-[#d0d5dd] px-3 py-2"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-4 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Kho lưu trữ</label>
                  <select
                    value={formData.warehouse_id}
                    onChange={(e) => setFormData({ ...formData, warehouse_id: e.target.value })}
                    className="w-full rounded-lg border border-[#d0d5dd] px-3 py-2"
                  >
                    <option value="">-- Không nằm ở kho --</option>
                    {warehouses.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Phòng học / Chức năng</label>
                  <select
                    value={formData.room_id}
                    onChange={(e) => setFormData({ ...formData, room_id: e.target.value })}
                    className="w-full rounded-lg border border-[#d0d5dd] px-3 py-2"
                  >
                    <option value="">-- Chọn phòng --</option>
                    {rooms.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.code} - {r.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Bộ môn / Phòng ban</label>
                  <select
                    value={formData.department_id}
                    onChange={(e) => setFormData({ ...formData, department_id: e.target.value })}
                    className="w-full rounded-lg border border-[#d0d5dd] px-3 py-2"
                  >
                    <option value="">-- Chọn đơn vị --</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Người phụ trách</label>
                  <select
                    value={formData.assigned_to}
                    onChange={(e) => setFormData({ ...formData, assigned_to: e.target.value })}
                    className="w-full rounded-lg border border-[#d0d5dd] px-3 py-2"
                  >
                    <option value="">-- Chọn nhân sự --</option>
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.full_name} ({u.employee_code})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Trạng thái (TB11)</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="w-full rounded-lg border border-[#d0d5dd] px-3 py-2"
                  >
                    {Object.entries(EQUIPMENT_STATUS_MAP).map(([code, info]) => (
                      <option key={code} value={code}>
                        {info.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Tình trạng vật lý</label>
                  <select
                    value={formData.condition_status}
                    onChange={(e) => setFormData({ ...formData, condition_status: e.target.value })}
                    className="w-full rounded-lg border border-[#d0d5dd] px-3 py-2"
                  >
                    {Object.entries(CONDITION_STATUS_MAP).map(([code, info]) => (
                      <option key={code} value={code}>
                        {info.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex items-center pt-5">
                  <label className="flex items-center gap-2 font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.is_borrowable}
                      onChange={(e) =>
                        setFormData({ ...formData, is_borrowable: e.target.checked })
                      }
                      className="size-4"
                    />
                    Cho phép giáo viên đăng ký mượn
                  </label>
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1">Thông số kỹ thuật / Ghi chú</label>
                <textarea
                  rows={2}
                  value={formData.specifications}
                  onChange={(e) => setFormData({ ...formData, specifications: e.target.value })}
                  placeholder="Cấu hình chi tiết, phụ kiện đi kèm..."
                  className="w-full rounded-lg border border-[#d0d5dd] px-3 py-2"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#edf0f4]">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="rounded-lg border border-[#d0d5dd] px-4 py-2 font-medium"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#1e4f86] px-5 py-2 font-semibold text-white"
                >
                  {editingItem ? 'Lưu cập nhật' : 'Tạo hồ sơ thiết bị'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL CHI TIẾT HỒ SƠ & LỊCH SỬ VÒNG ĐỜI THIẾT BỊ (TB07, TB12, TB13) */}
      {detailItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-3xl rounded-2xl bg-white p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#edf0f4] pb-3">
              <div>
                <h3 className="text-[16px] font-bold text-[#172033]">
                  Hồ sơ Chi tiết Thiết bị: {detailItem.name}
                </h3>
                <p className="text-[11px] text-[#667085]">
                  Mã TB: <b>{detailItem.equipment_code}</b> · Mã QR: <b>{detailItem.qr_code}</b> ·
                  Serial: <b>{detailItem.serial_number || '—'}</b>
                </p>
              </div>
              <button onClick={() => setDetailItem(null)} className="text-[#98a2b3] hover:text-[#172033]">
                <X className="size-5" />
              </button>
            </div>

            <div className="mt-4 grid sm:grid-cols-3 gap-3 text-[12px]">
              <div className="rounded-xl bg-[#f8fafc] border border-[#e7eaf0] p-3.5">
                <p className="text-[11px] text-[#667085]">Nguyên giá mua sắm</p>
                <p className="text-[15px] font-bold text-[#172033] mt-0.5">
                  {formatCurrency(detailItem.origin_price)}
                </p>
                <p className="text-[10px] text-[#98a2b3] mt-1">
                  Ngày mua: {formatDate(detailItem.purchase_date)}
                </p>
              </div>
              <div className="rounded-xl bg-[#f8fafc] border border-[#e7eaf0] p-3.5">
                <p className="text-[11px] text-[#667085]">Khấu hao lũy kế ({detailItem.depreciation_years} năm)</p>
                <p className="text-[15px] font-bold text-[#c88b32] mt-0.5">
                  {formatCurrency(detailItem.accumulated_depreciation)}
                </p>
                <p className="text-[10px] text-[#98a2b3] mt-1">
                  Bảo hành đến: {formatDate(detailItem.warranty_until)}
                </p>
              </div>
              <div className="rounded-xl bg-[#eef8f3] border border-[#b7e4ce] p-3.5">
                <p className="text-[11px] text-[#2b6e52]">Giá trị còn lại (TB12)</p>
                <p className="text-[15px] font-bold text-[#2b6e52] mt-0.5">
                  {formatCurrency(detailItem.residual_value)}
                </p>
                <p className="text-[10px] text-[#2b6e52] mt-1">
                  Vị trí: {detailItem.room?.name || detailItem.warehouse?.name || '—'}
                </p>
              </div>
            </div>

            <div className="mt-5">
              <h4 className="text-[13px] font-bold flex items-center gap-1.5 mb-3">
                <History className="size-4 text-[#1e5a99]" /> Lịch sử vòng đời thiết bị (TB13)
              </h4>
              <div className="border border-[#edf0f4] rounded-xl overflow-hidden">
                <table className="w-full text-left text-[11px]">
                  <thead className="bg-[#f8fafc] border-b border-[#edf0f4] text-[#667085]">
                    <tr>
                      <th className="p-2.5 font-semibold">Thời gian</th>
                      <th className="p-2.5 font-semibold">Sự kiện</th>
                      <th className="p-2.5 font-semibold">Chứng từ</th>
                      <th className="p-2.5 font-semibold">Nội dung chi tiết</th>
                      <th className="p-2.5 font-semibold">Người thực hiện</th>
                    </tr>
                  </thead>
                  <tbody>
                    {histories.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="p-4 text-center text-[#98a2b3]">
                          Chưa có lịch sử biến động
                        </td>
                      </tr>
                    ) : (
                      histories.map((h) => (
                        <tr key={h.id} className="border-b border-[#f1f3f6] last:border-0">
                          <td className="p-2.5 text-[#667085]">{formatDateTime(h.event_date)}</td>
                          <td className="p-2.5 font-semibold text-[#1e4f86]">{h.event_type}</td>
                          <td className="p-2.5 font-medium">{h.reference_code || '—'}</td>
                          <td className="p-2.5 text-[#344054]">{h.description}</td>
                          <td className="p-2.5 text-[#667085]">{h.performer?.full_name || '—'}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL IN TEM QR / XUẤT DANH SÁCH (TB14) */}
      {qrModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-4xl rounded-2xl bg-white p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#edf0f4] pb-3">
              <h3 className="text-[16px] font-bold flex items-center gap-2">
                <QrCode className="size-5 text-[#1e5a99]" /> Danh sách Tem QR Định danh Thiết bị ({qrLabels.length} tem)
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="flex items-center gap-1.5 rounded-lg bg-[#1e4f86] px-3.5 py-1.5 text-[12px] font-semibold text-white"
                >
                  <Printer className="size-3.5" /> In tem QR
                </button>
                <button onClick={() => setQrModalOpen(false)} className="text-[#98a2b3] hover:text-[#172033]">
                  <X className="size-5" />
                </button>
              </div>
            </div>

            <div className="mt-4 grid sm:grid-cols-2 md:grid-cols-3 gap-3">
              {qrLabels.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border-2 border-dashed border-[#cbd5e1] p-3.5 flex items-start gap-3 bg-[#f8fafc]"
                >
                  <div className="flex shrink-0 items-center justify-center rounded-lg border border-[#1e4f86] bg-white p-1.5">
                    <QRCodeSVG value={String(item.qr_code || item.equipment_code)} size={72} level="M" />
                  </div>
                  <div className="min-w-0 flex-1 text-[11px]">
                    <p className="font-bold text-[#172033] truncate">{item.name}</p>
                    <p className="font-semibold text-[#1e5a99]">{item.equipment_code}</p>
                    <p className="text-[10px] text-[#667085] truncate">QR: {item.qr_code}</p>
                    <p className="text-[10px] text-[#667085] truncate">
                      Vị trí: {item.location_name}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

