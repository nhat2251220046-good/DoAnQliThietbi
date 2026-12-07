import { Op } from 'sequelize';
import {
  sequelize,
  ImportReceipt,
  ImportReceiptDetail,
  Supplier,
  Warehouse,
  StorageLocation,
  SchoolYear,
  User,
  Equipment,
  EquipmentCategory,
  EquipmentHistory,
  Supply,
  SupplyLot,
  InventoryStock,
  StockTransaction,
  Unit,
} from '../models/index.js';
import AppError from '../utils/appError.js';
import { getPaginationParams, buildPaginationMeta, generateCode } from '../utils/pagination.js';
import AuthService from './auth.service.js';
import NotificationService from './notification.service.js';

export class ImportReceiptService {
  /**
   * Danh sách phiếu nhập kho có phân trang và bộ lọc (NK10)
   */
  static async getImportReceipts(query = {}) {
    const { page, limit, offset } = getPaginationParams(query);
    const where = {};

    if (query.search) {
      const kw = `%${query.search.trim()}%`;
      where[Op.or] = [
        { receipt_code: { [Op.like]: kw } },
        { invoice_number: { [Op.like]: kw } },
        { contract_number: { [Op.like]: kw } },
      ];
    }

    if (query.status) where.status = query.status;
    if (query.import_type) where.import_type = query.import_type;
    if (query.source_type) where.source_type = query.source_type;
    if (query.warehouse_id) where.warehouse_id = query.warehouse_id;
    if (query.supplier_id) where.supplier_id = query.supplier_id;
    if (query.school_year_id) where.school_year_id = query.school_year_id;
    if (query.from_date || query.to_date) {
      where.created_at = {};
      if (query.from_date) where.created_at[Op.gte] = new Date(query.from_date);
      if (query.to_date) where.created_at[Op.lte] = new Date(`${query.to_date}T23:59:59`);
    }

    const { count, rows } = await ImportReceipt.findAndCountAll({
      where,
      include: [
        { model: Supplier, as: 'supplier', attributes: ['id', 'code', 'name'] },
        { model: Warehouse, as: 'warehouse', attributes: ['id', 'code', 'name'] },
        { model: SchoolYear, as: 'schoolYear', attributes: ['id', 'code', 'name'] },
        { model: User, as: 'creator', attributes: ['id', 'employee_code', 'full_name'] },
        { model: User, as: 'approver', attributes: ['id', 'employee_code', 'full_name'] },
        { model: User, as: 'receiver', attributes: ['id', 'employee_code', 'full_name'] },
      ],
      order: [['id', 'DESC']],
      limit,
      offset,
    });

    return {
      receipts: rows,
      meta: buildPaginationMeta(count, page, limit),
    };
  }

  /**
   * Xem chi tiết phiếu nhập kho & dữ liệu in phiếu nhập (NK03, NK09)
   */
  static async getImportReceiptById(id) {
    const receipt = await ImportReceipt.findByPk(id, {
      include: [
        { model: Supplier, as: 'supplier' },
        { model: Warehouse, as: 'warehouse' },
        { model: SchoolYear, as: 'schoolYear' },
        { model: User, as: 'creator', attributes: ['id', 'employee_code', 'full_name', 'email'] },
        { model: User, as: 'approver', attributes: ['id', 'employee_code', 'full_name', 'email'] },
        { model: User, as: 'receiver', attributes: ['id', 'employee_code', 'full_name', 'email'] },
        {
          model: ImportReceiptDetail,
          as: 'details',
          include: [
            { model: EquipmentCategory, as: 'equipmentCategory', attributes: ['id', 'code', 'name'] },
            { model: Equipment, as: 'equipment', attributes: ['id', 'equipment_code', 'name', 'serial_number'] },
            { model: Supply, as: 'supply', attributes: ['id', 'supply_code', 'name'] },
            { model: Unit, as: 'unit', attributes: ['id', 'code', 'name'] },
            { model: StorageLocation, as: 'storageLocation', attributes: ['id', 'code', 'name', 'shelf'] },
          ],
        },
      ],
    });

    if (!receipt) {
      throw AppError.notFound('Không tìm thấy phiếu nhập kho');
    }

    return receipt;
  }

