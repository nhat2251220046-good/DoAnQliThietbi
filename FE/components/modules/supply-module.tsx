'use client';

import React, { useEffect, useState, useCallback } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Ban,
  CheckCircle2,
  Edit3,
  Plus,
  RefreshCw,
  Search,
  Sliders,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import {
  apiRequest,
  formatCurrency,
  formatDate,
  formatDateTime,
} from '@/lib/api';

export function SupplyModule() {
  const { hasRole, hasPermission } = useAuth();
  const canManage = hasPermission('SUPPLY_MANAGE');
  const canApproveAdjust = hasRole('ADMIN', 'PRINCIPAL') || hasPermission('SUPPLY_MANAGE');

  const [activeTab, setActiveTab] = useState<
    'SUPPLIES' | 'STOCKS' | 'LOTS' | 'ALERTS' | 'TRANSACTIONS'
  >('SUPPLIES');

  const [supplies, setSupplies] = useState<any[]>([]);
  const [stocks, setStocks] = useState<any[]>([]);
  const [lots, setLots] = useState<any[]>([]);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);

  const [categories, setCategories] = useState<any[]>([]);
  const [units, setUnits] = useState<any[]>([]);
  const [warehouses, setWarehouses] = useState<any[]>([]);

  const [search, setSearch] = useState('');
  const [warehouseFilter, setWarehouseFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [modalError, setModalError] = useState('');

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  // Modal Thêm/Sửa vật tư (VT01, VT02, VT06)
  const [supplyModalOpen, setSupplyModalOpen] = useState(false);
  const [editingSupply, setEditingSupply] = useState<any | null>(null);
  const [supplyForm, setSupplyForm] = useState<any>({
    supply_code: '',
    name: '',
    category_id: '',
    unit_id: '',
    specifications: '',
    brand: '',
    standard_price: 0,
    min_stock_level: 20,
    has_expiry: false,
    description: '',
  });

  // Modal Chuyển kho vật tư (VT08)
  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [transferForm, setTransferForm] = useState({
    from_warehouse_id: '',
    to_warehouse_id: '',
    supply_id: '',
    quantity: 5,
    reason: 'Điều phối bổ sung vật tư giữa các kho',
  });

  // Modal Điều chỉnh tồn kho theo biên bản (VT09, QĐ09)
  const [adjustModalOpen, setAdjustModalOpen] = useState(false);
  const [adjustForm, setAdjustForm] = useState({
    warehouse_id: '',
    supply_id: '',
    actual_quantity: 0,
    reference_code: '',
    reason: 'Điều chỉnh theo biên bản kiểm tra thực tế tại kho',
  });

  const loadMaster = useCallback(async () => {
    try {
      const [catRes, unitRes, whRes] = await Promise.all([
        apiRequest('/categories/supply-categories'),
        apiRequest('/categories/units'),
        apiRequest('/categories/warehouses'),
      ]);
      setCategories(catRes.data || []);
      setUnits(unitRes.data || []);
      setWarehouses(whRes.data || []);
    } catch {
      // ignore
    }
  }, []);

  const loadTabContent = useCallback(async () => {
    setLoading(true);
    try {
      if (activeTab === 'SUPPLIES') {
        const res = await apiRequest('/supplies', {
          params: {
            search: search.trim() || undefined,
            warehouse_id: warehouseFilter || undefined,
            category_id: categoryFilter || undefined,
            is_active: statusFilter === 'INACTIVE' ? 'false' : undefined,
            limit: 50,
          },
        });
        let list: any[] = res.data || [];
        if (statusFilter === 'OK') list = list.filter((s) => s.is_active && !s.is_low_stock);
        if (statusFilter === 'LOW') list = list.filter((s) => s.is_active && s.is_low_stock);
        setSupplies(list);
      } else if (activeTab === 'STOCKS') {
        const res = await apiRequest('/supplies/stocks/all', {
          params: {
            search: search.trim() || undefined,
            warehouse_id: warehouseFilter || undefined,
            limit: 50,
          },
        });
        setStocks(res.data || []);
      } else if (activeTab === 'LOTS') {
        const res = await apiRequest('/supplies/lots/all', {
          params: { warehouse_id: warehouseFilter || undefined, limit: 50 },
        });
        setLots(res.data || []);
      } else if (activeTab === 'ALERTS') {
        const res = await apiRequest('/supplies/alerts/low-stock');
        setAlerts(res.data || []);
      } else if (activeTab === 'TRANSACTIONS') {
        const res = await apiRequest('/supplies/transactions/all', {
          params: { warehouse_id: warehouseFilter || undefined, limit: 50 },
        });
        setTransactions(res.data || []);
      }
    } catch (err: any) {
      showToast('error', err.message || 'Lỗi tải dữ liệu vật tư & kho');
    } finally {
      setLoading(false);
    }
  }, [activeTab, search, warehouseFilter, categoryFilter, statusFilter]);

  useEffect(() => {
    loadMaster();
  }, [loadMaster]);

  useEffect(() => {
    loadTabContent();
  }, [loadTabContent]);

  const openCreateSupply = () => {
    setEditingSupply(null);
    setSupplyForm({
      supply_code: '',
      name: '',
      category_id: categories[0]?.id || 1,
      unit_id: units[0]?.id || 1,
      specifications: '',
      brand: '',
      standard_price: 50000,
      min_stock_level: 20,
      has_expiry: false,
      description: '',
    });
    setModalError('');
    setSupplyModalOpen(true);
  };

  const openEditSupply = (item: any) => {
    setEditingSupply(item);
    setSupplyForm({
      supply_code: item.supply_code || '',
      name: item.name || '',
      category_id: item.category_id || '',
      unit_id: item.unit_id || '',
      specifications: item.specifications || '',
      brand: item.brand || '',
      standard_price: Number(item.standard_price || 0),
      min_stock_level: Number(item.min_stock_level || 10),
      has_expiry: Boolean(item.has_expiry),
      description: item.description || '',
    });
    setSupplyModalOpen(true);
  };

  const handleSaveSupply = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError('');

    if (!supplyForm.name || supplyForm.name.trim().length < 2) {
      const msg = 'Tên vật tư phải có độ dài tối thiểu 2 ký tự!';
      setModalError(msg);
      showToast('error', msg);
      return;
    }
    if (!supplyForm.category_id) {
      const msg = 'Vui lòng chọn Loại vật tư!';
      setModalError(msg);
      showToast('error', msg);
      return;
    }
    if (!supplyForm.unit_id) {
      const msg = 'Vui lòng chọn Đơn vị tính!';
      setModalError(msg);
      showToast('error', msg);
      return;
    }

    try {
      const payload = {
        ...supplyForm,
        category_id: Number(supplyForm.category_id),
        unit_id: Number(supplyForm.unit_id),
        standard_price: Number(supplyForm.standard_price || 0),
        min_stock_level: Number(supplyForm.min_stock_level || 0),
      };
      if (!payload.supply_code) delete payload.supply_code;

      if (editingSupply) {
        await apiRequest(`/supplies/${editingSupply.id}`, {
          method: 'PUT',
          body: payload,
        });
        showToast('success', `Đã cập nhật vật tư "${supplyForm.name}" thành công!`);
      } else {
        await apiRequest('/supplies', {
          method: 'POST',
          body: payload,
        });
        showToast('success', `Đã tạo vật tư "${supplyForm.name}" thành công! Hãy lập phiếu nhập kho hoặc điều chỉnh tồn để đưa vật tư vào kho.`);
        setSearch('');
      }
      setSupplyModalOpen(false);
      setModalError('');
      await loadTabContent();
    } catch (err: any) {
      const errMsg = err.message || 'Không thể lưu vật tư';
      setModalError(errMsg);
      showToast('error', errMsg);
    }
  };

  const handleDeactivateSupply = async (item: any) => {
    if (!window.confirm(`Ngừng sử dụng vật tư "${item.name}" (${item.supply_code})?`)) return;
    try {
      await apiRequest(`/supplies/${item.id}/deactivate`, { method: 'PATCH' });
      showToast('success', `Đã chuyển vật tư "${item.supply_code}" sang Ngừng sử dụng.`);
      await loadTabContent();
    } catch (err: any) {
      showToast('error', err.message || 'Lỗi ngừng sử dụng vật tư');
    }
  };

  const handleDeleteSupply = async (item: any) => {
    if (
      !window.confirm(
        `Bạn có chắc chắn muốn xóa vĩnh viễn vật tư "${item.name}" (${item.supply_code})?`
      )
    ) {
      return;
    }

    try {
      const res = await apiRequest(`/supplies/${item.id}`, { method: 'DELETE' });
      showToast('success', res.message || `Đã xử lý xóa vật tư "${item.supply_code}" thành công!`);
      await loadTabContent();
    } catch (err: any) {
      showToast('error', err.message || 'Lỗi khi xóa vật tư');
    }
  };

  const handleTransferWarehouse = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError('');
    try {
      await apiRequest('/supplies/transfer-warehouse', {
        method: 'POST',
        body: {
          from_warehouse_id: Number(transferForm.from_warehouse_id),
          to_warehouse_id: Number(transferForm.to_warehouse_id),
          supply_id: Number(transferForm.supply_id),
          quantity: Number(transferForm.quantity),
          reason: transferForm.reason,
        },
      });
      showToast('success', 'Chuyển kho vật tư thành công! Đã ghi nhận biến động 2 chiều.');
      setTransferModalOpen(false);
      setModalError('');
      await loadTabContent();
    } catch (err: any) {
      const errMsg = err.message || 'Lỗi chuyển kho vật tư';
      setModalError(errMsg);
      showToast('error', errMsg);
    }
  };

  const handleAdjustStock = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError('');
    try {
      await apiRequest('/supplies/adjust-stock', {
        method: 'POST',
        body: {
          warehouse_id: Number(adjustForm.warehouse_id),
          supply_id: Number(adjustForm.supply_id),
          actual_quantity: Number(adjustForm.actual_quantity),
          reference_code: adjustForm.reference_code || undefined,
          reason: adjustForm.reason,
        },
      });
      showToast('success', 'Điều chỉnh tồn kho theo biên bản thành công (VT09, QĐ09)!');
      setAdjustModalOpen(false);
      setModalError('');
      await loadTabContent();
    } catch (err: any) {
      const errMsg = err.message || 'Lỗi điều chỉnh tồn kho';
      setModalError(errMsg);
      showToast('error', errMsg);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Action Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <h2 className="text-base font-bold text-slate-800">Quản lý Vật tư Tiêu hao & Tồn kho</h2>
          <p className="text-xs text-slate-500">Kiểm soát định mức tồn kho, quản lý lô hàng và điều chuyển giữa các kho</p>
        </div>
        <div className="flex items-center gap-2">
          {canManage && (
            <button
              type="button"
              onClick={() => {
                setTransferForm({
                  from_warehouse_id: warehouses[0]?.id || 1,
                  to_warehouse_id: warehouses[1]?.id || 2,
                  supply_id: supplies[0]?.id || 1,
                  quantity: 5,
                  reason: 'Điều chuyển vật tư phục vụ thực hành',
                });
                setTransferModalOpen(true);
              }}
              className="flex items-center gap-1.5 rounded-lg border border-[#e7eaf0] bg-white px-3.5 py-2 text-[12px] font-semibold text-[#344054] hover:bg-[#f8fafc]"
            >
              <ArrowLeftRight className="size-4 text-[#1e5a99]" /> Điều chuyển kho
            </button>
          )}
          {canApproveAdjust && (
            <button
              type="button"
              onClick={() => {
                setAdjustForm({
                  warehouse_id: warehouses[0]?.id || 1,
                  supply_id: supplies[0]?.id || 1,
                  actual_quantity: 100,
                  reference_code: '',
                  reason: 'Điều chỉnh theo biên bản đối chiếu thực tế tại kho',
                });
                setAdjustModalOpen(true);
              }}
              className="flex items-center gap-1.5 rounded-lg border border-[#e7eaf0] bg-white px-3.5 py-2 text-[12px] font-semibold text-[#344054] hover:bg-[#f8fafc]"
            >
              <Sliders className="size-4 text-[#c88b32]" /> Điều chỉnh tồn
            </button>
          )}
          {canManage && (
            <button
              type="button"
              onClick={openCreateSupply}
              className="flex items-center gap-1.5 rounded-lg bg-[#1e4f86] px-4 py-2 text-[12px] font-semibold text-white hover:bg-[#163d69]"
            >
              <Plus className="size-4" /> Khai báo vật tư mới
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

      {/* TABS CHUYỂN ĐỔI */}
      <div className="mb-5 flex flex-wrap gap-2 border-b border-[#e7eaf0] pb-3">
        {[
          { key: 'SUPPLIES', label: '1. Danh mục Vật tư & Tổng tồn' },
          { key: 'STOCKS', label: '2. Tồn kho theo từng Kho' },
          { key: 'LOTS', label: '3. Quản lý Lô hàng & Hạn dùng' },
          { key: 'ALERTS', label: '4. Cảnh báo Tồn tối thiểu' },
          { key: 'TRANSACTIONS', label: '5. Lịch sử Biến động Tồn' },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key as any)}
            className={`rounded-lg px-3.5 py-2 text-[12px] font-semibold transition ${
              activeTab === tab.key
                ? 'bg-[#1e4f86] text-white shadow-xs'
                : 'bg-white text-[#667085] border border-[#e7eaf0] hover:bg-[#f8fafc]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <section className="rounded-xl border border-[#e7eaf0] bg-white p-5 shadow-xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          {['SUPPLIES', 'STOCKS'].includes(activeTab) ? (
            <div className="flex items-center gap-2 rounded-lg border border-[#d0d5dd] px-3 py-2 w-full sm:w-80">
              <Search className="size-4 text-[#98a2b3]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm mã hoặc tên vật tư..."
                className="w-full text-[12px] outline-none"
              />
            </div>
          ) : (
            <div />
          )}

          <div className="flex flex-wrap items-center gap-2">
            {activeTab === 'SUPPLIES' && (
              <>
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="rounded-lg border border-[#d0d5dd] px-3 py-2 text-[12px]"
                >
                  <option value="">-- Tất cả loại vật tư --</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="rounded-lg border border-[#d0d5dd] px-3 py-2 text-[12px]"
                >
                  <option value="">-- Mọi trạng thái --</option>
                  <option value="OK">Đủ định mức</option>
                  <option value="LOW">Sắp hết tồn</option>
                  <option value="INACTIVE">Ngừng sử dụng</option>
                </select>
              </>
            )}
            {activeTab !== 'ALERTS' && (
              <select
                value={warehouseFilter}
                onChange={(e) => setWarehouseFilter(e.target.value)}
                className="rounded-lg border border-[#d0d5dd] px-3 py-2 text-[12px]"
              >
                <option value="">-- Tất cả các Kho --</option>
                {warehouses.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
            )}
            {(search || categoryFilter || statusFilter || warehouseFilter) && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setCategoryFilter('');
                  setStatusFilter('');
                  setWarehouseFilter('');
                }}
                className="rounded-lg border border-[#d0d5dd] px-3 py-2 text-[12px] text-[#667085] hover:bg-[#f8fafc]"
              >
                Xóa bộ lọc
              </button>
            )}
            <button
              type="button"
              onClick={loadTabContent}
              className="rounded-lg border border-[#d0d5dd] p-2 text-[#667085] hover:bg-[#f8fafc]"
            >
              <RefreshCw className={`size-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* TAB 1: DANH MỤC VẬT TƯ */}
        {activeTab === 'SUPPLIES' && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-[12px]">
              <thead>
                <tr className="border-b border-[#edf0f4] text-[10px] uppercase text-[#98a2b3]">
                  <th className="p-3 font-semibold">Mã vật tư</th>
                  <th className="p-3 font-semibold">Tên vật tư & Quy cách</th>
                  <th className="p-3 font-semibold">Loại vật tư</th>
                  <th className="p-3 font-semibold">ĐVT</th>
                  <th className="p-3 font-semibold">Đơn giá chuẩn</th>
                  <th className="p-3 font-semibold">Tổng tồn / Tối thiểu</th>
                  <th className="p-3 font-semibold">Trạng thái</th>
                  <th className="p-3 text-right font-semibold">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {supplies.map((s) => (
                  <tr key={s.id} className="border-b border-[#f1f3f6] hover:bg-[#fbfcfd]">
                    <td className="p-3 font-bold text-[#1e4f86]">{s.supply_code}</td>
                    <td className="p-3">
                      <p className="font-semibold text-[#172033]">{s.name}</p>
                      <p className="text-[11px] text-[#667085]">
                        {s.brand} · {s.specifications}
                      </p>
                    </td>
                    <td className="p-3 text-[#475467]">{s.category?.name}</td>
                    <td className="p-3 text-[#475467]">{s.unit?.name}</td>
                    <td className="p-3 font-medium">{formatCurrency(s.standard_price)}</td>
                    <td className="p-3">
                      <span
                        className={`font-bold ${
                          s.is_low_stock ? 'text-[#c04854]' : 'text-[#2b6e52]'
                        }`}
                      >
                        {s.total_available}
                      </span>{' '}
                      <span className="text-[11px] text-[#98a2b3]">
                        / Min: {s.min_stock_level}
                      </span>
                    </td>
                    <td className="p-3">
                      {!s.is_active ? (
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500 border border-slate-200">
                          Ngừng sử dụng
                        </span>
                      ) : s.is_low_stock ? (
                        <span className="rounded-md bg-[#fdf0f1] px-2 py-0.5 text-[10px] font-semibold text-[#c04854]">
                          Sắp hết tồn
                        </span>
                      ) : (
                        <span className="rounded-md bg-[#eef8f3] px-2 py-0.5 text-[10px] font-semibold text-[#2b6e52]">
                          Đủ định mức
                        </span>
                      )}
                    </td>
                    <td className="p-3 text-right">
                      {canManage && (
                        <div className="flex justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => openEditSupply(s)}
                            title="Chỉnh sửa thông tin vật tư"
                            className="rounded-md border border-[#e7eaf0] p-1.5 text-[#475467] hover:bg-[#f3f5f8]"
                          >
                            <Edit3 className="size-3.5" />
                          </button>
                          {s.is_active && (
                            <button
                              type="button"
                              onClick={() => handleDeactivateSupply(s)}
                              title="Ngừng sử dụng"
                              className="rounded-md border border-[#e7eaf0] p-1.5 text-[#c04854] hover:bg-[#fdf0f1]"
                            >
                              <Ban className="size-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteSupply(s)}
                            title="Xóa vật tư"
                            className="rounded-md border border-rose-200 bg-rose-50/50 p-1.5 text-rose-600 hover:bg-rose-100 transition"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* TAB 2: TỒN KHO THEO TỪNG KHO */}
        {activeTab === 'STOCKS' && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-[12px]">
              <thead>
                <tr className="border-b border-[#edf0f4] text-[10px] uppercase text-[#98a2b3]">
                  <th className="p-3 font-semibold">Kho lưu trữ</th>
                  <th className="p-3 font-semibold">Vị trí Kệ / Tủ</th>
                  <th className="p-3 font-semibold">Mã vật tư</th>
                  <th className="p-3 font-semibold">Tên vật tư</th>
                  <th className="p-3 font-semibold">Tồn thực tế</th>
                  <th className="p-3 font-semibold">Khả dụng</th>
                  <th className="p-3 font-semibold">Cập nhật lúc</th>
                </tr>
              </thead>
              <tbody>
                {stocks.map((st) => (
                  <tr key={st.id} className="border-b border-[#f1f3f6]">
                    <td className="p-3 font-semibold text-[#172033]">{st.warehouse?.name}</td>
                    <td className="p-3 text-[#667085]">{st.storageLocation?.name || '—'}</td>
                    <td className="p-3 font-bold text-[#1e4f86]">{st.supply?.supply_code}</td>
                    <td className="p-3 font-medium">{st.supply?.name}</td>
                    <td className="p-3 font-bold">{st.quantity}</td>
                    <td className="p-3 font-bold text-[#2b6e52]">
                      {st.available_quantity} {st.supply?.unit?.name}
                    </td>
                    <td className="p-3 text-[#98a2b3]">{formatDateTime(st.last_updated_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* TAB 3: LÔ HÀNG & HẠN SỬ DỤNG */}
        {activeTab === 'LOTS' && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-[12px]">
              <thead>
                <tr className="border-b border-[#edf0f4] text-[10px] uppercase text-[#98a2b3]">
                  <th className="p-3 font-semibold">Số Lô (Lot)</th>
                  <th className="p-3 font-semibold">Vật tư</th>
                  <th className="p-3 font-semibold">Kho bảo quản</th>
                  <th className="p-3 font-semibold">Ngày SX</th>
                  <th className="p-3 font-semibold">Hạn sử dụng</th>
                  <th className="p-3 font-semibold">SL Nhập / Còn lại</th>
                  <th className="p-3 font-semibold">Đơn giá nhập</th>
                </tr>
              </thead>
              <tbody>
                {lots.map((l) => (
                  <tr key={l.id} className="border-b border-[#f1f3f6]">
                    <td className="p-3 font-bold text-[#1e4f86]">{l.lot_number}</td>
                    <td className="p-3 font-semibold">{l.supply?.name}</td>
                    <td className="p-3 text-[#667085]">{l.warehouse?.name}</td>
                    <td className="p-3">{formatDate(l.manufacturing_date)}</td>
                    <td className="p-3 font-semibold text-[#c88b32]">
                      {l.expiry_date ? formatDate(l.expiry_date) : 'Không thời hạn'}
                    </td>
                    <td className="p-3">
                      <b>{l.remaining_quantity}</b> / {l.initial_quantity} {l.supply?.unit?.name}
                    </td>
                    <td className="p-3">{formatCurrency(l.unit_price)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* TAB 4: CẢNH BÁO TỒN THẤP */}
        {activeTab === 'ALERTS' && (
          <div className="space-y-3">
            {alerts.length === 0 ? (
              <p className="py-8 text-center text-[13px] font-semibold text-[#2b6e52]">
                Tuyệt vời! Không có vật tư nào dưới ngưỡng tồn tối thiểu.
              </p>
            ) : (
              alerts.map((a) => (
                <div
                  key={a.supply_id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[#f5c2c7] bg-[#fdf0f1]/50 p-4"
                >
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="size-5 text-[#c04854] shrink-0 mt-0.5" />
                    <div>
                      <p className="text-[13px] font-bold text-[#172033]">
                        {a.name} ({a.supply_code})
                      </p>
                      <p className="text-[11px] text-[#667085]">
                        Nhóm: {a.category} · Ngưỡng tối thiểu: <b>{a.min_stock_level} {a.unit}</b>
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-[13px] font-bold text-[#c04854]">
                      Hiện còn: {a.current_available} {a.unit}
                    </p>
                    <p className="text-[11px] text-[#667085]">
                      Cần nhập bổ sung tối thiểu: <b>{a.shortage_amount + 10} {a.unit}</b>
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB 5: LỊCH SỬ BIẾN ĐỘNG TỒN KHO */}
        {activeTab === 'TRANSACTIONS' && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] text-left text-[12px]">
              <thead>
                <tr className="border-b border-[#edf0f4] text-[10px] uppercase text-[#98a2b3]">
                  <th className="p-3 font-semibold">Mã GD</th>
                  <th className="p-3 font-semibold">Thời gian</th>
                  <th className="p-3 font-semibold">Loại biến động</th>
                  <th className="p-3 font-semibold">Vật tư & Kho</th>
                  <th className="p-3 font-semibold">Trước / Thay đổi / Sau</th>
                  <th className="p-3 font-semibold">Chứng từ & Lý do</th>
                  <th className="p-3 font-semibold">Người thực hiện</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((tx) => (
                  <tr key={tx.id} className="border-b border-[#f1f3f6]">
                    <td className="p-3 font-bold text-[#1e4f86]">{tx.transaction_code}</td>
                    <td className="p-3 text-[#667085]">{formatDateTime(tx.transaction_date)}</td>
                    <td className="p-3 font-semibold">{tx.transaction_type}</td>
                    <td className="p-3">
                      <p className="font-semibold">{tx.supply?.name}</p>
                      <p className="text-[10px] text-[#98a2b3]">{tx.warehouse?.name}</p>
                    </td>
                    <td className="p-3">
                      {tx.quantity_before} →{' '}
                      <b
                        className={
                          tx.quantity_change >= 0 ? 'text-[#2b6e52]' : 'text-[#c04854]'
                        }
                      >
                        {tx.quantity_change >= 0 ? `+${tx.quantity_change}` : tx.quantity_change}
                      </b>{' '}
                      → <b>{tx.quantity_after}</b>
                    </td>
                    <td className="p-3">
                      <p className="font-medium">{tx.reference_code || '—'}</p>
                      <p className="text-[11px] text-[#667085]">{tx.reason}</p>
                    </td>
                    <td className="p-3 text-[#475467]">{tx.performer?.full_name || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* MODAL THÊM / SỬA VẬT TƯ */}
      {supplyModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#edf0f4] pb-3">
              <h3 className="text-[16px] font-bold">
                {editingSupply ? 'Cập nhật Vật tư (VT02)' : 'Thêm mới Vật tư Tiêu hao (VT01)'}
              </h3>
              <button onClick={() => setSupplyModalOpen(false)}>
                <X className="size-5 text-[#98a2b3]" />
              </button>
            </div>
            {modalError && (
              <div className="mt-3 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700">
                <AlertTriangle className="size-4 shrink-0 text-rose-500" />
                <span>{modalError}</span>
              </div>
            )}
            <form onSubmit={handleSaveSupply} className="mt-4 space-y-3 text-[12px]">
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Mã vật tư (Để trống tự sinh)</label>
                  <input
                    type="text"
                    value={supplyForm.supply_code}
                    onChange={(e) => setSupplyForm({ ...supplyForm, supply_code: e.target.value })}
                    className="w-full rounded-lg border border-[#d0d5dd] px-3 py-2"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block font-semibold">Tên vật tư *</label>
                    {supplyForm.name.trim().length > 0 && supplyForm.name.trim().length < 2 && (
                      <span className="text-[11px] text-amber-600 font-semibold animate-pulse">
                        ⚠️ Cần tối thiểu 2 ký tự
                      </span>
                    )}
                    {supplyForm.name.trim().length >= 2 && (
                      <span className="text-[11px] text-emerald-600 font-semibold">
                        ✓ Hợp lệ
                      </span>
                    )}
                  </div>
                  <input
                    type="text"
                    required
                    value={supplyForm.name}
                    onChange={(e) => {
                      setSupplyForm({ ...supplyForm, name: e.target.value });
                      if (modalError) setModalError('');
                    }}
                    placeholder="VD: Giấy in A4 Double A 70gsm"
                    className={`w-full rounded-lg border px-3 py-2 transition-colors outline-none ${
                      supplyForm.name.trim().length === 0
                        ? 'border-[#d0d5dd] focus:border-blue-500'
                        : supplyForm.name.trim().length < 2
                        ? 'border-amber-400 focus:border-amber-500 bg-amber-50/20'
                        : 'border-emerald-400 focus:border-emerald-500 bg-emerald-50/20'
                    }`}
                  />
                  {supplyForm.name.trim().length === 1 && (
                    <p className="mt-1 text-[11px] text-amber-600">
                      ⚠️ Tên vật tư quá ngắn, vui lòng nhập ít nhất 2 ký tự.
                    </p>
                  )}
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Loại vật tư *</label>
                  <select
                    required
                    value={supplyForm.category_id}
                    onChange={(e) => setSupplyForm({ ...supplyForm, category_id: e.target.value })}
                    className="w-full rounded-lg border border-[#d0d5dd] px-3 py-2"
                  >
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
                    value={supplyForm.unit_id}
                    onChange={(e) => setSupplyForm({ ...supplyForm, unit_id: e.target.value })}
                    className="w-full rounded-lg border border-[#d0d5dd] px-3 py-2"
                  >
                    {units.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Đơn giá chuẩn (VNĐ)</label>
                  <input
                    type="number"
                    min={0}
                    value={supplyForm.standard_price}
                    onChange={(e) =>
                      setSupplyForm({ ...supplyForm, standard_price: e.target.value })
                    }
                    className="w-full rounded-lg border border-[#d0d5dd] px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Ngưỡng tồn tối thiểu (VT06)</label>
                  <input
                    type="number"
                    min={0}
                    value={supplyForm.min_stock_level}
                    onChange={(e) =>
                      setSupplyForm({ ...supplyForm, min_stock_level: e.target.value })
                    }
                    className="w-full rounded-lg border border-[#d0d5dd] px-3 py-2"
                  />
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Thương hiệu</label>
                  <input
                    type="text"
                    value={supplyForm.brand}
                    onChange={(e) => setSupplyForm({ ...supplyForm, brand: e.target.value })}
                    className="w-full rounded-lg border border-[#d0d5dd] px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Quy cách đóng gói</label>
                  <input
                    type="text"
                    value={supplyForm.specifications}
                    onChange={(e) =>
                      setSupplyForm({ ...supplyForm, specifications: e.target.value })
                    }
                    className="w-full rounded-lg border border-[#d0d5dd] px-3 py-2"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 font-semibold">
                <input
                  type="checkbox"
                  checked={supplyForm.has_expiry}
                  onChange={(e) => setSupplyForm({ ...supplyForm, has_expiry: e.target.checked })}
                />
                Vật tư có hạn sử dụng (theo dõi theo lô - QĐ02)
              </label>
              <div className="flex justify-end gap-2 pt-3 border-t border-[#edf0f4]">
                <button
                  type="button"
                  onClick={() => setSupplyModalOpen(false)}
                  className="rounded-lg border border-[#d0d5dd] px-4 py-2"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#1e4f86] px-5 py-2 font-semibold text-white"
                >
                  Lưu vật tư
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL CHUYỂN KHO VẬT TƯ (VT08) */}
      {transferModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#edf0f4] pb-3">
              <h3 className="text-[16px] font-bold">Chuyển kho Vật tư giữa các Kho (VT08)</h3>
              <button onClick={() => setTransferModalOpen(false)}>
                <X className="size-5 text-[#98a2b3]" />
              </button>
            </div>
            <form onSubmit={handleTransferWarehouse} className="mt-4 space-y-3 text-[12px]">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Kho xuất *</label>
                  <select
                    required
                    value={transferForm.from_warehouse_id}
                    onChange={(e) =>
                      setTransferForm({ ...transferForm, from_warehouse_id: e.target.value })
                    }
                    className="w-full rounded-lg border border-[#d0d5dd] px-3 py-2"
                  >
                    {warehouses.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Kho nhận *</label>
                  <select
                    required
                    value={transferForm.to_warehouse_id}
                    onChange={(e) =>
                      setTransferForm({ ...transferForm, to_warehouse_id: e.target.value })
                    }
                    className="w-full rounded-lg border border-[#d0d5dd] px-3 py-2"
                  >
                    {warehouses.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Vật tư cần chuyển *</label>
                  <select
                    required
                    value={transferForm.supply_id}
                    onChange={(e) =>
                      setTransferForm({ ...transferForm, supply_id: e.target.value })
                    }
                    className="w-full rounded-lg border border-[#d0d5dd] px-3 py-2"
                  >
                    {supplies.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} (Tổng tồn: {s.total_available})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Số lượng chuyển *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={transferForm.quantity}
                    onChange={(e) =>
                      setTransferForm({ ...transferForm, quantity: Number(e.target.value) })
                    }
                    className="w-full rounded-lg border border-[#d0d5dd] px-3 py-2"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold mb-1">Lý do chuyển kho</label>
                <input
                  type="text"
                  required
                  value={transferForm.reason}
                  onChange={(e) => setTransferForm({ ...transferForm, reason: e.target.value })}
                  className="w-full rounded-lg border border-[#d0d5dd] px-3 py-2"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-[#edf0f4]">
                <button
                  type="button"
                  onClick={() => setTransferModalOpen(false)}
                  className="rounded-lg border border-[#d0d5dd] px-4 py-2"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#1e4f86] px-5 py-2 font-semibold text-white"
                >
                  Xác nhận chuyển kho
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL ĐIỀU CHỈNH TỒN KHO (VT09, QĐ09) */}
      {adjustModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#edf0f4] pb-3">
              <h3 className="text-[16px] font-bold">
                Điều chỉnh Tồn kho theo Biên bản (VT09, QĐ09)
              </h3>
              <button onClick={() => setAdjustModalOpen(false)}>
                <X className="size-5 text-[#98a2b3]" />
              </button>
            </div>
            <form onSubmit={handleAdjustStock} className="mt-4 space-y-3 text-[12px]">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Kho *</label>
                  <select
                    required
                    value={adjustForm.warehouse_id}
                    onChange={(e) =>
                      setAdjustForm({ ...adjustForm, warehouse_id: e.target.value })
                    }
                    className="w-full rounded-lg border border-[#d0d5dd] px-3 py-2"
                  >
                    {warehouses.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Vật tư *</label>
                  <select
                    required
                    value={adjustForm.supply_id}
                    onChange={(e) => setAdjustForm({ ...adjustForm, supply_id: e.target.value })}
                    className="w-full rounded-lg border border-[#d0d5dd] px-3 py-2"
                  >
                    {supplies.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Số lượng tồn thực tế chốt lại *</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={adjustForm.actual_quantity}
                    onChange={(e) =>
                      setAdjustForm({ ...adjustForm, actual_quantity: Number(e.target.value) })
                    }
                    className="w-full rounded-lg border border-[#d0d5dd] px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Số biên bản chứng từ</label>
                  <input
                    type="text"
                    value={adjustForm.reference_code}
                    onChange={(e) =>
                      setAdjustForm({ ...adjustForm, reference_code: e.target.value })
                    }
                    placeholder="VD: BBDC-2026-01"
                    className="w-full rounded-lg border border-[#d0d5dd] px-3 py-2"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold mb-1">
                  Lý do điều chỉnh tồn kho (Bắt buộc theo QĐ09) *
                </label>
                <textarea
                  rows={2}
                  required
                  value={adjustForm.reason}
                  onChange={(e) => setAdjustForm({ ...adjustForm, reason: e.target.value })}
                  className="w-full rounded-lg border border-[#d0d5dd] px-3 py-2"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-[#edf0f4]">
                <button
                  type="button"
                  onClick={() => setAdjustModalOpen(false)}
                  className="rounded-lg border border-[#d0d5dd] px-4 py-2"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#1e4f86] px-5 py-2 font-semibold text-white"
                >
                  Xác nhận điều chỉnh
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

