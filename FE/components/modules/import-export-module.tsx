'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Plus,
  Search,
  Eye,
  CheckCircle2,
  XCircle,
  PackageCheck,
  Printer,
  RotateCcw,
  Trash2,
  RefreshCw,
  X,
  AlertTriangle,
  FileText,
} from 'lucide-react';
import {
  apiRequest,
  formatCurrency,
  formatDate,
  formatDateTime,
  WORKFLOW_STATUS_MAP,
} from '@/lib/api';
import { useAuth } from '@/lib/auth-context';

const SOURCE_TYPE_MAP: Record<string, string> = {
  PURCHASE: 'Mua sắm mới theo dự toán',
  ALLOCATED: 'Cấp trên cấp phát',
  SPONSORED: 'Tài trợ / Biếu tặng',
  RETURNED: 'Thu hồi nhập lại kho',
};

const REQUEST_TYPE_MAP: Record<string, string> = {
  EQUIPMENT: 'Thiết bị',
  SUPPLY: 'Vật tư tiêu hao',
  MIXED: 'Thiết bị & Vật tư',
};

export function ImportExportModule() {
  const { user, hasRole, hasPermission } = useAuth();
  const canCreateImport = hasPermission('IMPORT_CREATE');
  const canApproveImport = hasPermission('IMPORT_APPROVE');
  const canConfirmReceive = hasPermission('IMPORT_CREATE');
  const canViewImport =
    hasRole('ADMIN', 'PRINCIPAL', 'WAREHOUSE_STAFF', 'ACCOUNTANT') ||
    hasPermission('IMPORT_CREATE', 'IMPORT_APPROVE');

  const canCreateAllocation = hasPermission('ALLOCATION_CREATE');
  const canApproveAllocation = hasPermission('ALLOCATION_APPROVE');
  const canHandoverAllocation = hasPermission('ALLOCATION_HANDOVER');

  const isTeacher = user?.role?.code === 'TEACHER';
  const [activeTab, setActiveTab] = useState<'IMPORT' | 'ALLOCATION'>(() => {
    return !canViewImport || isTeacher ? 'ALLOCATION' : 'IMPORT';
  });
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Data lists
  const [importReceipts, setImportReceipts] = useState<any[]>([]);
  const [allocations, setAllocations] = useState<any[]>([]);

  // Reference data
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [rooms, setRooms] = useState<any[]>([]);
  const [units, setUnits] = useState<any[]>([]);
  const [eqCategories, setEqCategories] = useState<any[]>([]);
  const [supplies, setSupplies] = useState<any[]>([]);
  const [availableEquipments, setAvailableEquipments] = useState<any[]>([]);

  // Detail modal
  const [selectedImport, setSelectedImport] = useState<any | null>(null);
  const [selectedAllocation, setSelectedAllocation] = useState<any | null>(null);

  // Create Import Modal
  const [showCreateImport, setShowCreateImport] = useState(false);
  const [importForm, setImportForm] = useState({
    import_type: 'MIXED',
    source_type: 'PURCHASE',
    supplier_id: '',
    warehouse_id: '',
    invoice_number: '',
    invoice_date: new Date().toISOString().slice(0, 10),
    contract_number: '',
    delivery_person: '',
    notes: '',
    details: [
      {
        item_type: 'SUPPLY',
        supply_id: '',
        equipment_category_id: '',
        item_name: '',
        unit_id: '',
        quantity_planned: 10,
        unit_price: 50000,
        lot_number: '',
        expiry_date: '',
        brand: '',
        model: '',
        warranty_months: 12,
      },
    ],
  });

  // Create Allocation Modal
  const [showCreateAllocation, setShowCreateAllocation] = useState(false);
  const [allocationForm, setAllocationForm] = useState({
    request_type: 'SUPPLY',
    department_id: '',
    room_id: '',
    warehouse_id: '',
    priority: 'NORMAL',
    needed_date: new Date().toISOString().slice(0, 10),
    reason: '',
    notes: '',
    details: [
      {
        item_type: 'SUPPLY',
        supply_id: '',
        equipment_id: '',
        quantity_requested: 5,
        notes: '',
      },
    ],
  });

  const [submitting, setSubmitting] = useState(false);

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  const loadReferenceData = useCallback(async () => {
    try {
      const [whRes, supRes, deptRes, roomRes, unitRes, eqCatRes, supplyRes, eqAvailRes] =
        await Promise.all([
          apiRequest<any[]>('/categories/warehouses?limit=100'),
          apiRequest<any[]>('/categories/suppliers?limit=100'),
          apiRequest<any[]>('/categories/departments?limit=100'),
          apiRequest<any[]>('/categories/rooms?limit=100'),
          apiRequest<any[]>('/categories/units?limit=100'),
          apiRequest<any[]>('/categories/equipment-categories?limit=100'),
          apiRequest<any[]>('/supplies?limit=100'),
          apiRequest<any[]>('/equipments?status=AVAILABLE&limit=100'),
        ]);
      setWarehouses(whRes.data || []);
      setSuppliers(supRes.data || []);
      setDepartments(deptRes.data || []);
      setRooms(roomRes.data || []);
      setUnits(unitRes.data || []);
      setEqCategories(eqCatRes.data || []);
      setSupplies(supplyRes.data || []);
      setAvailableEquipments(eqAvailRes.data || []);
    } catch {
      // Ignore error
    }
  }, []);

  const loadMainData = useCallback(async () => {
    setLoading(true);
    try {
      const query = new URLSearchParams({ limit: '100' });
      if (search.trim()) query.set('search', search.trim());
      if (statusFilter) query.set('status', statusFilter);

      const [importRes, allocRes] = await Promise.all([
        apiRequest<any[]>(`/import-receipts?${activeTab === 'IMPORT' ? query.toString() : 'limit=100'}`),
        apiRequest<any[]>(`/allocations?${activeTab === 'ALLOCATION' ? query.toString() : 'limit=100'}`),
      ]);
      setImportReceipts(importRes.data || []);
      setAllocations(allocRes.data || []);
    } catch (err: any) {
      showToast('error', err.message || 'Lỗi tải dữ liệu');
    } finally {
      setLoading(false);
    }
  }, [activeTab, search, statusFilter]);

  useEffect(() => {
    loadReferenceData();
  }, [loadReferenceData]);

  useEffect(() => {
    loadMainData();
  }, [loadMainData]);

  // Open detail modals
  const openImportDetail = async (id: number) => {
    try {
      const res = await apiRequest<any>(`/import-receipts/${id}`);
      setSelectedImport(res.data);
    } catch (err: any) {
      showToast('error', err.message);
    }
  };

  const openAllocationDetail = async (id: number) => {
    try {
      const res = await apiRequest<any>(`/allocations/${id}`);
      setSelectedAllocation(res.data);
    } catch (err: any) {
      showToast('error', err.message);
    }
  };

  // Workflow Actions for Import Receipt
  const handleApproveImport = async (id: number, action: 'APPROVE' | 'REJECT') => {
    let reject_reason = '';
    if (action === 'REJECT') {
      const r = prompt('Nhập lý do từ chối phiếu nhập kho (QĐ11):');
      if (!r) return;
      reject_reason = r;
    }
    try {
      const res = await apiRequest<any>(`/import-receipts/${id}/approve`, {
        method: 'PATCH',
        body: JSON.stringify({ action, reject_reason }),
      });
      showToast('success', res.message || 'Đã xử lý duyệt phiếu nhập');
      setSelectedImport(res.data);
      loadMainData();
    } catch (err: any) {
      showToast('error', err.message);
    }
  };

  const handleConfirmReceive = async (id: number) => {
    if (
      !confirm(
        'Xác nhận đã kiểm đếm hàng thực tế và ghi tăng tồn kho / tự động sinh mã thiết bị định danh (QĐ03)?'
      )
    ) {
      return;
    }
    try {
      const res = await apiRequest<any>(`/import-receipts/${id}/confirm-receive`, {
        method: 'POST',
        body: JSON.stringify({ notes: 'Đã kiểm đếm đủ hàng và nhập kho' }),
      });
      showToast('success', res.message || 'Đã xác nhận nhập kho thành công');
      setSelectedImport(res.data?.receipt || null);
      loadMainData();
      loadReferenceData();
    } catch (err: any) {
      showToast('error', err.message);
    }
  };

  const handleCancelImport = async (id: number) => {
    const reason = prompt('Nhập lý do hủy phiếu nhập kho:');
    if (!reason) return;
    try {
      const res = await apiRequest<any>(`/import-receipts/${id}/cancel`, {
        method: 'PATCH',
        body: JSON.stringify({ reason }),
      });
      showToast('success', 'Đã hủy phiếu nhập kho');
      setSelectedImport(res.data);
      loadMainData();
    } catch (err: any) {
      showToast('error', err.message);
    }
  };

  // Create Import Receipt submit
  const handleCreateImportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        ...importForm,
        warehouse_id: Number(importForm.warehouse_id),
        supplier_id: importForm.supplier_id ? Number(importForm.supplier_id) : null,
        details: importForm.details.map((d) => ({
          item_type: d.item_type,
          supply_id: d.item_type === 'SUPPLY' && d.supply_id ? Number(d.supply_id) : null,
          equipment_category_id:
            d.item_type === 'EQUIPMENT' && d.equipment_category_id
              ? Number(d.equipment_category_id)
              : null,
          item_name: d.item_name,
          unit_id: Number(d.unit_id || units[0]?.id || 1),
          quantity_planned: Number(d.quantity_planned),
          quantity_actual: Number(d.quantity_planned),
          unit_price: Number(d.unit_price),
          lot_number: d.lot_number || null,
          expiry_date: d.expiry_date || null,
          manufacturing_date: (d as any).manufacturing_date || null,
          brand: d.brand || null,
          model: d.model || null,
          warranty_months: Number(d.warranty_months || 12),
        })),
      };

      await apiRequest('/import-receipts', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      showToast('success', 'Đã lập phiếu nhập kho và gửi duyệt thành công');
      setShowCreateImport(false);
      loadMainData();
    } catch (err: any) {
      showToast('error', err.message || 'Không thể tạo phiếu nhập kho');
    } finally {
      setSubmitting(false);
    }
  };

  // Workflow Actions for Allocation
  const handleApproveAllocation = async (id: number, action: 'APPROVE' | 'REJECT') => {
    let reject_reason = '';
    if (action === 'REJECT') {
      const r = prompt('Nhập lý do từ chối đề nghị cấp phát (QĐ11):');
      if (!r) return;
      reject_reason = r;
    }
    try {
      const res = await apiRequest<any>(`/allocations/${id}/approve`, {
        method: 'PATCH',
        body: JSON.stringify({ action, reject_reason }),
      });
      showToast('success', res.message || 'Đã cập nhật phê duyệt cấp phát');
      setSelectedAllocation(res.data);
      loadMainData();
    } catch (err: any) {
      showToast('error', err.message);
    }
  };

  const handleConfirmHandover = async (id: number) => {
    if (
      !confirm(
        'Xác nhận xuất kho và bàn giao thiết bị/vật tư cho người nhận? Hệ thống sẽ tự động trừ tồn kho và chuyển trạng thái thiết bị sang Đang sử dụng (QĐ04, QĐ05).'
      )
    ) {
      return;
    }
    try {
      const res = await apiRequest<any>(`/allocations/${id}/handover`, {
        method: 'POST',
        body: JSON.stringify({ handover_note: 'Đã bàn giao đầy đủ theo phiếu duyệt' }),
      });
      showToast('success', 'Đã xác nhận xuất kho & bàn giao thành công');
      setSelectedAllocation(res.data);
      loadMainData();
      loadReferenceData();
    } catch (err: any) {
      showToast('error', err.message);
    }
  };

  const handleRecallEquipment = async (allocationId: number, detailId: number) => {
    const notes = prompt('Ghi chú tình trạng khi thu hồi thiết bị về kho:', 'Hoạt động tốt');
    if (notes === null) return;
    try {
      const res = await apiRequest<any>(`/allocations/${allocationId}/recall`, {
        method: 'POST',
        body: JSON.stringify({
          detail_id: detailId,
          condition_on_recall: 'GOOD',
          notes,
        }),
      });
      showToast('success', 'Đã thu hồi thiết bị về kho thành công (CP09)');
      setSelectedAllocation(res.data);
      loadReferenceData();
    } catch (err: any) {
      showToast('error', err.message);
    }
  };

  const handleCreateAllocationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        ...allocationForm,
        department_id: Number(allocationForm.department_id),
        room_id: allocationForm.room_id ? Number(allocationForm.room_id) : null,
        warehouse_id: Number(allocationForm.warehouse_id),
        receiver_id: user?.id,
        details: allocationForm.details.map((d) => ({
          item_type: d.item_type,
          supply_id: d.item_type === 'SUPPLY' && d.supply_id ? Number(d.supply_id) : null,
          equipment_id:
            d.item_type === 'EQUIPMENT' && d.equipment_id ? Number(d.equipment_id) : null,
          quantity_requested: d.item_type === 'EQUIPMENT' ? 1 : Number(d.quantity_requested),
          notes: d.notes || null,
        })),
      };

      await apiRequest('/allocations', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      showToast('success', 'Đã gửi đề nghị cấp phát thành công');
      setShowCreateAllocation(false);
      loadMainData();
    } catch (err: any) {
      showToast('error', err.message || 'Không thể gửi đề nghị cấp phát');
    } finally {
      setSubmitting(false);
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

      {/* Navigation Tabs & Actions Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div className="flex items-center gap-2">
          {canViewImport && (
            <button
              onClick={() => {
                setActiveTab('IMPORT');
                setStatusFilter('');
              }}
              className={`flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-xl transition-all ${
                activeTab === 'IMPORT'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <ArrowDownToLine className="w-4 h-4" />
              Phiếu Nhập Kho ({importReceipts.length})
            </button>
          )}
          <button
            onClick={() => {
              setActiveTab('ALLOCATION');
              setStatusFilter('');
            }}
            className={`flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-xl transition-all ${
              activeTab === 'ALLOCATION'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            <ArrowUpFromLine className="w-4 h-4" />
            Cấp phát & Bàn giao ({allocations.length})
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={loadMainData}
            className="p-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            title="Làm mới"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          {activeTab === 'IMPORT' && canCreateImport && (
            <button
              onClick={() => {
                setImportForm({
                  ...importForm,
                  warehouse_id: String(warehouses[0]?.id || ''),
                  supplier_id: String(suppliers[0]?.id || ''),
                });
                setShowCreateImport(true);
              }}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm transition"
            >
              <Plus className="w-4 h-4" />
              Lập Phiếu Nhập Kho
            </button>
          )}
          {activeTab === 'ALLOCATION' && canCreateAllocation && (
            <button
              onClick={() => {
                setAllocationForm({
                  ...allocationForm,
                  department_id: String(user?.department?.id || departments[0]?.id || ''),
                  warehouse_id: String(warehouses[0]?.id || ''),
                });
                setShowCreateAllocation(true);
              }}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm transition"
            >
              <Plus className="w-4 h-4" />
              Tạo Đề nghị Cấp phát
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              activeTab === 'IMPORT'
                ? 'Tìm theo mã phiếu nhập, số hóa đơn, hợp đồng...'
                : 'Tìm theo mã đề nghị cấp phát, lý do...'
            }
            className="w-full pl-10 pr-4 py-2 text-sm rounded-xl border border-slate-200"
          />
        </div>
        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3.5 py-2 text-sm rounded-xl border border-slate-200 bg-white"
          >
            <option value="">Tất cả trạng thái</option>
            <option value="PENDING">Chờ phê duyệt</option>
            <option value="APPROVED">Đã phê duyệt</option>
            {activeTab === 'IMPORT' ? (
              <option value="COMPLETED">Đã nhập kho & ghi sổ</option>
            ) : (
              <option value="HANDED_OVER">Đã xuất kho & bàn giao</option>
            )}
            <option value="REJECTED">Từ chối</option>
            <option value="CANCELLED">Đã hủy</option>
          </select>
        </div>
      </div>

      {/* Data Table */}
      {activeTab === 'IMPORT' ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200/80 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="px-4 py-3.5">Mã phiếu nhập</th>
                  <th className="px-4 py-3.5">Kho nhận / Nguồn nhập</th>
                  <th className="px-4 py-3.5">Chứng từ / Hóa đơn</th>
                  <th className="px-4 py-3.5 text-right">Tổng giá trị</th>
                  <th className="px-4 py-3.5">Người lập / Duyệt</th>
                  <th className="px-4 py-3.5">Trạng thái</th>
                  <th className="px-4 py-3.5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-12 text-center text-slate-400">
                      Đang tải danh sách phiếu nhập kho từ MySQL...
                    </td>
                  </tr>
                ) : importReceipts.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-12 text-center text-slate-400">
                      Chưa có phiếu nhập kho nào
                    </td>
                  </tr>
                ) : (
                  importReceipts.map((r) => {
                    const st = WORKFLOW_STATUS_MAP[r.status] || {
                      label: r.status,
                      color: 'bg-slate-100 text-slate-700',
                    };
                    return (
                      <tr key={r.id} className="hover:bg-slate-50/60">
                        <td className="px-4 py-3.5">
                          <div className="font-mono text-xs font-bold text-blue-600">
                            {r.receipt_code}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {formatDateTime(r.created_at)}
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="font-semibold text-slate-800">
                            {r.warehouse?.name || '—'}
                          </div>
                          <div className="text-xs text-slate-500">
                            NCC: {r.supplier?.name || SOURCE_TYPE_MAP[r.source_type] || r.source_type}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-600">
                          <div>HĐ: {r.invoice_number || '—'}</div>
                          <div className="text-slate-400">
                            Hợp đồng: {r.contract_number || '—'}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-right font-bold text-slate-900">
                          {formatCurrency(r.total_amount)}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-600">
                          <div>Lập: {r.creator?.full_name || '—'}</div>
                          {r.approver && (
                            <div className="text-emerald-600">
                              Duyệt: {r.approver.full_name}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${st.color}`}
                          >
                            {st.label}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <button
                            onClick={() => openImportDetail(r.id)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 text-xs font-semibold"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            Chi tiết & Xử lý
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200/80 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="px-4 py-3.5">Mã đề nghị</th>
                  <th className="px-4 py-3.5">Đơn vị / Phòng nhận</th>
                  <th className="px-4 py-3.5">Kho xuất / Lý do</th>
                  <th className="px-4 py-3.5">Người đề nghị / Nhận</th>
                  <th className="px-4 py-3.5">Ngày cần</th>
                  <th className="px-4 py-3.5">Trạng thái</th>
                  <th className="px-4 py-3.5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-12 text-center text-slate-400">
                      Đang tải danh sách cấp phát từ MySQL...
                    </td>
                  </tr>
                ) : allocations.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-12 text-center text-slate-400">
                      Chưa có đề nghị cấp phát nào
                    </td>
                  </tr>
                ) : (
                  allocations.map((a) => {
                    const st = WORKFLOW_STATUS_MAP[a.status] || {
                      label: a.status,
                      color: 'bg-slate-100 text-slate-700',
                    };
                    return (
                      <tr key={a.id} className="hover:bg-slate-50/60">
                        <td className="px-4 py-3.5">
                          <div className="font-mono text-xs font-bold text-emerald-600">
                            {a.request_code}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            Loại: {REQUEST_TYPE_MAP[a.request_type] || a.request_type}
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="font-semibold text-slate-800">
                            {a.department?.name || '—'}
                          </div>
                          <div className="text-xs text-slate-500">
                            Phòng: {a.room?.name || 'Cấp cho bộ môn'}
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="text-xs font-semibold text-slate-700">
                            {a.warehouse?.name || '—'}
                          </div>
                          <div className="text-xs text-slate-500 line-clamp-1">{a.reason}</div>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-600">
                          <div>Đề nghị: {a.requester?.full_name || '—'}</div>
                          <div className="text-slate-400">
                            Nhận: {a.receiver?.full_name || '—'}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-600">
                          {formatDate(a.needed_date)}
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${st.color}`}
                          >
                            {st.label}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <button
                            onClick={() => openAllocationDetail(a.id)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-xs font-semibold"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            Chi tiết & Bàn giao
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Chi tiết Phiếu Nhập Kho (NK03, NK06, NK07, NK08, NK09) */}
      {selectedImport && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm font-bold text-blue-600">
                    {selectedImport.receipt_code}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                      WORKFLOW_STATUS_MAP[selectedImport.status]?.color || ''
                    }`}
                  >
                    {WORKFLOW_STATUS_MAP[selectedImport.status]?.label || selectedImport.status}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-slate-900 mt-0.5">
                  Chi tiết Phiếu Nhập Kho & Chứng từ
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50"
                >
                  <Printer className="w-4 h-4" />
                  In phiếu nhập (NK09)
                </button>
                <button
                  onClick={() => setSelectedImport(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-slate-50 p-4 rounded-xl text-xs">
                <div>
                  <span className="text-slate-400 block">Kho tiếp nhận</span>
                  <span className="font-bold text-slate-800">
                    {selectedImport.warehouse?.name}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">Nhà cung cấp</span>
                  <span className="font-bold text-slate-800">
                    {selectedImport.supplier?.name || SOURCE_TYPE_MAP[selectedImport.source_type] || selectedImport.source_type}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">Số hóa đơn / Hợp đồng</span>
                  <span className="font-bold text-slate-800">
                    {selectedImport.invoice_number || '—'} / {selectedImport.contract_number || '—'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">Tổng thành tiền</span>
                  <span className="font-bold text-blue-600 text-sm">
                    {formatCurrency(selectedImport.total_amount)}
                  </span>
                </div>
              </div>

              {selectedImport.reject_reason && (
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                  <b>Lý do từ chối / hủy:</b> {selectedImport.reject_reason}
                </div>
              )}

              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                  Danh mục hàng hóa trong phiếu ({selectedImport.details?.length || 0} dòng)
                </h4>
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50 text-slate-500 uppercase">
                      <tr>
                        <th className="px-3 py-2.5 text-left">Loại</th>
                        <th className="px-3 py-2.5 text-left">Tên thiết bị / Vật tư</th>
                        <th className="px-3 py-2.5 text-left">Lô / Hạn dùng / Bảo hành</th>
                        <th className="px-3 py-2.5 text-right">SL chứng từ</th>
                        <th className="px-3 py-2.5 text-right">SL thực nhập</th>
                        <th className="px-3 py-2.5 text-right">Đơn giá</th>
                        <th className="px-3 py-2.5 text-right">Thành tiền</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(selectedImport.details || []).map((d: any) => (
                        <tr key={d.id}>
                          <td className="px-3 py-2.5">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                d.item_type === 'EQUIPMENT'
                                  ? 'bg-indigo-50 text-indigo-700'
                                  : 'bg-teal-50 text-teal-700'
                              }`}
                            >
                              {d.item_type === 'EQUIPMENT' ? 'Thiết bị' : 'Vật tư'}
                            </span>
                          </td>
                          <td className="px-3 py-2.5 font-semibold text-slate-800">
                            {d.item_name}
                            {d.brand && (
                              <span className="block text-[11px] font-normal text-slate-400">
                                {d.brand} {d.model || ''}
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-2.5 text-slate-500">
                            {d.item_type === 'SUPPLY' ? (
                              <>
                                Lô: <b>{d.lot_number || 'Tự sinh khi nhận hàng'}</b> • HSD:{' '}
                                {d.expiry_date ? formatDate(d.expiry_date) : 'Không thời hạn'}
                              </>
                            ) : (
                              <>Bảo hành: {d.warranty_months || 12} tháng</>
                            )}
                          </td>
                          <td className="px-3 py-2.5 text-right">{d.quantity_planned}</td>
                          <td className="px-3 py-2.5 text-right font-bold text-slate-900">
                            {d.quantity_actual}
                          </td>
                          <td className="px-3 py-2.5 text-right">
                            {formatCurrency(d.unit_price)}
                          </td>
                          <td className="px-3 py-2.5 text-right font-semibold text-slate-900">
                            {formatCurrency(d.total_price)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Action Footer */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100">
                <div className="text-xs text-slate-500">
                  Người lập: <b>{selectedImport.creator?.full_name}</b>
                  {selectedImport.approver && (
                    <> • Người duyệt: <b>{selectedImport.approver.full_name}</b></>
                  )}
                  {selectedImport.receiver && (
                    <> • Thủ kho nhận: <b>{selectedImport.receiver.full_name}</b></>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {['DRAFT', 'PENDING'].includes(selectedImport.status) && canApproveImport && (
                    <>
                      <button
                        onClick={() => handleApproveImport(selectedImport.id, 'REJECT')}
                        className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-red-200 bg-red-50 text-red-700 text-xs font-semibold hover:bg-red-100"
                      >
                        <XCircle className="w-4 h-4" />
                        Từ chối (NK06)
                      </button>
                      <button
                        onClick={() => handleApproveImport(selectedImport.id, 'APPROVE')}
                        className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        Phê duyệt Phiếu nhập (NK06)
                      </button>
                    </>
                  )}

                  {selectedImport.status === 'APPROVED' && canConfirmReceive && (
                    <button
                      onClick={() => handleConfirmReceive(selectedImport.id)}
                      className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 shadow-sm"
                    >
                      <PackageCheck className="w-4 h-4" />
                      Xác nhận Nhận hàng & Ghi tăng tồn kho (NK07, NK08)
                    </button>
                  )}

                  {['DRAFT', 'PENDING', 'APPROVED'].includes(selectedImport.status) &&
                    canCreateImport && (
                      <button
                        onClick={() => handleCancelImport(selectedImport.id)}
                        className="px-3 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-medium hover:bg-slate-50"
                      >
                        Hủy phiếu (NK10)
                      </button>
                    )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Chi tiết Đề nghị Cấp phát & Biên bản Bàn giao (CP02, CP03, CP07, CP09) */}
      {selectedAllocation && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm font-bold text-emerald-600">
                    {selectedAllocation.request_code}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                      WORKFLOW_STATUS_MAP[selectedAllocation.status]?.color || ''
                    }`}
                  >
                    {WORKFLOW_STATUS_MAP[selectedAllocation.status]?.label ||
                      selectedAllocation.status}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-slate-900 mt-0.5">
                  Phiếu Đề nghị Cấp phát & Biên bản Bàn giao (CP07)
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50"
                >
                  <Printer className="w-4 h-4" />
                  In biên bản (CP07)
                </button>
                <button
                  onClick={() => setSelectedAllocation(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-slate-50 p-4 rounded-xl text-xs">
                <div>
                  <span className="text-slate-400 block">Bộ môn / Đơn vị nhận</span>
                  <span className="font-bold text-slate-800">
                    {selectedAllocation.department?.name}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">Phòng học / Thực hành</span>
                  <span className="font-bold text-slate-800">
                    {selectedAllocation.room?.name || 'Cấp trực tiếp cho bộ môn'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">Kho xuất hàng</span>
                  <span className="font-bold text-slate-800">
                    {selectedAllocation.warehouse?.name}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">Người nhận bàn giao</span>
                  <span className="font-bold text-slate-800">
                    {selectedAllocation.receiver?.full_name}
                  </span>
                </div>
              </div>

              <div className="text-xs text-slate-700 bg-blue-50/60 border border-blue-100 rounded-xl p-3.5">
                <b>Mục đích sử dụng / Lý do đề nghị:</b> {selectedAllocation.reason}
              </div>

              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                  Chi tiết thiết bị / vật tư cấp phát
                </h4>
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50 text-slate-500 uppercase">
                      <tr>
                        <th className="px-3 py-2.5 text-left">Loại</th>
                        <th className="px-3 py-2.5 text-left">Thiết bị / Vật tư</th>
                        <th className="px-3 py-2.5 text-right">SL Đề nghị</th>
                        <th className="px-3 py-2.5 text-right">SL Duyệt</th>
                        <th className="px-3 py-2.5 text-right">SL Đã xuất</th>
                        <th className="px-3 py-2.5 text-right">Thu hồi (CP09)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(selectedAllocation.details || []).map((d: any) => (
                        <tr key={d.id}>
                          <td className="px-3 py-2.5">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                d.item_type === 'EQUIPMENT'
                                  ? 'bg-indigo-50 text-indigo-700'
                                  : 'bg-teal-50 text-teal-700'
                              }`}
                            >
                              {d.item_type === 'EQUIPMENT' ? 'Thiết bị' : 'Vật tư'}
                            </span>
                          </td>
                          <td className="px-3 py-2.5 font-semibold text-slate-800">
                            {d.equipment
                              ? `${d.equipment.name} (${d.equipment.equipment_code})`
                              : `${d.supply?.name || 'Vật tư'} (${d.supply?.supply_code || ''})`}
                          </td>
                          <td className="px-3 py-2.5 text-right">{d.quantity_requested}</td>
                          <td className="px-3 py-2.5 text-right font-semibold">
                            {d.quantity_approved}
                          </td>
                          <td className="px-3 py-2.5 text-right font-bold text-emerald-700">
                            {d.quantity_issued}
                          </td>
                          <td className="px-3 py-2.5 text-right">
                            {d.item_type === 'EQUIPMENT' &&
                              selectedAllocation.status === 'HANDED_OVER' && (
                                <>
                                  {d.is_recalled ? (
                                    <span className="text-[11px] text-slate-400">
                                      Đã thu hồi về kho
                                    </span>
                                  ) : (
                                    canHandoverAllocation && (
                                      <button
                                        onClick={() =>
                                          handleRecallEquipment(selectedAllocation.id, d.id)
                                        }
                                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100 font-semibold"
                                      >
                                        <RotateCcw className="w-3 h-3" />
                                        Thu hồi về kho
                                      </button>
                                    )
                                  )}
                                </>
                              )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100">
                <div className="text-xs text-slate-500">
                  Người đề nghị: <b>{selectedAllocation.requester?.full_name}</b>
                  {selectedAllocation.approver && (
                    <> • Người duyệt: <b>{selectedAllocation.approver.full_name}</b></>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {selectedAllocation.status === 'PENDING' && canApproveAllocation && (
                    <>
                      <button
                        onClick={() => handleApproveAllocation(selectedAllocation.id, 'REJECT')}
                        className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-red-200 bg-red-50 text-red-700 text-xs font-semibold hover:bg-red-100"
                      >
                        <XCircle className="w-4 h-4" />
                        Từ chối (CP02)
                      </button>
                      <button
                        onClick={() => handleApproveAllocation(selectedAllocation.id, 'APPROVE')}
                        className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        Phê duyệt Cấp phát (CP02)
                      </button>
                    </>
                  )}

                  {selectedAllocation.status === 'APPROVED' && canHandoverAllocation && (
                    <button
                      onClick={() => handleConfirmHandover(selectedAllocation.id)}
                      className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 shadow-sm"
                    >
                      <PackageCheck className="w-4 h-4" />
                      Xuất kho & Xác nhận Bàn giao (CP03, CP06)
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Lập Phiếu Nhập Kho (NK01, NK02) */}
      {showCreateImport && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <div>
                <span className="text-xs font-bold uppercase text-blue-600">NK01 – NK05</span>
                <h3 className="text-lg font-bold text-slate-900">
                  Lập Phiếu Nhập Kho Thiết bị / Vật tư mới
                </h3>
              </div>
              <button
                onClick={() => setShowCreateImport(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateImportSubmit} className="p-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Kho tiếp nhận *
                  </label>
                  <select
                    required
                    value={importForm.warehouse_id}
                    onChange={(e) =>
                      setImportForm({ ...importForm, warehouse_id: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                  >
                    <option value="">-- Chọn kho nhập --</option>
                    {warehouses.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nhà cung cấp (DM04)
                  </label>
                  <select
                    value={importForm.supplier_id}
                    onChange={(e) =>
                      setImportForm({ ...importForm, supplier_id: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                  >
                    <option value="">-- Chọn nhà cung cấp --</option>
                    {suppliers.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nguồn hình thành (NK05)
                  </label>
                  <select
                    value={importForm.source_type}
                    onChange={(e) =>
                      setImportForm({ ...importForm, source_type: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                  >
                    <option value="PURCHASE">Mua sắm mới theo dự toán</option>
                    <option value="ALLOCATED">Cấp trên cấp phát (Sở GD&ĐT)</option>
                    <option value="SPONSORED">Tài trợ / Biếu tặng</option>
                    <option value="RETURNED">Thu hồi nhập lại kho</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Số hóa đơn GTGT (NK04)
                  </label>
                  <input
                    type="text"
                    value={importForm.invoice_number}
                    onChange={(e) =>
                      setImportForm({ ...importForm, invoice_number: e.target.value })
                    }
                    placeholder="VD: HD-2025-0089"
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Số hợp đồng / Quyết định
                  </label>
                  <input
                    type="text"
                    value={importForm.contract_number}
                    onChange={(e) =>
                      setImportForm({ ...importForm, contract_number: e.target.value })
                    }
                    placeholder="VD: HĐMS-09/2025"
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Ngày chứng từ
                  </label>
                  <input
                    type="date"
                    value={importForm.invoice_date}
                    onChange={(e) =>
                      setImportForm({ ...importForm, invoice_date: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                  />
                </div>
              </div>

              {/* Lines */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-600">
                    Chi tiết mặt hàng nhập kho
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setImportForm({
                        ...importForm,
                        details: [
                          ...importForm.details,
                          {
                            item_type: 'SUPPLY',
                            supply_id: '',
                            equipment_category_id: '',
                            item_name: '',
                            unit_id: String(units[0]?.id || 1),
                            quantity_planned: 1,
                            unit_price: 100000,
                            lot_number: '',
                            expiry_date: '',
                            brand: '',
                            model: '',
                            warranty_months: 12,
                          },
                        ],
                      })
                    }
                    className="text-xs font-semibold text-blue-600 hover:underline flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Thêm dòng hàng
                  </button>
                </div>

                {importForm.details.map((line, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 grid grid-cols-1 sm:grid-cols-6 gap-3 items-end"
                  >
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Phân loại
                      </label>
                      <select
                        value={line.item_type}
                        onChange={(e) => {
                          const next = [...importForm.details];
                          next[idx].item_type = e.target.value;
                          setImportForm({ ...importForm, details: next });
                        }}
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white"
                      >
                        <option value="SUPPLY">Vật tư tiêu hao</option>
                        <option value="EQUIPMENT">Thiết bị định danh</option>
                      </select>
                    </div>

                    {line.item_type === 'SUPPLY' ? (
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Chọn vật tư *
                        </label>
                        <select
                          required
                          value={line.supply_id}
                          onChange={(e) => {
                            const sup = supplies.find((s) => s.id === Number(e.target.value));
                            const next = [...importForm.details];
                            next[idx].supply_id = e.target.value;
                            next[idx].item_name = sup?.name || '';
                            next[idx].unit_id = String(sup?.unit_id || units[0]?.id || 1);
                            next[idx].unit_price = Number(sup?.reference_price || 50000);
                            setImportForm({ ...importForm, details: next });
                          }}
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white"
                        >
                          <option value="">-- Chọn vật tư --</option>
                          {supplies.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name} ({s.supply_code})
                            </option>
                          ))}
                        </select>
                      </div>
                    ) : (
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Tên thiết bị nhập mới *
                        </label>
                        <input
                          type="text"
                          required
                          value={line.item_name}
                          onChange={(e) => {
                            const next = [...importForm.details];
                            next[idx].item_name = e.target.value;
                            next[idx].equipment_category_id = String(eqCategories[0]?.id || 1);
                            next[idx].unit_id = String(units[0]?.id || 1);
                            setImportForm({ ...importForm, details: next });
                          }}
                          placeholder="VD: Máy chiếu Sony VPL-EX455"
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white"
                        />
                      </div>
                    )}

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Số lượng *
                      </label>
                      <input
                        type="number"
                        min={1}
                        required
                        value={line.quantity_planned}
                        onChange={(e) => {
                          const next = [...importForm.details];
                          next[idx].quantity_planned = Number(e.target.value);
                          setImportForm({ ...importForm, details: next });
                        }}
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Đơn giá (VNĐ) *
                      </label>
                      <input
                        type="number"
                        min={0}
                        required
                        value={line.unit_price}
                        onChange={(e) => {
                          const next = [...importForm.details];
                          next[idx].unit_price = Number(e.target.value);
                          setImportForm({ ...importForm, details: next });
                        }}
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white"
                      />
                    </div>

                    <div className="flex items-center justify-end gap-2">
                      {importForm.details.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setImportForm({
                              ...importForm,
                              details: importForm.details.filter((_, i) => i !== idx),
                            })
                          }
                          className="p-1.5 rounded-lg text-red-500 hover:bg-red-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    <div className="sm:col-span-6 grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-200/70">
                      {line.item_type === 'SUPPLY' ? (
                        <>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                              Số lô (tùy chọn)
                            </label>
                            <input
                              type="text"
                              value={line.lot_number || ''}
                              onChange={(e) => {
                                const next = [...importForm.details];
                                next[idx].lot_number = e.target.value;
                                setImportForm({ ...importForm, details: next });
                              }}
                              placeholder="Để trống để hệ thống tự sinh"
                              className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                              Ngày sản xuất
                            </label>
                            <input
                              type="date"
                              value={(line as any).manufacturing_date || ''}
                              onChange={(e) => {
                                const next: any[] = [...importForm.details];
                                next[idx].manufacturing_date = e.target.value;
                                setImportForm({ ...importForm, details: next });
                              }}
                              className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                              Hạn sử dụng
                            </label>
                            <input
                              type="date"
                              value={line.expiry_date || ''}
                              onChange={(e) => {
                                const next = [...importForm.details];
                                next[idx].expiry_date = e.target.value;
                                setImportForm({ ...importForm, details: next });
                              }}
                              className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white"
                            />
                          </div>
                        </>
                      ) : (
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Bảo hành (tháng)
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={line.warranty_months}
                            onChange={(e) => {
                              const next = [...importForm.details];
                              next[idx].warranty_months = Number(e.target.value);
                              setImportForm({ ...importForm, details: next });
                            }}
                            className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowCreateImport(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-sm font-medium"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
                >
                  {submitting ? 'Đang gửi...' : 'Lưu & Trình duyệt Phiếu nhập'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Tạo Đề nghị Cấp phát (CP01, CP04, CP05) */}
      {showCreateAllocation && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <div>
                <span className="text-xs font-bold uppercase text-emerald-600">CP01 – CP05</span>
                <h3 className="text-lg font-bold text-slate-900">
                  Tạo Đề nghị Cấp phát Thiết bị / Vật tư tiêu hao
                </h3>
              </div>
              <button
                onClick={() => setShowCreateAllocation(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateAllocationSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Bộ môn / Đơn vị nhận *
                  </label>
                  <select
                    required
                    value={allocationForm.department_id}
                    onChange={(e) =>
                      setAllocationForm({ ...allocationForm, department_id: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                  >
                    <option value="">-- Chọn bộ môn --</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Phòng sử dụng (CP04)
                  </label>
                  <select
                    value={allocationForm.room_id}
                    onChange={(e) =>
                      setAllocationForm({ ...allocationForm, room_id: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                  >
                    <option value="">-- Cấp chung cho Bộ môn --</option>
                    {rooms.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name} ({r.building})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Kho xuất *
                  </label>
                  <select
                    required
                    value={allocationForm.warehouse_id}
                    onChange={(e) =>
                      setAllocationForm({ ...allocationForm, warehouse_id: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                  >
                    <option value="">-- Chọn kho --</option>
                    {warehouses.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Lý do / Mục đích sử dụng *
                </label>
                <input
                  type="text"
                  required
                  value={allocationForm.reason}
                  onChange={(e) =>
                    setAllocationForm({ ...allocationForm, reason: e.target.value })
                  }
                  placeholder="VD: Cấp vật tư thực hành Hóa học lớp 11 học kỳ I..."
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                />
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-600">
                    Danh mục đề nghị cấp phát
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setAllocationForm({
                        ...allocationForm,
                        details: [
                          ...allocationForm.details,
                          {
                            item_type: 'SUPPLY',
                            supply_id: '',
                            equipment_id: '',
                            quantity_requested: 1,
                            notes: '',
                          },
                        ],
                      })
                    }
                    className="text-xs font-semibold text-emerald-600 hover:underline flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Thêm dòng
                  </button>
                </div>

                {allocationForm.details.map((line, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end"
                  >
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Loại
                      </label>
                      <select
                        value={line.item_type}
                        onChange={(e) => {
                          const next = [...allocationForm.details];
                          next[idx].item_type = e.target.value;
                          setAllocationForm({ ...allocationForm, details: next });
                        }}
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white"
                      >
                        <option value="SUPPLY">Vật tư tiêu hao (CP05)</option>
                        <option value="EQUIPMENT">Thiết bị sẵn sàng (CP04)</option>
                      </select>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Chọn mặt hàng *
                      </label>
                      {line.item_type === 'SUPPLY' ? (
                        <select
                          required
                          value={line.supply_id}
                          onChange={(e) => {
                            const next = [...allocationForm.details];
                            next[idx].supply_id = e.target.value;
                            setAllocationForm({ ...allocationForm, details: next });
                          }}
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white"
                        >
                          <option value="">-- Chọn vật tư --</option>
                          {supplies.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name} ({s.supply_code})
                            </option>
                          ))}
                        </select>
                      ) : (
                        <select
                          required
                          value={line.equipment_id}
                          onChange={(e) => {
                            const next = [...allocationForm.details];
                            next[idx].equipment_id = e.target.value;
                            setAllocationForm({ ...allocationForm, details: next });
                          }}
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white"
                        >
                          <option value="">-- Chọn thiết bị sẵn sàng trong kho --</option>
                          {availableEquipments.map((eq) => (
                            <option key={eq.id} value={eq.id}>
                              {eq.name} ({eq.equipment_code})
                            </option>
                          ))}
                        </select>
                      )}
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Số lượng
                      </label>
                      <input
                        type="number"
                        min={1}
                        disabled={line.item_type === 'EQUIPMENT'}
                        value={line.item_type === 'EQUIPMENT' ? 1 : line.quantity_requested}
                        onChange={(e) => {
                          const next = [...allocationForm.details];
                          next[idx].quantity_requested = Number(e.target.value);
                          setAllocationForm({ ...allocationForm, details: next });
                        }}
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white"
                      />
                    </div>

                    <div className="flex justify-end">
                      {allocationForm.details.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setAllocationForm({
                              ...allocationForm,
                              details: allocationForm.details.filter((_, i) => i !== idx),
                            })
                          }
                          className="p-1.5 rounded-lg text-red-500 hover:bg-red-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowCreateAllocation(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-sm font-medium"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold"
                >
                  {submitting ? 'Đang gửi...' : 'Gửi Đề nghị Cấp phát'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