  /**
   * Tạo phiếu nhập kho thiết bị / vật tư và trình duyệt (NK01 -> NK06)
   */
  static async createImportReceipt(payload, actor) {
    const { details = [], ...header } = payload;
    if (!Array.isArray(details) || details.length === 0) {
      throw AppError.badRequest('Phiếu nhập kho phải có ít nhất 1 mặt hàng chi tiết');
    }

    const receipt_code = header.receipt_code || generateCode('PNK');

    return sequelize.transaction(async (t) => {
      let totalAmount = 0;
      const preparedDetails = details.map((item) => {
        const qtyPlanned = Number(item.quantity_planned) || 1;
        const qtyActual = Number(item.quantity_actual ?? qtyPlanned);
        const unitPrice = Number(item.unit_price) || 0;
        const lineTotal = qtyActual * unitPrice;
        totalAmount += lineTotal;

        return {
          ...item,
          quantity_planned: qtyPlanned,
          quantity_actual: qtyActual,
          unit_price: unitPrice,
          total_price: lineTotal,
        };
      });

      const createdReceipt = await ImportReceipt.create(
        {
          ...header,
          receipt_code,
          total_amount: totalAmount,
          status: header.status === 'DRAFT' ? 'DRAFT' : 'PENDING',
          created_by: actor.id,
        },
        { transaction: t }
      );

      for (const detail of preparedDetails) {
        await ImportReceiptDetail.create(
          {
            ...detail,
            import_receipt_id: createdReceipt.id,
          },
          { transaction: t }
        );
      }

      await NotificationService.notifyByRoles(
        {
          roleCodes: ['ADMIN', 'PRINCIPAL'],
          title: `Phiếu nhập kho mới chờ duyệt: ${receipt_code}`,
          message: `Nhân sự ${actor.full_name} vừa lập phiếu nhập kho ${receipt_code} với tổng giá trị ${totalAmount.toLocaleString('vi-VN')} VNĐ.`,
          notification_type: 'NEW_REQUEST',
          reference_type: 'IMPORT_RECEIPT',
          reference_id: createdReceipt.id,
        },
        t
      );

      await AuthService.logAudit({
        user_id: actor.id,
        action: 'CREATE_IMPORT_RECEIPT',
        module: 'IMPORT',
        entity_type: 'ImportReceipt',
        entity_id: createdReceipt.id,
        description: `Tạo phiếu nhập kho ${receipt_code} (${preparedDetails.length} dòng hàng)`,
      });

      return createdReceipt;
    });
  }

  /**
   * Phê duyệt hoặc Từ chối phiếu nhập kho (NK06, QĐ11)
   */
  static async approveOrReject(id, { action, reject_reason }, actor) {
    const receipt = await ImportReceipt.findByPk(id);
    if (!receipt) {
      throw AppError.notFound('Không tìm thấy phiếu nhập kho');
    }

    if (!['DRAFT', 'PENDING'].includes(receipt.status)) {
      throw AppError.badRequest(
        `Chỉ có thể phê duyệt/từ chối phiếu ở trạng thái DRAFT hoặc PENDING (Hiện tại: ${receipt.status})`
      );
    }

    if (action === 'REJECT') {
      if (!reject_reason) {
        throw AppError.badRequest('Vui lòng nhập lý do từ chối phiếu nhập kho');
      }

      await receipt.update({
        status: 'REJECTED',
        approved_by: actor.id,
        approved_at: new Date(),
        reject_reason,
      });

      await NotificationService.createNotification({
        user_id: receipt.created_by,
        title: `Phiếu nhập kho ${receipt.receipt_code} bị từ chối`,
        message: `Lý do từ chối: ${reject_reason}`,
        notification_type: 'APPROVAL_RESULT',
        reference_type: 'IMPORT_RECEIPT',
        reference_id: receipt.id,
      });

      return ImportReceiptService.getImportReceiptById(id);
    }

    await receipt.update({
      status: 'APPROVED',
      approved_by: actor.id,
      approved_at: new Date(),
      reject_reason: null,
    });

    await NotificationService.createNotification({
      user_id: receipt.created_by,
      title: `Phiếu nhập kho ${receipt.receipt_code} đã được phê duyệt`,
      message: `Phiếu nhập kho ${receipt.receipt_code} đã được duyệt bởi ${actor.full_name}. Vui lòng xác nhận nhận hàng để ghi tăng tồn kho.`,
      notification_type: 'APPROVAL_RESULT',
      reference_type: 'IMPORT_RECEIPT',
      reference_id: receipt.id,
    });

    return ImportReceiptService.getImportReceiptById(id);
  }

