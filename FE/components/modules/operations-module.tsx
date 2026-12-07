'use client';

import { QrScannerButton } from '@/components/qr-scanner-button';
import React, { useState, useEffect, useCallback } from 'react';
import {
  Repeat,
  ArrowLeftRight,
  Wrench,
  ClipboardCheck,
  ArchiveX,
  Plus,
  Search,
  Eye,
  CheckCircle2,
  XCircle,
  PackageCheck,
  RotateCcw,
  CalendarClock,
  RefreshCw,
  QrCode,
  Printer,
  X,
  AlertTriangle,
} from 'lucide-react';
import {
  apiRequest,
  formatCurrency,
  formatDate,
  formatDateTime,
  EQUIPMENT_STATUS_MAP,
  WORKFLOW_STATUS_MAP,
  CONDITION_STATUS_MAP,
} from '@/lib/api';
import { useAuth } from '@/lib/auth-context';

export type OperationMode = 'muon-tra' | 'dieu-chuyen' | 'sua-chua' | 'kiem-ke' | 'thanh-ly';

const SCOPE_TYPE_MAP: Record<string, string> = {
  ALL: 'Toàn trường',
  WAREHOUSE: 'Theo Kho lưu trữ',
  DEPARTMENT: 'Theo Bộ môn / Phòng ban',
  ROOM: 'Theo Phòng học / Thực hành',
};

const DISPOSAL_METHOD_MAP: Record<string, string> = {
  SALE: 'Bán thanh lý phế liệu',
  DESTRUCTION: 'Tiêu hủy theo quy định',
  DONATION: 'Điều chuyển / Biếu tặng',
  OTHER: 'Hình thức khác',
};

const REPAIR_TYPE_MAP: Record<string, string> = {
  REPAIR: 'Báo hỏng / Sửa chữa',
  MAINTENANCE: 'Bảo trì định kỳ',
};

const PRIORITY_MAP: Record<string, string> = {
  URGENT: 'Khẩn cấp',
  HIGH: 'Cao',
  MEDIUM: 'Trung bình',
  LOW: 'Thấp',
};

const DISCREPANCY_MAP: Record<string, string> = {
  MATCH: 'Khớp sổ sách',
  SHORTAGE: 'Thiếu hụt',
  SURPLUS: 'Thừa thực tế',
  DAMAGED: 'Phát hiện hỏng',
};

export function OperationsModule({ mode }: { mode: OperationMode }) {
  const { user, hasRole, hasPermission } = useAuth();
  const isStaffOrAdmin = hasRole(['ADMIN', 'WAREHOUSE_STAFF']) || hasPermission(
    mode === 'muon-tra'
      ? 'BORROW_MANAGE'
      : mode === 'dieu-chuyen'
      ? 'TRANSFER_MANAGE'
      : mode === 'sua-chua'
      ? 'REPAIR_MANAGE'
      : mode === 'kiem-ke'
      ? 'INVENTORY_CHECK_MANAGE'
      : 'DISPOSAL_MANAGE'
  );
  const isApprover = hasRole(['ADMIN', 'PRINCIPAL']) || hasPermission('BORROW_MANAGE');
  const isPrincipalOrAdmin = hasRole(['ADMIN', 'PRINCIPAL']) || hasPermission(
    mode === 'dieu-chuyen'
      ? 'TRANSFER_APPROVE'
      : mode === 'kiem-ke'
      ? 'INVENTORY_CHECK_APPROVE'
      : mode === 'thanh-ly'
      ? 'DISPOSAL_APPROVE'
      : 'BORROW_MANAGE'
  );

  // Phân quyền quyền tạo mới theo bảng đặc tả ma trận phân quyền động từ DB
  const canCreate = (() => {
    switch (mode) {
      case 'muon-tra':
        return hasPermission('BORROW_REQUEST', 'BORROW_MANAGE');
      case 'sua-chua':
        return hasPermission('REPAIR_REPORT', 'REPAIR_MANAGE');
      case 'dieu-chuyen':
        return hasPermission('TRANSFER_MANAGE');
      case 'kiem-ke':
        return hasPermission('INVENTORY_CHECK_MANAGE');
      case 'thanh-ly':
        return hasPermission('DISPOSAL_MANAGE');
      default:
        return false;
    }
  })();

  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Reference lists
  const [equipments, setEquipments] = useState<any[]>([]);
  const [rooms, setRooms] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [warehouses, setWarehouses] = useState<any[]>([]);

  // Detail & Create Modal states
  const [selectedItem, setSelectedItem] = useState<any | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Forms per mode
  const [borrowForm, setBorrowForm] = useState({
    equipment_ids: [] as number[],
    room_id: '',
    purpose: '',
    borrow_date: new Date().toISOString().slice(0, 16),
    expected_return_date: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 16),
    accessories_note: 'Đầy đủ dây nguồn, cáp HDMI và điều khiển',
  });
  const [availabilityMessage, setAvailabilityMessage] = useState<string | null>(null);

  const [transferForm, setTransferForm] = useState({
    equipment_id: '',
    from_room_id: '',
    to_room_id: '',
    to_department_id: '',
    reason: '',
    notes: '',
  });

  const [repairForm, setRepairForm] = useState({
    request_type: 'REPAIR',
    equipment_id: '',
    fault_category: 'HARDWARE',
    priority: 'HIGH',
    issue_description: '',
    vendor_name: '',
    labor_cost: 0,
    parts_cost: 0,
    service_cost: 0,
  });

  const [checkForm, setCheckForm] = useState({
    title: '',
    scope_type: 'ALL',
    warehouse_id: '',
    department_id: '',
    room_id: '',
    check_date: new Date().toISOString().slice(0, 10),
    committee_members: 'Ban Giám hiệu, Thủ kho Thiết bị, Kế toán, Trưởng bộ môn',
    summary_note: '',
  });
  const [qrScanCode, setQrScanCode] = useState('');

  const [disposalForm, setDisposalForm] = useState({
    title: '',
    disposal_method: 'SALE',
    decision_number: '',
    decision_date: new Date().toISOString().slice(0, 10),
    council_members: 'Hiệu trưởng (Chủ tịch HĐ), Kế toán trưởng, Cán bộ thiết bị',
    equipment_id: '',
    reason: 'Hư hỏng nặng không thể khắc phục, đã hết thời gian khấu hao',
    recovered_amount: 250000,
  });

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  const loadReferences = useCallback(async () => {
    try {
      const [eqRes, roomRes, deptRes, whRes] = await Promise.all([
        apiRequest<any[]>('/equipments?limit=100'),
        apiRequest<any[]>('/categories/rooms?limit=100'),
        apiRequest<any[]>('/categories/departments?limit=100'),
        apiRequest<any[]>('/categories/warehouses?limit=100'),
      ]);
      setEquipments(eqRes.data || []);
      setRooms(roomRes.data || []);
      setDepartments(deptRes.data || []);
      setWarehouses(whRes.data || []);
    } catch {
      // Ignore
    }
  }, []);

  const endpointMap: Record<OperationMode, string> = {
    'muon-tra': '/borrows',
    'dieu-chuyen': '/transfers',
    'sua-chua': '/repairs',
    'kiem-ke': '/inventory-checks',
    'thanh-ly': '/disposals',
  };

  const loadItems = useCallback(async () => {
    setLoading(true);
    try {
      const query = new URLSearchParams({ limit: '50' });
      if (search.trim()) query.set('search', search.trim());
      if (statusFilter) query.set('status', statusFilter);

      const res = await apiRequest<any[]>(`${endpointMap[mode]}?${query.toString()}`);
      setItems(res.data || []);
    } catch (err: any) {
      showToast('error', err.message || 'Lỗi tải dữ liệu');
    } finally {
      setLoading(false);
    }
  }, [mode, search, statusFilter]);

  useEffect(() => {
    loadReferences();
  }, [loadReferences]);

  // Chỉ reset bộ lọc khi đổi sang module khác
  useEffect(() => {
    setSelectedItem(null);
    setShowCreateModal(false);
    setSearch('');
    setStatusFilter('');
  }, [mode]);

  // Tải lại danh sách khi đổi module / từ khóa (chờ 300ms) / trạng thái
  useEffect(() => {
    const t = setTimeout(() => {
      loadItems();
    }, 300);
    return () => clearTimeout(t);
  }, [loadItems]);

  const openDetail = async (id: number) => {
    try {
      const res = await apiRequest<any>(`${endpointMap[mode]}/${id}`);
      setSelectedItem(res.data);
    } catch (err: any) {
      showToast('error', err.message);
    }
  };

  // ==================== BORROW ACTIONS (MT01 - MT12) ====================
  const handleCheckAvailability = async () => {
    if (borrowForm.equipment_ids.length === 0) {
      showToast('error', 'Vui lòng chọn ít nhất 1 thiết bị để kiểm tra lịch');
      return;
    }
    try {
      const res = await apiRequest<any>('/borrows/check-availability', {
        method: 'POST',
        body: JSON.stringify({
          equipment_ids: borrowForm.equipment_ids,
          borrow_date: borrowForm.borrow_date,
          expected_return_date: borrowForm.expected_return_date,
        }),
      });
      if (res.data?.isAvailable) {
        setAvailabilityMessage('✅ Tất cả thiết bị đã chọn đều khả dụng trong khung giờ này (QĐ06, QĐ07).');
      } else {
        setAvailabilityMessage(
          `⚠️ Phát hiện trùng lịch hoặc không khả dụng: ${(res.data?.conflicts || [])
            .map((c: any) => `${c.equipment_code} (${c.reason})`)
            .join('; ')}`
        );
      }
    } catch (err: any) {
      setAvailabilityMessage(`❌ ${err.message}`);
    }
  };

  const handleCreateBorrow = async (e: React.FormEvent) => {
    e.preventDefault();
    if (borrowForm.equipment_ids.length === 0) {
      showToast('error', 'Vui lòng chọn ít nhất 1 thiết bị cần mượn (MT02)');
      return;
    }
    setSubmitting(true);
    try {
      await apiRequest('/borrows', {
        method: 'POST',
        body: JSON.stringify({
          ...borrowForm,
          room_id: borrowForm.room_id ? Number(borrowForm.room_id) : null,
        }),
      });
      showToast('success', 'Đã tạo phiếu đăng ký mượn thiết bị thành công');
      setShowCreateModal(false);
      loadItems();
    } catch (err: any) {
      showToast('error', err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleBorrowAction = async (
    id: number,
    actionType: 'APPROVE' | 'REJECT' | 'HANDOVER' | 'RETURN' | 'EXTEND' | 'CANCEL'
  ) => {
    try {
      if (actionType === 'APPROVE' || actionType === 'REJECT') {
        let reject_reason = '';
        if (actionType === 'REJECT') {
          const r = prompt('Lý do từ chối yêu cầu mượn (QĐ11):');
          if (!r) return;
          reject_reason = r;
        }
        const res = await apiRequest<any>(`/borrows/${id}/approve`, {
          method: 'PATCH',
          body: JSON.stringify({ action: actionType, reject_reason }),
        });
        showToast('success', res.message || 'Đã cập nhật phê duyệt phiếu mượn');
        setSelectedItem(res.data);
      } else if (actionType === 'HANDOVER') {
        const res = await apiRequest<any>(`/borrows/${id}/handover`, {
          method: 'POST',
          body: JSON.stringify({ accessories_note: 'Đã kiểm tra đủ phụ kiện khi bàn giao' }),
        });
        showToast('success', 'Đã xác nhận bàn giao thiết bị cho người mượn (MT06)');
        setSelectedItem(res.data);
      } else if (actionType === 'RETURN') {
        const isDamaged = confirm(
          'Thiết bị hoàn trả có bị hư hỏng/thiếu phụ kiện không? (Nhấn OK nếu CÓ HƯ HỎNG để hệ thống tự lập phiếu sửa chữa MT08, nhấn Cancel nếu TỐT)'
        );
        let damageNote = '';
        if (isDamaged) {
          damageNote = prompt('Mô tả tình trạng hư hỏng phát sinh khi trả:') || 'Phát sinh lỗi khi mượn';
        }
        const itemsPayload = (selectedItem?.details || []).map((d: any) => ({
          detail_id: d.id,
          equipment_id: d.equipment_id,
          condition_after: isDamaged ? 'BROKEN' : 'GOOD',
          is_damaged_or_lost: isDamaged,
          damage_note: isDamaged ? damageNote : null,
        }));
        const res = await apiRequest<any>(`/borrows/${id}/return`, {
          method: 'POST',
          body: JSON.stringify({
            return_note: isDamaged ? `Ghi nhận hỏng: ${damageNote}` : 'Hoàn trả nguyên vẹn, hoạt động tốt',
            items: itemsPayload,
          }),
        });
        showToast(
          'success',
          isDamaged
            ? 'Đã nhận trả & tự động lập phiếu yêu cầu sửa chữa (MT08)'
            : 'Đã xác nhận hoàn trả thiết bị về kho (MT07)'
        );
        setSelectedItem(res.data);
      } else if (actionType === 'EXTEND') {
        const newDate = prompt(
          'Nhập hạn trả mới xin gia hạn (YYYY-MM-DD HH:mm):',
          new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 16).replace('T', ' ')
        );
        if (!newDate) return;
        const res = await apiRequest<any>(`/borrows/${id}/extension`, {
          method: 'PATCH',
          body: JSON.stringify({
            extension_requested_date: newDate,
            extension_reason: 'Cần sử dụng thêm cho tiết dạy thực hành bổ sung',
          }),
        });
        showToast('success', 'Đã gửi yêu cầu gia hạn mượn (MT10)');
        setSelectedItem(res.data);
      } else if (actionType === 'CANCEL') {
        const res = await apiRequest<any>(`/borrows/${id}/cancel`, {
          method: 'PATCH',
        });
        showToast('success', 'Đã hủy phiếu mượn (MT11)');
        setSelectedItem(res.data);
      }
      loadItems();
      loadReferences();
    } catch (err: any) {
      showToast('error', err.message);
    }
  };

  // ==================== TRANSFER ACTIONS (DC01 - DC09) ====================
  const handleCreateTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const eq = equipments.find((x) => x.id === Number(transferForm.equipment_id));
      await apiRequest('/transfers', {
        method: 'POST',
        body: JSON.stringify({
          from_warehouse_id: eq?.warehouse_id || null,
          from_room_id: eq?.room_id || (transferForm.from_room_id ? Number(transferForm.from_room_id) : null),
          from_department_id: eq?.department_id || null,
          to_room_id: transferForm.to_room_id ? Number(transferForm.to_room_id) : null,
          to_department_id: transferForm.to_department_id ? Number(transferForm.to_department_id) : null,
          transfer_date: new Date().toISOString().slice(0, 10),
          reason: transferForm.reason,
          notes: transferForm.notes,
          details: [
            {
              equipment_id: Number(transferForm.equipment_id),
              condition_before: eq?.condition_status || 'GOOD',
              condition_after: eq?.condition_status || 'GOOD',
            },
          ],
        }),
      });
      showToast('success', 'Đã lập phiếu điều chuyển thiết bị thành công (DC01)');
      setShowCreateModal(false);
      loadItems();
    } catch (err: any) {
      showToast('error', err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleTransferAction = async (id: number, action: 'APPROVE' | 'REJECT' | 'COMPLETE') => {
    try {
      if (action === 'APPROVE' || action === 'REJECT') {
        let reject_reason = '';
        if (action === 'REJECT') {
          const r = prompt('Lý do từ chối phiếu điều chuyển:');
          if (!r) return;
          reject_reason = r;
        }
        const res = await apiRequest<any>(`/transfers/${id}/approve`, {
          method: 'PATCH',
          body: JSON.stringify({ action, reject_reason }),
        });
        showToast('success', res.message || 'Đã cập nhật duyệt điều chuyển (DC05)');
        setSelectedItem(res.data);
      } else {
        const res = await apiRequest<any>(`/transfers/${id}/complete`, {
          method: 'POST',
          body: JSON.stringify({ notes: 'Đã bàn giao và cập nhật vị trí mới (DC06, DC07)' }),
        });
        showToast('success', 'Đã hoàn tất bàn giao điều chuyển & cập nhật vị trí thiết bị');
        setSelectedItem(res.data);
      }
      loadItems();
      loadReferences();
    } catch (err: any) {
      showToast('error', err.message);
    }
  };

  // ==================== REPAIR ACTIONS (SC01 - SC11) ====================
  const handleCreateRepair = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiRequest('/repairs', {
        method: 'POST',
        body: JSON.stringify({
          ...repairForm,
          equipment_id: Number(repairForm.equipment_id),
          labor_cost: Number(repairForm.labor_cost),
          parts_cost: Number(repairForm.parts_cost),
          service_cost: Number(repairForm.service_cost),
        }),
      });
      showToast('success', 'Đã tạo phiếu báo hỏng / bảo trì thành công (SC01)');
      setShowCreateModal(false);
      loadItems();
      loadReferences();
    } catch (err: any) {
      showToast('error', err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRepairUpdateProgress = async (id: number) => {
    const solution = prompt(
      'Nhập phương án xử lý / linh kiện thay thế (SC05):',
      selectedItem?.solution_description || 'Thay thế linh kiện và vệ sinh bảo dưỡng'
    );
    if (solution === null) return;
    const costStr = prompt('Tổng chi phí dịch vụ/linh kiện (VNĐ) (SC06):', String(selectedItem?.total_cost || 450000));
    try {
      const res = await apiRequest<any>(`/repairs/${id}/progress`, {
        method: 'PUT',
        body: JSON.stringify({
          status: 'IN_PROGRESS',
          solution_description: solution,
          service_cost: Number(costStr || 0),
        }),
      });
      showToast('success', 'Đã cập nhật tiến độ & chi phí sửa chữa (SC05, SC06)');
      setSelectedItem(res.data);
      loadItems();
    } catch (err: any) {
      showToast('error', err.message);
    }
  };

  const handleRepairAcceptance = async (id: number, finalStatus: 'COMPLETED' | 'UNREPAIRABLE') => {
    try {
      const res = await apiRequest<any>(`/repairs/${id}/accept`, {
        method: 'POST',
        body: JSON.stringify({
          status: finalStatus,
          condition_after_repair: finalStatus === 'COMPLETED' ? 'GOOD' : 'BROKEN',
          acceptance_note:
            finalStatus === 'COMPLETED'
              ? 'Nghiệm thu thiết bị hoạt động ổn định, đưa lại vào sử dụng'
              : 'Hư hỏng nặng không thể sửa chữa, đề nghị đưa vào danh sách thanh lý',
        }),
      });
      showToast('success', 'Đã nghiệm thu kết quả sửa chữa & đồng bộ trạng thái thiết bị (SC07)');
      setSelectedItem(res.data);
      loadItems();
      loadReferences();
    } catch (err: any) {
      showToast('error', err.message);
    }
  };

  // ==================== INVENTORY CHECK ACTIONS (KK01 - KK11) ====================
  const handleCreateInventoryCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiRequest('/inventory-checks', {
        method: 'POST',
        body: JSON.stringify({
          ...checkForm,
          warehouse_id: checkForm.warehouse_id ? Number(checkForm.warehouse_id) : null,
          department_id: checkForm.department_id ? Number(checkForm.department_id) : null,
          room_id: checkForm.room_id ? Number(checkForm.room_id) : null,
        }),
      });
      showToast('success', 'Đã khởi tạo đợt kiểm kê và tự động chụp số liệu sổ sách (KK01–KK03)');
      setShowCreateModal(false);
      loadItems();
    } catch (err: any) {
      showToast('error', err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRecordSingleCheckDetail = async (
    checkId: number,
    detail: any,
    actualQty: number,
    actualStatus: string
  ) => {
    try {
      const res = await apiRequest<any>(`/inventory-checks/${checkId}/record-results`, {
        method: 'PUT',
        body: JSON.stringify({
          items: [
            {
              detail_id: detail.id,
              actual_quantity: actualQty,
              actual_status: actualStatus,
            },
          ],
        }),
      });
      showToast('success', 'Đã cập nhật kết quả kiểm đếm thực tế & đối chiếu chênh lệch (KK04, KK06)');
      setSelectedItem(res.data);
    } catch (err: any) {
      showToast('error', err.message);
    }
  };

  const handleScanQrInCheck = async (checkId: number, codeOverride?: string) => {
    const code = (codeOverride ?? qrScanCode).trim();
    if (!code) return;
    try {
      const res = await apiRequest<any>(`/inventory-checks/${checkId}/record-results`, {
        method: 'PUT',
        body: JSON.stringify({
          items: [
            {
              qr_or_code: code,
              actual_quantity: 1,
              actual_status: 'GOOD',
              note: 'Đã quét mã QR xác nhận khớp tại hiện trường (KK05)',
            },
          ],
        }),
      });
      showToast('success', `Đã quét xác nhận mã ${code} thành công (KK05)`);
      setQrScanCode('');
      setSelectedItem(res.data);
    } catch (err: any) {
      showToast('error', err.message);
    }
  };

  const handleApproveInventoryCheck = async (checkId: number) => {
    if (
      !confirm(
        'Phê duyệt biên bản kiểm kê này? Hệ thống sẽ tự động điều chỉnh tồn kho chênh lệch và cập nhật tình trạng thiết bị theo kết quả thực tế (KK09, KK10, QĐ09).'
      )
    ) {
      return;
    }
    try {
      const res = await apiRequest<any>(`/inventory-checks/${checkId}/approve`, {
        method: 'PATCH',
        body: JSON.stringify({
          action: 'APPROVE',
          explanation_note: 'Đã thẩm định và phê duyệt biên bản kiểm kê',
        }),
      });
      showToast('success', 'Đã phê duyệt biên bản kiểm kê & đồng bộ tồn kho thành công');
      setSelectedItem(res.data);
      loadItems();
      loadReferences();
    } catch (err: any) {
      showToast('error', err.message);
    }
  };

  // ==================== DISPOSAL ACTIONS (TL01 - TL08) ====================
  const handleCreateDisposal = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiRequest('/disposals', {
        method: 'POST',
        body: JSON.stringify({
          title: disposalForm.title,
          disposal_method: disposalForm.disposal_method,
          decision_number: disposalForm.decision_number,
          decision_date: disposalForm.decision_date,
          council_members: disposalForm.council_members,
          details: [
            {
              equipment_id: Number(disposalForm.equipment_id),
              reason: disposalForm.reason,
              recovered_amount: Number(disposalForm.recovered_amount),
            },
          ],
        }),
      });
      showToast('success', 'Đã lập tờ trình đề xuất thanh lý tài sản (TL01–TL03)');
      setShowCreateModal(false);
      loadItems();
    } catch (err: any) {
      showToast('error', err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleApproveDisposal = async (id: number, action: 'APPROVE' | 'REJECT') => {
    let reject_reason = '';
    if (action === 'REJECT') {
      const r = prompt('Lý do từ chối đề xuất thanh lý:');
      if (!r) return;
      reject_reason = r;
    }
    try {
      const res = await apiRequest<any>(`/disposals/${id}/approve`, {
        method: 'PATCH',
        body: JSON.stringify({ action, reject_reason }),
      });
      showToast('success', res.message || 'Đã xử lý hồ sơ thanh lý (TL04, TL06)');
      setSelectedItem(res.data);
      loadItems();
      loadReferences();
    } catch (err: any) {
      showToast('error', err.message);
    }
  };

  const headerConfig = {
    'muon-tra': {
      code: 'Phân hệ Mượn – Trả Thiết bị (MT01 – MT12)',
      title: 'Quản lý Mượn – Trả Thiết bị Dạy học',
      desc: 'Kiểm tra trùng lịch tự động (QĐ07), duyệt mượn, xác nhận bàn giao, hoàn trả và gia hạn',
      btnLabel: 'Đăng ký Mượn Thiết bị (MT01)',
      icon: Repeat,
    },
    'dieu-chuyen': {
      code: 'Phân hệ Điều chuyển Thiết bị (DC01 – DC09)',
      title: 'Quản lý Điều chuyển Thiết bị Nội bộ',
      desc: 'Điều chuyển giữa các kho, phòng học, phòng bộ môn và cập nhật người chịu trách nhiệm (QĐ08)',
      btnLabel: 'Lập Phiếu Điều chuyển (DC01)',
      icon: ArrowLeftRight,
    },
    'sua-chua': {
      code: 'Phân hệ Sửa chữa & Bảo trì (SC01 – SC11)',
      title: 'Quản lý Báo hỏng, Sửa chữa & Bảo trì',
      desc: 'Tiếp nhận báo hỏng, theo dõi tiến độ, hạch toán chi phí linh kiện và nghiệm thu sau sửa chữa',
      btnLabel: 'Báo hỏng / Lập lịch Bảo trì (SC01)',
      icon: Wrench,
    },
    'kiem-ke': {
      code: 'Phân hệ Kiểm kê Tài sản & Vật tư (KK01 – KK11)',
      title: 'Quản lý Đợt Kiểm kê & Đối chiếu Chênh lệch',
      desc: 'Tự động chụp số liệu sổ sách, quét QR kiểm đếm hiện trường và đồng bộ tồn kho sau duyệt (QĐ09)',
      btnLabel: 'Tạo Đợt Kiểm kê mới (KK01)',
      icon: ClipboardCheck,
    },
    'thanh-ly': {
      code: 'Phân hệ Thanh lý Tài sản (TL01 – TL08)',
      title: 'Quản lý Hồ sơ & Biên bản Thanh lý Tài sản',
      desc: 'Đề xuất thanh lý thiết bị hỏng nặng/hết khấu hao, hội đồng phê duyệt và ghi nhận thu hồi',
      btnLabel: 'Lập Đề xuất Thanh lý (TL01)',
      icon: ArchiveX,
    },
  }[mode];

  const HeaderIcon = headerConfig.icon;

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

      {/* Top Action Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-slate-200/80 shadow-xs">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
            <HeaderIcon className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-800">{headerConfig.title}</h2>
            <p className="text-xs text-slate-500">{headerConfig.desc}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={loadItems}
            className="p-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            title="Làm mới"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          {canCreate && (
            <button
              onClick={() => {
                setAvailabilityMessage(null);
                setShowCreateModal(true);
              }}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm transition"
            >
              <Plus className="w-4 h-4" />
              {headerConfig.btnLabel}
            </button>
          )}
        </div>
      </div>

      {/* Search & Status Filter */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm kiếm theo mã phiếu, tiêu đề, nội dung..."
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
            {mode === 'muon-tra' && (
              <>
                <option value="PENDING">Chờ duyệt</option>
                <option value="APPROVED">Đã duyệt</option>
                <option value="REJECTED">Từ chối</option>
                <option value="BORROWING">Đang mượn</option>
                <option value="RETURNED">Đã hoàn trả</option>
                <option value="OVERDUE">Quá hạn trả</option>
                <option value="CANCELLED">Đã hủy</option>
              </>
            )}
            {mode === 'dieu-chuyen' && (
              <>
                <option value="PENDING">Chờ duyệt</option>
                <option value="APPROVED">Đã duyệt</option>
                <option value="COMPLETED">Đã hoàn tất</option>
                <option value="REJECTED">Từ chối</option>
                <option value="CANCELLED">Đã hủy</option>
              </>
            )}
            {mode === 'sua-chua' && (
              <>
                <option value="NEW">Mới báo hỏng</option>
                <option value="RECEIVED">Đã tiếp nhận</option>
                <option value="IN_PROGRESS">Đang sửa chữa</option>
                <option value="WAITING_ACCEPTANCE">Chờ nghiệm thu</option>
                <option value="COMPLETED">Đã nghiệm thu</option>
                <option value="UNREPAIRABLE">Không thể khắc phục</option>
                <option value="CANCELLED">Đã hủy</option>
              </>
            )}
            {mode === 'kiem-ke' && (
              <>
                <option value="IN_PROGRESS">Đang kiểm kê</option>
                <option value="PENDING_APPROVAL">Chờ duyệt biên bản</option>
                <option value="APPROVED">Đã duyệt & chốt sổ</option>
                <option value="REJECTED">Từ chối</option>
              </>
            )}
            {mode === 'thanh-ly' && (
              <>
                <option value="PENDING">Chờ phê duyệt</option>
                <option value="APPROVED">Đã duyệt</option>
                <option value="COMPLETED">Đã hoàn tất thanh lý</option>
                <option value="REJECTED">Từ chối</option>
              </>
            )}
          </select>
        </div>
      </div>

      {/* Main List Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200/80 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
                <th className="px-4 py-3.5">Mã chứng từ</th>
                <th className="px-4 py-3.5">Nội dung / Đối tượng</th>
                <th className="px-4 py-3.5">Thông tin nghiệp vụ</th>
                <th className="px-4 py-3.5">Người thực hiện</th>
                <th className="px-4 py-3.5">Trạng thái</th>
                <th className="px-4 py-3.5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-slate-400">
                    Đang tải dữ liệu từ MySQL...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-slate-400">
                    Không có dữ liệu nào phù hợp
                  </td>
                </tr>
              ) : (
                items.map((item) => {
                  const code =
                    item.borrow_code ||
                    item.transfer_code ||
                    item.repair_code ||
                    item.check_code ||
                    item.disposal_code;
                  const st = WORKFLOW_STATUS_MAP[item.status] || {
                    label: item.status,
                    color: 'bg-slate-100 text-slate-700',
                  };

                  return (
                    <tr key={item.id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3.5">
                        <div className="font-mono text-xs font-bold text-blue-600">{code}</div>
                        <div className="text-[11px] text-slate-400">
                          {formatDateTime(item.created_at)}
                        </div>
                      </td>

                      <td className="px-4 py-3.5">
                        {mode === 'muon-tra' && (
                          <>
                            <div className="font-semibold text-slate-800">{item.purpose}</div>
                            <div className="text-xs text-slate-500">
                              Phòng dạy: {item.room?.name || '—'} • Số TB:{' '}
                              {item.details?.length || 0} chiếc
                            </div>
                          </>
                        )}
                        {mode === 'dieu-chuyen' && (
                          <>
                            <div className="font-semibold text-slate-800">{item.reason}</div>
                            <div className="text-xs text-slate-500">
                              Từ: {item.fromRoom?.name || item.fromWarehouse?.name || '—'} → Đến:{' '}
                              <b>{item.toRoom?.name || item.toWarehouse?.name || '—'}</b>
                            </div>
                          </>
                        )}
                        {mode === 'sua-chua' && (
                          <>
                            <div className="font-semibold text-slate-800">
                              {item.equipment?.name} ({item.equipment?.equipment_code})
                            </div>
                            <div className="text-xs text-slate-500 line-clamp-1">
                              {item.issue_description}
                            </div>
                          </>
                        )}
                        {mode === 'kiem-ke' && (
                          <>
                            <div className="font-semibold text-slate-800">{item.title}</div>
                            <div className="text-xs text-slate-500">
                              Phạm vi: {SCOPE_TYPE_MAP[item.scope_type] || item.scope_type} • Ngày KK: {formatDate(item.check_date)}
                            </div>
                          </>
                        )}
                        {mode === 'thanh-ly' && (
                          <>
                            <div className="font-semibold text-slate-800">{item.title}</div>
                            <div className="text-xs text-slate-500">
                              QĐ: {item.decision_number || '—'} • Phương thức:{' '}
                              {DISPOSAL_METHOD_MAP[item.disposal_method] || item.disposal_method}
                            </div>
                          </>
                        )}
                      </td>

                      <td className="px-4 py-3.5 text-xs text-slate-600">
                        {mode === 'muon-tra' && (
                          <div>
                            <div>Mượn: {formatDateTime(item.borrow_date)}</div>
                            <div className="text-amber-700 font-medium">
                              Hạn trả: {formatDateTime(item.expected_return_date)}
                            </div>
                          </div>
                        )}
                        {mode === 'dieu-chuyen' && (
                          <div className="space-y-0.5">
                            <div>
                              Ngày ĐC:{' '}
                              {item.completed_at ? (
                                <b>{formatDate(item.completed_at)}</b>
                              ) : (
                                <span className="text-slate-400">Chưa thực hiện</span>
                              )}
                            </div>
                            {item.approved_at && (
                              <div className="text-[11px] text-slate-400">
                                Duyệt: {formatDate(item.approved_at)}
                              </div>
                            )}
                          </div>
                        )}
                        {mode === 'sua-chua' && (
                          <div>
                            <div>
                              Loại: <b>{REPAIR_TYPE_MAP[item.request_type] || item.request_type}</b> • Ưu tiên: <b>{PRIORITY_MAP[item.priority] || item.priority}</b>
                            </div>
                            <div className="font-semibold text-slate-900">
                              Chi phí: {formatCurrency(item.total_cost)}
                            </div>
                          </div>
                        )}
                        {mode === 'kiem-ke' && (
                          <div>
                            {item.warehouse?.name ||
                              item.department?.name ||
                              item.room?.name ||
                              'Toàn trường'}
                          </div>
                        )}
                        {mode === 'thanh-ly' && (
                          <div>
                            <div>Nguyên giá: {formatCurrency(item.total_original_value)}</div>
                            <div className="text-emerald-700 font-semibold">
                              Thu hồi: {formatCurrency(item.total_recovered_amount)}
                            </div>
                          </div>
                        )}
                      </td>

                      <td className="px-4 py-3.5 text-xs text-slate-600">
                        {item.borrower?.full_name ||
                          item.creator?.full_name ||
                          item.reporter?.full_name ||
                          item.proposer?.full_name ||
                          '—'}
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
                          onClick={() => openDetail(item.id)}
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

      {/* ==================== DETAIL MODAL ==================== */}
      {selectedItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm font-bold text-blue-600">
                    {selectedItem.borrow_code ||
                      selectedItem.transfer_code ||
                      selectedItem.repair_code ||
                      selectedItem.check_code ||
                      selectedItem.disposal_code}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                      WORKFLOW_STATUS_MAP[selectedItem.status]?.color || ''
                    }`}
                  >
                    {WORKFLOW_STATUS_MAP[selectedItem.status]?.label || selectedItem.status}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-slate-900 mt-0.5">
                  Hồ sơ Chi tiết & Thực thi Nghiệp vụ
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50"
                >
                  <Printer className="w-4 h-4" />
                  In biên bản
                </button>
                <button
                  onClick={() => setSelectedItem(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-6">
              {/* MODE: MUON-TRA DETAIL */}
              {mode === 'muon-tra' && (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-slate-50 p-4 rounded-xl text-xs">
                    <div>
                      <span className="text-slate-400 block">Người mượn</span>
                      <span className="font-bold text-slate-800">
                        {selectedItem.borrower?.full_name}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Phòng sử dụng</span>
                      <span className="font-bold text-slate-800">
                        {selectedItem.room?.name || '—'}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Thời gian mượn</span>
                      <span className="font-bold text-slate-800">
                        {formatDateTime(selectedItem.borrow_date)}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Hạn hoàn trả</span>
                      <span className="font-bold text-amber-700">
                        {formatDateTime(selectedItem.expected_return_date)}
                      </span>
                    </div>
                  </div>

                  <div className="border border-slate-200 rounded-xl overflow-hidden">
                    <table className="w-full text-xs">
                      <thead className="bg-slate-50 text-slate-500 uppercase">
                        <tr>
                          <th className="px-3 py-2.5 text-left">Mã thiết bị</th>
                          <th className="px-3 py-2.5 text-left">Tên thiết bị</th>
                          <th className="px-3 py-2.5 text-left">Tình trạng khi mượn</th>
                          <th className="px-3 py-2.5 text-left">Tình trạng khi trả</th>
                          <th className="px-3 py-2.5 text-left">Ghi chú hư hỏng</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {(selectedItem.details || []).map((d: any) => (
                          <tr key={d.id}>
                            <td className="px-3 py-2.5 font-mono font-bold text-blue-600">
                              {d.equipment?.equipment_code}
                            </td>
                            <td className="px-3 py-2.5 font-semibold text-slate-800">
                              {d.equipment?.name}
                            </td>
                            <td className="px-3 py-2.5">
                              {CONDITION_STATUS_MAP[d.condition_before]?.label || d.condition_before}
                            </td>
                            <td className="px-3 py-2.5">
                              {d.condition_after
                                ? CONDITION_STATUS_MAP[d.condition_after]?.label || d.condition_after
                                : 'Chưa trả'}
                            </td>
                            <td className="px-3 py-2.5 text-red-600">{d.damage_note || '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-2 pt-4 border-t border-slate-100">
                    {selectedItem.status === 'PENDING' && isApprover && (
                      <>
                        <button
                          onClick={() => handleBorrowAction(selectedItem.id, 'REJECT')}
                          className="px-3.5 py-2 rounded-xl border border-red-200 bg-red-50 text-red-700 text-xs font-semibold"
                        >
                          Từ chối (MT05)
                        </button>
                        <button
                          onClick={() => handleBorrowAction(selectedItem.id, 'APPROVE')}
                          className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold"
                        >
                          Phê duyệt Mượn (MT05)
                        </button>
                      </>
                    )}
                    {selectedItem.status === 'APPROVED' && isStaffOrAdmin && (
                      <button
                        onClick={() => handleBorrowAction(selectedItem.id, 'HANDOVER')}
                        className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
                      >
                        Xác nhận Bàn giao cho mượn (MT06)
                      </button>
                    )}
                    {['BORROWING', 'OVERDUE'].includes(selectedItem.status) && (
                      <>
                        <button
                          onClick={() => handleBorrowAction(selectedItem.id, 'EXTEND')}
                          className="flex items-center gap-1 px-3.5 py-2 rounded-xl border border-amber-200 bg-amber-50 text-amber-800 text-xs font-semibold"
                        >
                          <CalendarClock className="w-3.5 h-3.5" />
                          Gia hạn mượn (MT10)
                        </button>
                        {isStaffOrAdmin && (
                          <button
                            onClick={() => handleBorrowAction(selectedItem.id, 'RETURN')}
                            className="flex items-center gap-1 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            Xác nhận Hoàn trả thiết bị (MT07, MT08)
                          </button>
                        )}
                      </>
                    )}
                    {['PENDING', 'APPROVED'].includes(selectedItem.status) && (
                      <button
                        onClick={() => handleBorrowAction(selectedItem.id, 'CANCEL')}
                        className="px-3.5 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-medium"
                      >
                        Hủy phiếu (MT11)
                      </button>
                    )}
                  </div>
                </>
              )}

              {/* MODE: DIEU-CHUYEN DETAIL */}
              {mode === 'dieu-chuyen' && (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 bg-slate-50 p-4 rounded-xl text-xs">
                    <div>
                      <span className="text-slate-400 block">Vị trí nguồn</span>
                      <span className="font-bold text-slate-800">
                        {selectedItem.fromRoom?.name || selectedItem.fromWarehouse?.name || '—'}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Vị trí đích</span>
                      <span className="font-bold text-blue-600">
                        {selectedItem.toRoom?.name || selectedItem.toWarehouse?.name || '—'}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Lý do điều chuyển</span>
                      <span className="font-bold text-slate-800">{selectedItem.reason}</span>
                    </div>
                  </div>

                  <div className="border border-slate-200 rounded-xl overflow-hidden">
                    <table className="w-full text-xs">
                      <thead className="bg-slate-50 text-slate-500 uppercase">
                        <tr>
                          <th className="px-3 py-2.5 text-left">Mã thiết bị</th>
                          <th className="px-3 py-2.5 text-left">Tên thiết bị</th>
                          <th className="px-3 py-2.5 text-left">Tình trạng khi giao</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {(selectedItem.details || []).map((d: any) => (
                          <tr key={d.id}>
                            <td className="px-3 py-2.5 font-mono font-bold text-blue-600">
                              {d.equipment?.equipment_code}
                            </td>
                            <td className="px-3 py-2.5 font-semibold text-slate-800">
                              {d.equipment?.name}
                            </td>
                            <td className="px-3 py-2.5">
                              {CONDITION_STATUS_MAP[d.condition_after]?.label || d.condition_after}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100">
                    {selectedItem.status === 'PENDING' && isPrincipalOrAdmin && (
                      <>
                        <button
                          onClick={() => handleTransferAction(selectedItem.id, 'REJECT')}
                          className="px-3.5 py-2 rounded-xl border border-red-200 bg-red-50 text-red-700 text-xs font-semibold"
                        >
                          Từ chối (DC05)
                        </button>
                        <button
                          onClick={() => handleTransferAction(selectedItem.id, 'APPROVE')}
                          className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold"
                        >
                          Phê duyệt Điều chuyển (DC05)
                        </button>
                      </>
                    )}
                    {selectedItem.status === 'APPROVED' && isStaffOrAdmin && (
                      <button
                        onClick={() => handleTransferAction(selectedItem.id, 'COMPLETE')}
                        className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
                      >
                        Xác nhận Bàn giao & Cập nhật Vị trí mới (DC06, DC07)
                      </button>
                    )}
                  </div>
                </>
              )}

              {/* MODE: SUA-CHUA DETAIL */}
              {mode === 'sua-chua' && (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-slate-50 p-4 rounded-xl text-xs">
                    <div>
                      <span className="text-slate-400 block">Thiết bị</span>
                      <span className="font-bold text-slate-800">
                        {selectedItem.equipment?.name} ({selectedItem.equipment?.equipment_code})
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Người báo hỏng</span>
                      <span className="font-bold text-slate-800">
                        {selectedItem.reporter?.full_name}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Đơn vị / Kỹ thuật xử lý</span>
                      <span className="font-bold text-slate-800">
                        {selectedItem.vendor_name || selectedItem.assignee?.full_name || 'Nội bộ'}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Tổng chi phí (SC06)</span>
                      <span className="font-bold text-blue-600 text-sm">
                        {formatCurrency(selectedItem.total_cost)}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900">
                      <b>Mô tả sự cố / Yêu cầu bảo trì:</b> {selectedItem.issue_description}
                    </div>
                    {selectedItem.solution_description && (
                      <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-900">
                        <b>Phương án khắc phục & Linh kiện thay thế:</b>{' '}
                        {selectedItem.solution_description}
                      </div>
                    )}
                  </div>

                  {!['COMPLETED', 'UNREPAIRABLE', 'CANCELLED'].includes(selectedItem.status) &&
                    isStaffOrAdmin && (
                      <div className="flex flex-wrap items-center justify-end gap-2 pt-4 border-t border-slate-100">
                        <button
                          onClick={() => handleRepairUpdateProgress(selectedItem.id)}
                          className="px-3.5 py-2 rounded-xl border border-blue-200 bg-blue-50 text-blue-700 text-xs font-semibold"
                        >
                          Cập nhật Tiến độ & Chi phí (SC05, SC06)
                        </button>
                        <button
                          onClick={() => handleRepairAcceptance(selectedItem.id, 'UNREPAIRABLE')}
                          className="px-3.5 py-2 rounded-xl border border-red-200 bg-red-50 text-red-700 text-xs font-semibold"
                        >
                          Không thể khắc phục → Chờ thanh lý
                        </button>
                        <button
                          onClick={() => handleRepairAcceptance(selectedItem.id, 'COMPLETED')}
                          className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
                        >
                          Nghiệm thu Hoàn thành & Đưa lại sử dụng (SC07)
                        </button>
                      </div>
                    )}
                </>
              )}

              {/* MODE: KIEM-KE DETAIL */}
              {mode === 'kiem-ke' && (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 bg-slate-50 p-4 rounded-xl text-xs">
                    <div>
                      <span className="text-slate-400 block">Tổng số dòng</span>
                      <span className="font-bold text-slate-900 text-base">
                        {selectedItem.summary?.totalItems || selectedItem.details?.length || 0}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Khớp sổ sách</span>
                      <span className="font-bold text-emerald-600 text-base">
                        {selectedItem.summary?.matched || 0}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Thiếu hụt</span>
                      <span className="font-bold text-red-600 text-base">
                        {selectedItem.summary?.shortage || 0}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Thừa thực tế</span>
                      <span className="font-bold text-blue-600 text-base">
                        {selectedItem.summary?.surplus || 0}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Phát hiện hỏng</span>
                      <span className="font-bold text-amber-600 text-base">
                        {selectedItem.summary?.damaged || 0}
                      </span>
                    </div>
                  </div>

                  {/* Quick QR Scan inside Inventory Check (KK05) */}
                  {selectedItem.status !== 'APPROVED' && isStaffOrAdmin && (
                    <div className="flex items-center gap-2 p-3 rounded-xl bg-blue-50/70 border border-blue-200">
                      <QrCode className="w-5 h-5 text-blue-600 shrink-0" />
                      <input
                        type="text"
                        value={qrScanCode}
                        onChange={(e) => setQrScanCode(e.target.value)}
                        placeholder="Nhập hoặc quét mã QR / Mã thiết bị / Serial để xác nhận kiểm kê nhanh (KK05)..."
                        className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-blue-200 bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => handleScanQrInCheck(selectedItem.id)}
                        className="px-3.5 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold"
                      >
                        Quét xác nhận
                      </button>
                      <QrScannerButton
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-blue-300 bg-white text-blue-700 text-xs font-semibold"
                        onScan={(text) => handleScanQrInCheck(selectedItem.id, text)}
                      />
                    </div>
                  )}

                  <div className="border border-slate-200 rounded-xl overflow-hidden max-h-80 overflow-y-auto">
                    <table className="w-full text-xs">
                      <thead className="bg-slate-50 text-slate-500 uppercase sticky top-0">
                        <tr>
                          <th className="px-3 py-2.5 text-left">Loại</th>
                          <th className="px-3 py-2.5 text-left">Thiết bị / Vật tư</th>
                          <th className="px-3 py-2.5 text-right">SL Sổ sách</th>
                          <th className="px-3 py-2.5 text-right">SL Thực tế</th>
                          <th className="px-3 py-2.5 text-right">Chênh lệch</th>
                          <th className="px-3 py-2.5 text-left">Kết luận</th>
                          {selectedItem.status !== 'APPROVED' && isStaffOrAdmin && (
                            <th className="px-3 py-2.5 text-right">Cập nhật nhanh</th>
                          )}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {(selectedItem.details || []).map((d: any) => (
                          <tr key={d.id}>
                            <td className="px-3 py-2">
                              {d.item_type === 'EQUIPMENT' ? 'Thiết bị' : 'Vật tư'}
                            </td>
                            <td className="px-3 py-2 font-semibold text-slate-800">
                              {d.equipment
                                ? `${d.equipment.name} (${d.equipment.equipment_code})`
                                : `${d.supply?.name} (${d.supply?.supply_code})`}
                            </td>
                            <td className="px-3 py-2 text-right">{d.system_quantity}</td>
                            <td className="px-3 py-2 text-right font-bold">{d.actual_quantity}</td>
                            <td
                              className={`px-3 py-2 text-right font-bold ${
                                Number(d.difference_quantity) < 0
                                  ? 'text-red-600'
                                  : Number(d.difference_quantity) > 0
                                  ? 'text-blue-600'
                                  : 'text-slate-500'
                              }`}
                            >
                              {d.difference_quantity}
                            </td>
                            <td className="px-3 py-2">
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                  d.discrepancy_type === 'MATCH'
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : 'bg-amber-50 text-amber-800'
                                }`}
                              >
                                {DISCREPANCY_MAP[d.discrepancy_type] || d.discrepancy_type}
                              </span>
                            </td>
                            {selectedItem.status !== 'APPROVED' && isStaffOrAdmin && (
                              <td className="px-3 py-2 text-right">
                                <button
                                  onClick={() => {
                                    const q = prompt(
                                      'Nhập số lượng kiểm đếm thực tế:',
                                      String(d.actual_quantity)
                                    );
                                    if (q === null) return;
                                    handleRecordSingleCheckDetail(
                                      selectedItem.id,
                                      d,
                                      Number(q),
                                      d.actual_status
                                    );
                                  }}
                                  className="px-2 py-1 rounded bg-slate-100 hover:bg-blue-50 text-blue-600 font-semibold"
                                >
                                  Sửa SL thực tế
                                </button>
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {selectedItem.status !== 'APPROVED' && isPrincipalOrAdmin && (
                    <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100">
                      <button
                        onClick={() => handleApproveInventoryCheck(selectedItem.id)}
                        className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold shadow-sm"
                      >
                        Phê duyệt Biên bản Kiểm kê & Tự động Đồng bộ Tồn kho (KK09, KK10)
                      </button>
                    </div>
                  )}
                </>
              )}

              {/* MODE: THANH-LY DETAIL */}
              {mode === 'thanh-ly' && (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-slate-50 p-4 rounded-xl text-xs">
                    <div>
                      <span className="text-slate-400 block">Số quyết định</span>
                      <span className="font-bold text-slate-800">
                        {selectedItem.decision_number || '—'}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Tổng nguyên giá</span>
                      <span className="font-bold text-slate-800">
                        {formatCurrency(selectedItem.total_original_value)}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Giá trị còn lại</span>
                      <span className="font-bold text-slate-800">
                        {formatCurrency(selectedItem.total_residual_value)}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Giá trị thu hồi</span>
                      <span className="font-bold text-emerald-700 text-sm">
                        {formatCurrency(selectedItem.total_recovered_amount)}
                      </span>
                    </div>
                  </div>

                  <div className="border border-slate-200 rounded-xl overflow-hidden">
                    <table className="w-full text-xs">
                      <thead className="bg-slate-50 text-slate-500 uppercase">
                        <tr>
                          <th className="px-3 py-2.5 text-left">Mã thiết bị</th>
                          <th className="px-3 py-2.5 text-left">Tên thiết bị</th>
                          <th className="px-3 py-2.5 text-left">Lý do thanh lý</th>
                          <th className="px-3 py-2.5 text-right">Nguyên giá</th>
                          <th className="px-3 py-2.5 text-right">Thu hồi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {(selectedItem.details || []).map((d: any) => (
                          <tr key={d.id}>
                            <td className="px-3 py-2.5 font-mono font-bold text-blue-600">
                              {d.equipment?.equipment_code}
                            </td>
                            <td className="px-3 py-2.5 font-semibold text-slate-800">
                              {d.equipment?.name}
                            </td>
                            <td className="px-3 py-2.5">{d.reason}</td>
                            <td className="px-3 py-2.5 text-right">
                              {formatCurrency(d.original_value)}
                            </td>
                            <td className="px-3 py-2.5 text-right font-semibold text-emerald-700">
                              {formatCurrency(d.recovered_amount)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {selectedItem.status === 'PENDING' && isPrincipalOrAdmin && (
                    <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100">
                      <button
                        onClick={() => handleApproveDisposal(selectedItem.id, 'REJECT')}
                        className="px-3.5 py-2 rounded-xl border border-red-200 bg-red-50 text-red-700 text-xs font-semibold"
                      >
                        Từ chối
                      </button>
                      <button
                        onClick={() => handleApproveDisposal(selectedItem.id, 'APPROVE')}
                        className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
                      >
                        Phê duyệt & Hoàn tất Thanh lý Tài sản (TL04, TL06)
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==================== CREATE MODALS PER MODE ==================== */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-900">{headerConfig.btnLabel}</h3>
              <button
                onClick={() => setShowCreateModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* CREATE BORROW */}
            {mode === 'muon-tra' && (
              <form onSubmit={handleCreateBorrow} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Chọn thiết bị cần mượn (Chỉ hiển thị thiết bị cho phép mượn) *
                  </label>
                  <div className="max-h-44 overflow-y-auto border border-slate-200 rounded-xl p-2.5 space-y-1.5">
                    {equipments
                      .filter(
                        (e) =>
                          e.is_borrowable &&
                          !['DAMAGED', 'REPAIRING', 'LIQUIDATED', 'INACTIVE'].includes(e.status)
                      )
                      .map((eq) => {
                        const checked = borrowForm.equipment_ids.includes(eq.id);
                        return (
                          <label
                            key={eq.id}
                            className="flex items-center justify-between p-2 rounded-lg hover:bg-slate-50 cursor-pointer text-xs"
                          >
                            <div className="flex items-center gap-2">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) => {
                                  const next = e.target.checked
                                    ? [...borrowForm.equipment_ids, eq.id]
                                    : borrowForm.equipment_ids.filter((id) => id !== eq.id);
                                  setBorrowForm({ ...borrowForm, equipment_ids: next });
                                }}
                                className="rounded border-slate-300 text-blue-600"
                              />
                              <span className="font-semibold text-slate-800">{eq.name}</span>
                              <span className="font-mono text-blue-600">
                                ({eq.equipment_code})
                              </span>
                            </div>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                                EQUIPMENT_STATUS_MAP[eq.status]?.badge || 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {EQUIPMENT_STATUS_MAP[eq.status]?.label || eq.status}
                            </span>
                          </label>
                        );
                      })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Thời gian bắt đầu mượn (MT03) *
                    </label>
                    <input
                      type="datetime-local"
                      required
                      value={borrowForm.borrow_date}
                      onChange={(e) =>
                        setBorrowForm({ ...borrowForm, borrow_date: e.target.value })
                      }
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Thời gian dự kiến trả *
                    </label>
                    <input
                      type="datetime-local"
                      required
                      value={borrowForm.expected_return_date}
                      onChange={(e) =>
                        setBorrowForm({ ...borrowForm, expected_return_date: e.target.value })
                      }
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={handleCheckAvailability}
                    className="px-3.5 py-1.5 rounded-xl bg-blue-50 text-blue-600 text-xs font-semibold hover:bg-blue-100"
                  >
                    Kiểm tra khả dụng & trùng lịch (MT04)
                  </button>
                  {availabilityMessage && (
                    <span className="text-xs font-medium text-slate-700">
                      {availabilityMessage}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Phòng học sử dụng
                    </label>
                    <select
                      value={borrowForm.room_id}
                      onChange={(e) => setBorrowForm({ ...borrowForm, room_id: e.target.value })}
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                    >
                      <option value="">-- Chọn phòng --</option>
                      {rooms.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Ghi chú phụ kiện đi kèm
                    </label>
                    <input
                      type="text"
                      value={borrowForm.accessories_note}
                      onChange={(e) =>
                        setBorrowForm({ ...borrowForm, accessories_note: e.target.value })
                      }
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Mục đích mượn dạy học *
                  </label>
                  <input
                    type="text"
                    required
                    value={borrowForm.purpose}
                    onChange={(e) => setBorrowForm({ ...borrowForm, purpose: e.target.value })}
                    placeholder="VD: Dạy chuyên đề Vật lý 12 tiết 3-4..."
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-sm"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold"
                  >
                    {submitting ? 'Đang gửi...' : 'Gửi Yêu cầu Mượn'}
                  </button>
                </div>
              </form>
            )}

            {/* CREATE TRANSFER */}
            {mode === 'dieu-chuyen' && (
              <form onSubmit={handleCreateTransfer} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Chọn thiết bị cần điều chuyển (DC02) *
                  </label>
                  <select
                    required
                    value={transferForm.equipment_id}
                    onChange={(e) =>
                      setTransferForm({ ...transferForm, equipment_id: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                  >
                    <option value="">-- Chọn thiết bị --</option>
                    {equipments
                      .filter((e) => !['BORROWED', 'REPAIRING', 'LIQUIDATED'].includes(e.status))
                      .map((eq) => (
                        <option key={eq.id} value={eq.id}>
                          {eq.name} ({eq.equipment_code}) - Hiện tại:{' '}
                          {eq.room?.name || eq.warehouse?.name || 'Kho'}
                        </option>
                      ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Bộ môn tiếp nhận *
                    </label>
                    <select
                      required
                      value={transferForm.to_department_id}
                      onChange={(e) =>
                        setTransferForm({ ...transferForm, to_department_id: e.target.value })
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
                      Phòng tiếp nhận mới (DC03) *
                    </label>
                    <select
                      required
                      value={transferForm.to_room_id}
                      onChange={(e) =>
                        setTransferForm({ ...transferForm, to_room_id: e.target.value })
                      }
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                    >
                      <option value="">-- Chọn phòng --</option>
                      {rooms.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name} ({r.building})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Lý do điều chuyển *
                  </label>
                  <input
                    type="text"
                    required
                    value={transferForm.reason}
                    onChange={(e) => setTransferForm({ ...transferForm, reason: e.target.value })}
                    placeholder="VD: Bổ sung máy chiếu cho phòng thực hành Sinh học..."
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-sm"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold"
                  >
                    Lập Phiếu Điều chuyển
                  </button>
                </div>
              </form>
            )}

            {/* CREATE REPAIR */}
            {mode === 'sua-chua' && (
              <form onSubmit={handleCreateRepair} className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Loại phiếu
                    </label>
                    <select
                      value={repairForm.request_type}
                      onChange={(e) =>
                        setRepairForm({ ...repairForm, request_type: e.target.value })
                      }
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                    >
                      <option value="REPAIR">Báo hỏng / Sửa chữa sự cố (SC01)</option>
                      <option value="MAINTENANCE">Bảo trì định kỳ (SC08)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Mức độ ưu tiên (SC03)
                    </label>
                    <select
                      value={repairForm.priority}
                      onChange={(e) => setRepairForm({ ...repairForm, priority: e.target.value })}
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                    >
                      <option value="URGENT">Khẩn cấp (Ảnh hưởng tiết học)</option>
                      <option value="HIGH">Cao</option>
                      <option value="MEDIUM">Trung bình</option>
                      <option value="LOW">Thấp</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Chọn thiết bị *
                  </label>
                  <select
                    required
                    value={repairForm.equipment_id}
                    onChange={(e) =>
                      setRepairForm({ ...repairForm, equipment_id: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                  >
                    <option value="">-- Chọn thiết bị --</option>
                    {equipments
                      .filter((e) => e.status !== 'LIQUIDATED')
                      .map((eq) => (
                        <option key={eq.id} value={eq.id}>
                          {eq.name} ({eq.equipment_code})
                        </option>
                      ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Mô tả chi tiết tình trạng hư hỏng / nội dung bảo trì *
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={repairForm.issue_description}
                    onChange={(e) =>
                      setRepairForm({ ...repairForm, issue_description: e.target.value })
                    }
                    placeholder="Mô tả triệu chứng lỗi, mã lỗi hoặc hạng mục cần bảo dưỡng..."
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-sm"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold"
                  >
                    Gửi Phiếu Báo hỏng / Bảo trì
                  </button>
                </div>
              </form>
            )}

            {/* CREATE INVENTORY CHECK */}
            {mode === 'kiem-ke' && (
              <form onSubmit={handleCreateInventoryCheck} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tên đợt kiểm kê (KK01) *
                  </label>
                  <input
                    type="text"
                    required
                    value={checkForm.title}
                    onChange={(e) => setCheckForm({ ...checkForm, title: e.target.value })}
                    placeholder="VD: Kiểm kê định kỳ Thiết bị & Vật tư Học kỳ I năm học 2025-2026"
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Phạm vi kiểm kê (KK02)
                    </label>
                    <select
                      value={checkForm.scope_type}
                      onChange={(e) => setCheckForm({ ...checkForm, scope_type: e.target.value })}
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                    >
                      <option value="ALL">Toàn trường (Tất cả thiết bị & kho vật tư)</option>
                      <option value="WAREHOUSE">Theo Kho lưu trữ</option>
                      <option value="DEPARTMENT">Theo Bộ môn / Phòng ban</option>
                      <option value="ROOM">Theo Phòng học / Thực hành</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Ngày tiến hành kiểm kê
                    </label>
                    <input
                      type="date"
                      required
                      value={checkForm.check_date}
                      onChange={(e) => setCheckForm({ ...checkForm, check_date: e.target.value })}
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                    />
                  </div>
                </div>

                {checkForm.scope_type === 'WAREHOUSE' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Chọn kho kiểm kê
                    </label>
                    <select
                      required
                      value={checkForm.warehouse_id}
                      onChange={(e) =>
                        setCheckForm({ ...checkForm, warehouse_id: e.target.value })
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
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Thành phần Ban kiểm kê
                  </label>
                  <input
                    type="text"
                    value={checkForm.committee_members}
                    onChange={(e) =>
                      setCheckForm({ ...checkForm, committee_members: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-sm"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold"
                  >
                    Khởi tạo & Sinh danh sách đối chiếu (KK03)
                  </button>
                </div>
              </form>
            )}

            {/* CREATE DISPOSAL */}
            {mode === 'thanh-ly' && (
              <form onSubmit={handleCreateDisposal} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tiêu đề tờ trình thanh lý (TL01) *
                  </label>
                  <input
                    type="text"
                    required
                    value={disposalForm.title}
                    onChange={(e) => setDisposalForm({ ...disposalForm, title: e.target.value })}
                    placeholder="VD: Đề xuất thanh lý thiết bị hỏng không thể khắc phục đợt 2/2025"
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Chọn thiết bị đề xuất thanh lý (TL02) *
                  </label>
                  <select
                    required
                    value={disposalForm.equipment_id}
                    onChange={(e) =>
                      setDisposalForm({ ...disposalForm, equipment_id: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                  >
                    <option value="">-- Chọn thiết bị --</option>
                    {equipments
                      .filter((e) => !['LIQUIDATED', 'BORROWED'].includes(e.status))
                      .map((eq) => (
                        <option key={eq.id} value={eq.id}>
                          {eq.name} ({eq.equipment_code}) - Nguyên giá:{' '}
                          {formatCurrency(eq.origin_price)} - TT:{' '}
                          {EQUIPMENT_STATUS_MAP[eq.status]?.label || eq.status}
                        </option>
                      ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Phương thức thanh lý
                    </label>
                    <select
                      value={disposalForm.disposal_method}
                      onChange={(e) =>
                        setDisposalForm({ ...disposalForm, disposal_method: e.target.value })
                      }
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                    >
                      <option value="SALE">Bán thanh lý phế liệu thu hồi</option>
                      <option value="DESTRUCTION">Tiêu hủy theo quy định</option>
                      <option value="DONATION">Điều chuyển / Biếu tặng đơn vị khác</option>
                      <option value="OTHER">Hình thức khác</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Giá trị thu hồi dự kiến (VNĐ) (TL07)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={disposalForm.recovered_amount}
                      onChange={(e) =>
                        setDisposalForm({
                          ...disposalForm,
                          recovered_amount: Number(e.target.value),
                        })
                      }
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Lý do thanh lý (TL03) *
                  </label>
                  <input
                    type="text"
                    required
                    value={disposalForm.reason}
                    onChange={(e) => setDisposalForm({ ...disposalForm, reason: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-sm"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold"
                  >
                    Trình Duyệt Đề xuất Thanh lý
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