  /**
   * Xác nhận nhận hàng thực tế & Ghi sổ tăng tồn kho / Tạo hồ sơ thiết bị (NK07, NK08, QĐ03)
   */
  static async confirmReceiveAndPostStock(id, payload = {}, actor) {
    const receipt = await ImportReceipt.findByPk(id, {
      include: [{ model: ImportReceiptDetail, as: 'details' }],
    });

    if (!receipt) {
      throw AppError.notFound('Không tìm thấy phiếu nhập kho');
    }

    if (receipt.status === 'COMPLETED') {
      throw AppError.conflict('Phiếu nhập kho này đã được xác nhận ghi sổ trước đó');
    }

    if (receipt.status !== 'APPROVED') {
      throw AppError.badRequest(
        'Theo quy tắc QĐ03, chỉ phiếu nhập đã được phê duyệt (APPROVED) mới được xác nhận nhập kho và ghi tăng tồn'
      );
    }

    const createdEquipments = [];
    const stockUpdates = [];

    await sequelize.transaction(async (t) => {
      let updatedTotalAmount = 0;

      for (const detail of receipt.details) {
        const overrideItem = (payload.details_actual || []).find(
          (d) => Number(d.detail_id) === Number(detail.id)
        );
        const qtyActual =
          overrideItem?.quantity_actual !== undefined
            ? Number(overrideItem.quantity_actual)
            : Number(detail.quantity_actual || detail.quantity_planned);

        const lineTotal = qtyActual * Number(detail.unit_price || 0);
        updatedTotalAmount += lineTotal;

        await detail.update(
          {
            quantity_actual: qtyActual,
            total_price: lineTotal,
            condition_note: overrideItem?.condition_note ?? detail.condition_note,
          },
          { transaction: t }
        );

        // Xử lý mặt hàng là VẬT TƯ TIÊU HAO
        if (detail.item_type === 'SUPPLY' && detail.supply_id && qtyActual > 0) {
          let lotRecord = null;
          if (detail.lot_number || detail.expiry_date) {
            lotRecord = await SupplyLot.create(
              {
                lot_number: detail.lot_number || generateCode('LOT'),
                supply_id: detail.supply_id,
                warehouse_id: receipt.warehouse_id,
                storage_location_id: detail.storage_location_id || null,
                supplier_id: receipt.supplier_id || null,
                import_receipt_id: receipt.id,
                manufacturing_date: detail.manufacturing_date || null,
                expiry_date: detail.expiry_date || null,
                initial_quantity: qtyActual,
                remaining_quantity: qtyActual,
                unit_price: detail.unit_price,
                status: 'AVAILABLE',
              },
              { transaction: t }
            );
          }

          let stock = await InventoryStock.findOne({
            where: {
              warehouse_id: receipt.warehouse_id,
              supply_id: detail.supply_id,
            },
            lock: t.LOCK.UPDATE,
            transaction: t,
          });

          if (!stock) {
            stock = await InventoryStock.create(
              {
                warehouse_id: receipt.warehouse_id,
                supply_id: detail.supply_id,
                storage_location_id: detail.storage_location_id || null,
                quantity: 0,
                reserved_quantity: 0,
                available_quantity: 0,
              },
              { transaction: t }
            );
          }

          const qtyBefore = Number(stock.quantity);
          const qtyAfter = qtyBefore + qtyActual;

          await stock.update(
            {
              quantity: qtyAfter,
              available_quantity: Number(stock.available_quantity) + qtyActual,
              last_updated_at: new Date(),
            },
            { transaction: t }
          );

          await StockTransaction.create(
            {
              transaction_code: `${generateCode('GDK')}-${detail.id}`,
              warehouse_id: receipt.warehouse_id,
              supply_id: detail.supply_id,
              lot_id: lotRecord?.id || null,
              transaction_type: 'IMPORT',
              quantity_change: qtyActual,
              quantity_before: qtyBefore,
              quantity_after: qtyAfter,
              unit_price: detail.unit_price,
              reference_type: 'IMPORT_RECEIPT',
              reference_code: receipt.receipt_code,
              reference_id: receipt.id,
              reason: `Nhập kho theo phiếu ${receipt.receipt_code}`,
              performed_by: actor.id,
              approved_by: receipt.approved_by,
            },
            { transaction: t }
          );

          stockUpdates.push({ supply_id: detail.supply_id, qtyBefore, qtyAfter });
        }

        // Xử lý mặt hàng là THIẾT BỊ (Tạo hồ sơ thiết bị theo từng chiếc - QĐ01, section 4.1 bước 5)
        if (detail.item_type === 'EQUIPMENT' && qtyActual > 0) {
          const serialList = Array.isArray(detail.serial_numbers_json)
            ? detail.serial_numbers_json
            : [];

          const purchaseDate = receipt.invoice_date || new Date().toISOString().slice(0, 10);
          const warrantyMonths = Number(detail.warranty_months) || 12;
          const warrantyDate = new Date();
          warrantyDate.setMonth(warrantyDate.getMonth() + warrantyMonths);

          for (let i = 0; i < qtyActual; i += 1) {
            const eqCode = `${generateCode('TB')}-${detail.id}${i + 1}`;
            const serialNo = serialList[i] || `SN-${eqCode}`;
            const qrCode = `QR-${eqCode}`;

            const newEquipment = await Equipment.create(
              {
                equipment_code: eqCode,
                name: detail.item_name,
                category_id: detail.equipment_category_id || 1,
                unit_id: detail.unit_id,
                supplier_id: receipt.supplier_id || null,
                school_year_id: receipt.school_year_id || null,
                serial_number: serialNo,
                qr_code: qrCode,
                brand: detail.brand || null,
                model: detail.model || null,
                specifications: detail.specifications || null,
                purchase_date: purchaseDate,
                warranty_until: warrantyDate.toISOString().slice(0, 10),
                origin_price: detail.unit_price,
                depreciation_years: detail.depreciation_years || 5,
                accumulated_depreciation: 0,
                residual_value: detail.unit_price,
                status: 'AVAILABLE',
                condition_status: 'GOOD',
                warehouse_id: receipt.warehouse_id,
                storage_location_id: detail.storage_location_id || null,
                notes: `Nhập từ phiếu ${receipt.receipt_code}`,
              },
              { transaction: t }
            );

            await EquipmentHistory.create(
              {
                equipment_id: newEquipment.id,
                event_type: 'IMPORT',
                reference_code: receipt.receipt_code,
                reference_id: receipt.id,
                from_status: null,
                to_status: 'AVAILABLE',
                to_location: `Kho ID #${receipt.warehouse_id}`,
                performed_by: actor.id,
                description: `Nhập kho thiết bị mới từ phiếu nhập ${receipt.receipt_code}`,
              },
              { transaction: t }
            );

            createdEquipments.push(newEquipment);
          }
        }
      }

      await receipt.update(
        {
          total_amount: updatedTotalAmount,
          status: 'COMPLETED',
          received_by: actor.id,
          received_at: new Date(),
          notes: payload.notes ? `${receipt.notes || ''}\n${payload.notes}` : receipt.notes,
        },
        { transaction: t }
      );

      await AuthService.logAudit({
        user_id: actor.id,
        action: 'CONFIRM_IMPORT_RECEIPT',
        module: 'IMPORT',
        entity_type: 'ImportReceipt',
        entity_id: receipt.id,
        description: `Xác nhận nhận hàng và ghi sổ phiếu nhập ${receipt.receipt_code}. Tạo mới ${createdEquipments.length} thiết bị, cập nhật ${stockUpdates.length} mã vật tư.`,
      });
    });

    return {
      receipt: await ImportReceiptService.getImportReceiptById(id),
      createdEquipmentsCount: createdEquipments.length,
      stockUpdatesCount: stockUpdates.length,
    };
  }

  /**
   * Hủy phiếu nhập chưa ghi sổ (NK10: Phiếu đã ghi sổ COMPLETED không được hủy trực tiếp)
   */
  static async cancelImportReceipt(id, reason, actor) {
    const receipt = await ImportReceipt.findByPk(id);
    if (!receipt) {
      throw AppError.notFound('Không tìm thấy phiếu nhập kho');
    }

    if (receipt.status === 'COMPLETED') {
      throw AppError.badRequest(
        'Phiếu nhập đã ghi sổ tăng tồn kho (COMPLETED) không thể hủy trực tiếp; vui lòng lập chứng từ điều chỉnh tồn kho (NK10)'
      );
    }

    await receipt.update({
      status: 'CANCELLED',
      reject_reason: reason || 'Hủy phiếu theo yêu cầu',
    });

    return ImportReceiptService.getImportReceiptById(id);
  }
}

export default ImportReceiptService;

