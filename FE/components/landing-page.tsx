'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Box,
  ArrowRight,
  ShieldCheck,
  QrCode,
  Package,
  ArrowDownToLine,
  Repeat,
  ArrowLeftRight,
  Wrench,
  ClipboardCheck,
  BarChart3,
  CheckCircle2,
  Lock,
  Building2,
  ChevronRight,
  LogIn,
  Sparkles,
  UserCheck,
  FileCheck2,
  Headphones,
  KeyRound,
  Eye,
  EyeOff,
  X,
} from 'lucide-react';
import { useAuth } from '@/lib/auth-context';

export function LandingPage({ onGoToApp }: { onGoToApp?: () => void }) {
  const { user, login } = useAuth();
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [loginError, setLoginError] = useState('');

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setSubmitting(true);
    try {
      await login(identifier.trim(), password.trim());
      setShowLoginModal(false);
      if (onGoToApp) onGoToApp();
    } catch (err: any) {
      setLoginError(err.message || 'Thông tin đăng nhập không chính xác. Vui lòng kiểm tra lại.');
    } finally {
      setSubmitting(false);
    }
  };

  const OPERATIONAL_HIGHLIGHTS = [
    {
      title: 'Định danh QR 100%',
      subtitle: 'Quản lý lý lịch & vị trí từng thiết bị theo thời gian thực',
      icon: QrCode,
      iconBg: 'bg-blue-100/80 text-blue-700',
    },
    {
      title: 'Kiểm soát Tồn kho Đa điểm',
      subtitle: 'Theo dõi vật tư theo lô, hạn dùng & định mức cảnh báo',
      icon: Package,
      iconBg: 'bg-emerald-100/80 text-emerald-700',
    },
    {
      title: 'Phê duyệt Điện tử Đa cấp',
      subtitle: 'Quy trình xét duyệt minh bạch từ Tổ bộ môn đến Ban Giám hiệu',
      icon: FileCheck2,
      iconBg: 'bg-amber-100/80 text-amber-700',
    },
    {
      title: 'Chuẩn Kế toán Tài sản Công',
      subtitle: 'Tự động trích khấu hao, hạch toán sửa chữa & quyết toán thanh lý',
      icon: BarChart3,
      iconBg: 'bg-purple-100/80 text-purple-700',
    },
  ];

  const CORE_MODULES = [
    {
      code: 'TÀI SẢN CỐ ĐỊNH',
      title: 'Hồ sơ Thiết bị & Mã QR',
      desc: 'Theo dõi định danh từng chiếc, in nhãn QR Code tra cứu tại hiện trường, tự động tính khấu hao đường thẳng và lưu vết lịch sử vòng đời.',
      icon: QrCode,
      color: 'from-blue-500 to-indigo-600',
      badge: 'Định danh từng chiếc',
    },
    {
      code: 'VẬT TƯ TIÊU HAO',
      title: 'Vật tư Tiêu hao & Đa kho',
      desc: 'Quản lý số lượng theo đơn vị tính, theo dõi từng lô hàng có hạn sử dụng, tự động cảnh báo tồn kho dưới định mức và thẻ kho chi tiết.',
      icon: Package,
      color: 'from-emerald-500 to-teal-600',
      badge: 'Theo dõi Lô & HSD',
    },
    {
      code: 'NHẬP KHO & CẤP PHÁT',
      title: 'Nhập kho & Cấp phát',
      desc: 'Lập phiếu nhập đa nguồn (mua sắm, tài trợ, cấp trên cấp), phê duyệt đa cấp, tự động ghi tăng tồn kho và bàn giao đưa vào phòng học.',
      icon: ArrowDownToLine,
      color: 'from-amber-500 to-orange-600',
      badge: 'Quy trình khép kín',
    },
    {
      code: 'KHAI THÁC DẠY HỌC',
      title: 'Mượn – Trả Chống Trùng Lịch',
      desc: 'Kiểm tra lịch mượn thời gian thực theo từng tiết học, xác nhận bàn giao phụ kiện đi kèm, hoàn trả và tự động lập phiếu báo hỏng khi có sự cố.',
      icon: Repeat,
      color: 'from-violet-500 to-purple-600',
      badge: 'Chống trùng lịch tự động',
    },
    {
      code: 'ĐIỀU CHUYỂN NỘI BỘ',
      title: 'Điều chuyển Vị trí Nội bộ',
      desc: 'Lập đề xuất điều chuyển thiết bị giữa các phòng học, phòng thực hành bộ môn và kho; tự động cập nhật vị trí và cán bộ phụ trách mới.',
      icon: ArrowLeftRight,
      color: 'from-cyan-500 to-blue-600',
      badge: 'Cập nhật vị trí tức thì',
    },
    {
      code: 'BẢO TRÌ & SỬA CHỮA',
      title: 'Báo hỏng, Sửa chữa & Bảo trì',
      desc: 'Tiếp nhận báo hỏng từ giáo viên, phân loại mức độ ưu tiên, quản lý chi phí linh kiện thay thế và nghiệm thu kỹ thuật trước khi đưa lại dạy học.',
      icon: Wrench,
      color: 'from-rose-500 to-red-600',
      badge: 'Quản lý chi phí chi tiết',
    },
    {
      code: 'KIỂM KÊ ĐỊNH KỲ',
      title: 'Kiểm kê Đối chiếu Tự động',
      desc: 'Chốt số liệu sổ sách theo phạm vi kiểm kê, quét mã QR kiểm đếm thực tế tại phòng học và đồng bộ điều chỉnh tồn kho sau khi phê duyệt.',
      icon: ClipboardCheck,
      color: 'from-sky-500 to-indigo-600',
      badge: 'Quét QR kiểm đếm',
    },
    {
      code: 'KẾ TOÁN & THANH LÝ',
      title: 'Báo cáo Khấu hao & Thanh lý',
      desc: 'Báo cáo tổng hợp nguyên giá, hao mòn lũy kế, lập hội đồng thẩm định thanh lý tài sản hết khấu hao và kết xuất biểu mẫu báo cáo chuẩn.',
      icon: BarChart3,
      color: 'from-indigo-500 to-slate-800',
      badge: 'Chuẩn kế toán GD&ĐT',
    },
  ];

  const LIFECYCLE_STEPS = [
    {
      step: '01',
      name: 'Kế hoạch & Nhập kho',
      code: 'GIAI ĐOẠN 1',
      desc: 'Tiếp nhận trang thiết bị, đối chiếu chứng từ hóa đơn, kiểm tra chất lượng và lập phiếu nhập kho chính thức.',
    },
    {
      step: '02',
      name: 'Cấp phát & Bàn giao',
      code: 'GIAI ĐOẠN 2',
      desc: 'Xuất kho phân bổ cho các phòng học, phòng thí nghiệm bộ môn theo định mức và ký xác nhận biên bản bàn giao.',
    },
    {
      step: '03',
      name: 'Khai thác & Mượn trả',
      code: 'GIAI ĐOẠN 3',
      desc: 'Giáo viên đăng ký mượn thiết bị phục vụ tiết dạy; hệ thống kiểm soát lịch trình và tình trạng thiết bị khi hoàn trả.',
    },
    {
      step: '04',
      name: 'Điều chuyển & Bố trí',
      code: 'GIAI ĐOẠN 4',
      desc: 'Luân chuyển tài sản linh hoạt giữa các đơn vị, phòng ban trong trường nhằm tối ưu hiệu suất khai thác sử dụng.',
    },
    {
      step: '05',
      name: 'Bảo trì & Sửa chữa',
      code: 'GIAI ĐOẠN 5',
      desc: 'Bảo dưỡng định kỳ, khắc phục sự cố hư hỏng, theo dõi chi phí sửa chữa và nghiệm thu kỹ thuật chặt chẽ.',
    },
    {
      step: '06',
      name: 'Kiểm kê & Thanh lý',
      code: 'GIAI ĐOẠN 6',
      desc: 'Tổng kiểm kê tài sản định kỳ cuối năm học, xử lý chênh lệch và thanh lý tài sản hư hỏng không còn khả năng khắc phục.',
    },
  ];

  const ORGANIZATION_ROLES = [
    {
      roleBadge: 'Ban Giám hiệu',
      scopeBadge: 'Thẩm quyền Phê duyệt',
      title: 'Hiệu trưởng & Phó Hiệu trưởng',
      unit: 'Ban Giám hiệu Nhà trường',
      desc: 'Giám sát tổng thể hiện trạng và giá trị tài sản toàn trường; phê duyệt các đề nghị nhập kho, cấp phát, điều chuyển, biên bản kiểm kê và quyết định thanh lý tài sản.',
      highlight: false,
    },
    {
      roleBadge: 'Tổ Thiết bị – Thủ kho',
      scopeBadge: 'Vận hành Kho & Tài sản',
      title: 'Cán bộ Thiết bị & Thủ kho',
      unit: 'Phòng Hành chính – Quản trị & Thiết bị',
      desc: 'Thực hiện nghiệp vụ nhập – xuất kho, dán nhãn định danh QR, bàn giao thiết bị mượn – trả hàng ngày, tổ chức kiểm đếm thực tế và điều phối bảo trì sửa chữa.',
      highlight: false,
    },
    {
      roleBadge: 'Bộ phận Kế toán',
      scopeBadge: 'Kiểm soát Giá trị & Khấu hao',
      title: 'Kế toán Tài sản & Tài chính',
      unit: 'Phòng Tài chính – Kế toán',
      desc: 'Đối soát chứng từ mua sắm, theo dõi nguyên giá, tính toán hao mòn/khấu hao lũy kế hàng năm, kiểm soát chi phí sửa chữa và hạch toán thu hồi thanh lý.',
      highlight: false,
    },
    {
      roleBadge: 'Giáo viên Bộ môn',
      scopeBadge: 'Khai thác & Giảng dạy',
      title: 'Giáo viên & Cán bộ Nhân viên',
      unit: 'Hội đồng Sư phạm Nhà trường',
      desc: 'Tra cứu thiết bị dạy học, đăng ký lịch mượn trực tuyến theo tiết giảng, gửi đề nghị cấp phát vật tư thực hành và thông báo sự cố hỏng hóc tại phòng học.',
      highlight: false,
    },
    {
      roleBadge: 'Tổ trưởng Chuyên môn',
      scopeBadge: 'Quản lý Cấp Bộ môn',
      title: 'Trưởng Bộ môn / Trưởng Phòng',
      unit: 'Các Tổ Chuyên môn & Phòng Thực hành',
      desc: 'Xác nhận nhu cầu cấp phát thiết bị và vật tư tiêu hao của giáo viên trong tổ trước khi trình Ban Giám hiệu; phối hợp kiểm kê tài sản thuộc bộ môn quản lý.',
      highlight: false,
    },
    {
      roleBadge: 'Quản trị Hệ thống',
      scopeBadge: 'Cấu hình & An toàn TT',
      title: 'Quản trị viên Hệ thống (IT Admin)',
      unit: 'Bộ phận Công nghệ Thông tin',
      desc: 'Thiết lập danh mục dùng chung (năm học, phòng học, kho chứa, nhà cung cấp), quản lý tài khoản người dùng, phân quyền chức năng và giám sát nhật ký hệ thống.',
      highlight: false,
    },
  ];

  const BUSINESS_RULES = [
    {
      code: 'TIÊU CHUẨN 01',
      title: 'Định danh Thiết bị duy nhất',
      desc: 'Mỗi chiếc thiết bị có mã định danh, số Serial và mã QR riêng biệt, theo dõi xuyên suốt từ khi tiếp nhận đến khi thanh lý.',
    },
    {
      code: 'TIÊU CHUẨN 02',
      title: 'Kiểm soát Tồn kho chặt chẽ',
      desc: 'Phiếu nhập chỉ ghi tăng tồn khi đã được phê duyệt. Hệ thống tự động chặn xuất kho vượt quá số lượng khả dụng thực tế.',
    },
    {
      code: 'TIÊU CHUẨN 03',
      title: 'Chống trùng lịch Mượn thiết bị',
      desc: 'Tự động kiểm tra xung đột thời gian thực; đảm bảo một thiết bị không bị đăng ký trùng lặp giữa các tiết học cùng khung giờ.',
    },
    {
      code: 'TIÊU CHUẨN 04',
      title: 'Kiểm kê & Đồng bộ tự động',
      desc: 'Sau khi Ban Giám hiệu phê duyệt biên bản kiểm kê, hệ thống tự động cân bằng tồn kho và cập nhật vị trí thực tế của thiết bị.',
    },
    {
      code: 'TIÊU CHUẨN 05',
      title: 'Bảo toàn Lịch sử Giao dịch',
      desc: 'Áp dụng cơ chế lưu trữ an toàn đối với danh mục và hồ sơ đã phát sinh chứng từ, phục vụ công tác tra cứu và thanh kiểm tra.',
    },
    {
      code: 'TIÊU CHUẨN 06',
      title: 'Chuẩn hóa Báo cáo Khấu hao',
      desc: 'Tính toán hao mòn tài sản cố định theo phương pháp đường thẳng đúng quy định, hỗ trợ kết xuất biểu mẫu kiểm toán nhanh chóng.',
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans antialiased selection:bg-blue-600 selection:text-white">
      {/* ==================== NAVBAR ==================== */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200/80 transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3 group">
            <span className="flex size-10 items-center justify-center rounded-xl bg-blue-600 text-white shadow-md shadow-blue-600/25 group-hover:scale-105 transition-transform">
              <Box className="size-5" strokeWidth={2.5} />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-bold tracking-tight text-slate-900">
                  EduAsset <span className="text-blue-600">Enterprise</span>
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-blue-50 text-blue-700 border border-blue-200">
                  Cổng Nội Bộ
                </span>
              </div>
              <span className="text-[11px] font-medium text-slate-500 block">
                Hệ thống Quản lý Thiết bị & Vật tư Trường học
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-xs font-semibold text-slate-600">
            <a href="#features" className="hover:text-blue-600 transition-colors">
              Phân hệ nghiệp vụ
            </a>
            <a href="#workflow" className="hover:text-blue-600 transition-colors">
              Quy trình vận hành
            </a>
            <a href="#roles" className="hover:text-blue-600 transition-colors">
              Cơ cấu phân quyền
            </a>
            <a href="#standards" className="hover:text-blue-600 transition-colors">
              Tiêu chuẩn quản lý
            </a>
          </nav>

          <div className="flex items-center gap-3">
            {user ? (
              <div className="flex items-center gap-2.5">
                <div className="hidden sm:block text-right">
                  <div className="text-xs font-bold text-slate-800">{user.full_name}</div>
                  <div className="text-[10px] text-blue-600 font-semibold uppercase">
                    {user.role?.name || user.role_id}
                  </div>
                </div>
                <Link
                  href="/thiet-bi"
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm transition-all shadow-blue-600/20"
                >
                  <span>Bàn làm việc</span>
                  <ArrowRight className="size-3.5" />
                </Link>
              </div>
            ) : (
              <button
                onClick={() => setShowLoginModal(true)}
                className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm transition-all shadow-blue-600/20"
              >
                <LogIn className="size-3.5" />
                <span>Đăng nhập hệ thống</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* ==================== HERO SECTION ==================== */}
      <section className="relative overflow-hidden pt-12 pb-20 md:pt-20 md:pb-28">
        <div className="absolute inset-0 bg-gradient-to-b from-blue-50/70 via-white to-slate-50 -z-10" />
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[350px] bg-blue-400/10 blur-[120px] rounded-full -z-10" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-50 border border-blue-200/80 text-blue-700 text-xs font-semibold shadow-xs">
              <Sparkles className="size-3.5 text-blue-600" />
              <span>Chuyển Đổi Số Giáo Dục • Quản Lý Cơ Sở Vật Chất Chuẩn Quốc Gia</span>
            </div>

            <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-slate-900 tracking-tight leading-tight md:leading-tight">
              Quản Lý Toàn Diện <span className="text-blue-600">Thiết Bị, Vật Tư</span> & Tài Sản Trường Học
            </h1>

            <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl mx-auto">
              Nền tảng quản trị tập trung xuyên suốt từ <b>Mua sắm, Nhập kho, Cấp phát, Mượn – Trả, Sửa chữa, Kiểm kê đến Thanh lý</b>. Giám sát định danh từng thiết bị qua mã QR, tự động tính toán hao mòn và minh bạch hóa quy trình phê duyệt.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3.5 pt-2">
              <button
                onClick={() => setShowLoginModal(true)}
                className="flex items-center gap-2 px-6 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold shadow-md shadow-blue-600/25 hover:shadow-lg transition-all"
              >
                <span>Đăng nhập Cổng thông tin</span>
                <ArrowRight className="size-4" />
              </button>
              <a
                href="#features"
                className="flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold border border-slate-200/90 shadow-xs transition-all"
              >
                <span>Tìm hiểu các phân hệ nghiệp vụ</span>
              </a>
            </div>

            {/* Operational Standards Pill */}
            <div className="pt-6 inline-flex flex-wrap items-center justify-center gap-5 text-xs text-slate-500 border-t border-slate-200/60 max-w-2xl mx-auto">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="size-4 text-emerald-600" />
                Định danh QR từng thiết bị
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="size-4 text-emerald-600" />
                Quản lý vật tư theo lô & hạn dùng
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="size-4 text-emerald-600" />
                Phê duyệt điện tử đa cấp
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="size-4 text-emerald-600" />
                Khấu hao & kiểm toán tự động
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== OPERATIONAL HIGHLIGHTS BANNER ==================== */}
      <section className="py-12 bg-white border-y border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {OPERATIONAL_HIGHLIGHTS.map((item, index) => {
              const Icon = item.icon;
              return (
                <div
                  key={index}
                  className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-start gap-4 hover:border-blue-300 transition-colors"
                >
                  <div className={`size-12 rounded-xl ${item.iconBg} flex items-center justify-center shrink-0`}>
                    <Icon className="size-6" />
                  </div>
                  <div>
                    <div className="text-base font-black text-slate-900 leading-snug">{item.title}</div>
                    <div className="text-xs text-slate-500 font-medium mt-1 leading-relaxed">{item.subtitle}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ==================== CORE MODULES (FEATURES) ==================== */}
      <section id="features" className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-14">
          <span className="text-xs font-bold uppercase tracking-wider text-blue-600 block mb-2">
            Hệ Sinh Thái Nghiệp Vụ Đồng Bộ
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Giải Quyết Toàn Bộ Nghiệp Vụ Quản Lý Tài Sản Trường Học
          </h2>
          <p className="text-sm text-slate-600 mt-3">
            Chuẩn hóa quy trình quản lý trang thiết bị dạy học, phòng thực hành bộ môn và kho vật tư tiêu hao theo quy định hiện hành.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {CORE_MODULES.map((m, idx) => {
            const Icon = m.icon;
            return (
              <div
                key={idx}
                className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs hover:shadow-md hover:border-blue-400 transition-all flex flex-col justify-between group"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="size-11 rounded-xl flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
                      <div className={`size-11 rounded-xl bg-gradient-to-br ${m.color} flex items-center justify-center text-white`}>
                        <Icon className="size-5" />
                      </div>
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-600">
                      {m.code}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-slate-900 group-hover:text-blue-600 transition-colors mb-2">
                    {m.title}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed mb-4">{m.desc}</p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] font-semibold text-blue-600">
                  <span>{m.badge}</span>
                  <ChevronRight className="size-3.5 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ==================== WORKFLOW LIFECYCLE ==================== */}
      <section id="workflow" className="py-20 bg-slate-900 text-white relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-400 block mb-2">
              Chu Trình Khép Kín 6 Bước
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              Quản Trị Vòng Đời Thiết Bị & Tài Sản Từ Khi Tiếp Nhận Đến Thanh Lý
            </h2>
            <p className="text-sm text-slate-400 mt-3">
              Mỗi thiết bị khi đưa vào nhà trường đều được gắn mã định danh và giám sát chặt chẽ qua từng giai đoạn, chống thất thoát và lãng phí.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {LIFECYCLE_STEPS.map((s, idx) => (
              <div
                key={idx}
                className="bg-slate-800/80 rounded-2xl border border-slate-700/80 p-6 flex flex-col justify-between hover:border-blue-500 transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-2xl font-black font-mono text-blue-400">{s.step}</span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-700 text-slate-300">
                      {s.code}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-white mb-2">{s.name}</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">{s.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== ORGANIZATIONAL ROLES (RBAC) ==================== */}
      <section id="roles" className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-14">
          <span className="text-xs font-bold uppercase tracking-wider text-blue-600 block mb-2">
            Phân Quyền Theo Chức Trách Công Tác
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Phối Hợp Liên Phòng Ban Minh Bạch & Chặt Chẽ
          </h2>
          <p className="text-sm text-slate-600 mt-3">
            Mỗi cán bộ, giáo viên và nhân viên khi đăng nhập được phân quyền đúng phạm vi nghiệp vụ chuyên môn, bảo đảm nguyên tắc tách bạch giữa người đề xuất, người phê duyệt và người quản lý kho.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {ORGANIZATION_ROLES.map((role, index) => (
            <div
              key={index}
              className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs hover:border-blue-500 hover:shadow-sm transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3.5">
                  <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 text-xs font-bold">
                    {role.roleBadge}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    {role.scopeBadge}
                  </span>
                </div>

                <h4 className="text-base font-bold text-slate-900">{role.title}</h4>
                <p className="text-xs font-semibold text-blue-600 mt-0.5 flex items-center gap-1.5">
                  <Building2 className="size-3.5 shrink-0" />
                  <span>{role.unit}</span>
                </p>

                <p className="text-xs text-slate-600 mt-3 leading-relaxed">
                  {role.desc}
                </p>
              </div>

              <button
                onClick={() => setShowLoginModal(true)}
                className="mt-5 w-full flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-blue-600 hover:text-white text-slate-700 text-xs font-bold transition-colors"
              >
                <LogIn className="size-3.5" />
                <span>Đăng nhập với vai trò này</span>
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* ==================== BUSINESS RULES COMPLIANCE ==================== */}
      <section id="standards" className="py-20 bg-slate-100/70 border-t border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-14">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-600 block mb-2">
              Tính Chặt Chẽ & Chuẩn Mực Nghiệp Vụ
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Các Nguyên Tắc Kiểm Soát Nội Bộ Tự Động
            </h2>
            <p className="text-sm text-slate-600 mt-3">
              Hệ thống kiểm soát tự động các ràng buộc nghiệp vụ nhằm ngăn ngừa sai sót số liệu và đảm bảo tính chính xác của hồ sơ tài sản.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {BUSINESS_RULES.map((r, idx) => (
              <div key={idx} className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs">
                <div className="flex items-center gap-2 mb-2.5">
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-700">
                    {r.code}
                  </span>
                  <h4 className="text-sm font-bold text-slate-900">{r.title}</h4>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{r.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== CTA BANNER ==================== */}
      <section className="py-20 bg-blue-600 text-white relative overflow-hidden">
        <div className="max-w-5xl mx-auto px-4 text-center space-y-6">
          <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-white">
            Cổng Thông Tin Quản Lý Thiết Bị & Vật Tư Trường Học
          </h2>
          <p className="text-sm sm:text-base text-blue-100 max-w-2xl mx-auto leading-relaxed">
            Đăng nhập bằng tài khoản cán bộ, giáo viên đã được cấp phát để thực hiện các nghiệp vụ quản lý kho, đăng ký mượn thiết bị giảng dạy và phê duyệt chứng từ điện tử.
          </p>

          <div className="pt-2">
            <button
              onClick={() => setShowLoginModal(true)}
              className="px-8 py-4 rounded-xl bg-white text-blue-600 font-bold text-sm shadow-xl hover:bg-blue-50 transition-all hover:scale-105"
            >
              Đăng nhập Hệ thống Quản lý
            </button>
          </div>
        </div>
      </section>

      {/* ==================== FOOTER ==================== */}
      <footer className="bg-slate-950 text-slate-400 py-12 text-xs border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-white font-bold text-base">
                <Box className="size-5 text-blue-500" />
                <span>EduAsset Enterprise</span>
              </div>
              <p className="text-slate-400 leading-relaxed text-[11px]">
                Hệ thống Quản lý Thiết bị, Vật tư và Cơ sở Vật chất Trường học theo tiêu chuẩn hiện đại, minh bạch và an toàn thông tin.
              </p>
            </div>

            <div>
              <h5 className="font-bold text-white mb-3">Phân Hệ Nghiệp Vụ</h5>
              <ul className="space-y-2 text-[11px]">
                <li>Hồ sơ Thiết bị & Nhãn QR</li>
                <li>Vật tư Tiêu hao theo Lô & HSD</li>
                <li>Nhập kho & Cấp phát Đa cấp</li>
                <li>Mượn – Trả Chống Trùng Lịch</li>
              </ul>
            </div>

            <div>
              <h5 className="font-bold text-white mb-3">Kiểm Soát & Báo Cáo</h5>
              <ul className="space-y-2 text-[11px]">
                <li>Điều chuyển & Cập nhật vị trí</li>
                <li>Bảo trì & Hạch toán chi phí</li>
                <li>Kiểm kê Đối chiếu Tự động</li>
                <li>Báo cáo Khấu hao & Thanh lý</li>
              </ul>
            </div>

            <div>
              <h5 className="font-bold text-white mb-3">Hỗ Trợ Vận Hành</h5>
              <ul className="space-y-2 text-[11px]">
                <li>Phòng Hành chính – Quản trị</li>
                <li>Phòng Tài chính – Kế toán</li>
                <li>Tổ Quản lý Thiết bị – Thư viện</li>
                <li>Bộ phận Công nghệ Thông tin</li>
              </ul>
            </div>
          </div>

          <div className="pt-8 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px]">
            <div>© 2026 EduAsset Enterprise. Hệ thống Quản lý Thiết bị & Vật tư Trường học.</div>
            <div className="flex items-center gap-4 text-slate-500">
              <span>Chuẩn Ngành Giáo Dục</span>
              <span>•</span>
              <span>An Toàn Thông Tin</span>
              <span>•</span>
              <span>Đồng Bộ Thời Gian Thực</span>
            </div>
          </div>
        </div>
      </footer>

      {/* ==================== LOGIN MODAL ==================== */}
      {showLoginModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-4xl max-h-[92vh] overflow-y-auto grid lg:grid-cols-[1.15fr_1.15fr] overflow-hidden">
            {/* Cột trái: Form đăng nhập chính thức */}
            <div className="p-7 sm:p-9 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-slate-100">
              <div>
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-2.5">
                    <span className="flex size-9 items-center justify-center rounded-xl bg-blue-600 text-white">
                      <Box className="size-4.5" strokeWidth={2.5} />
                    </span>
                    <div>
                      <span className="text-base font-bold text-slate-900 block leading-none">
                        EduAsset Portal
                      </span>
                      <span className="text-[10px] text-slate-500 font-medium">
                        Cổng Xác Thực Tập Trung
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => setShowLoginModal(false)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 lg:hidden"
                  >
                    <X className="size-5" />
                  </button>
                </div>

                <h3 className="text-xl font-bold text-slate-900">Đăng nhập Hệ thống</h3>
                <p className="text-xs text-slate-500 mt-1">
                  Sử dụng tài khoản Email công vụ hoặc Mã cán bộ đã được nhà trường cấp phát.
                </p>

                {loginError && (
                  <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
                    {loginError}
                  </div>
                )}

                <form onSubmit={handleLoginSubmit} className="mt-6 space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Email công vụ / Tên đăng nhập / Mã cán bộ
                    </label>
                    <input
                      type="text"
                      required
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder="Nhập email hoặc tên đăng nhập..."
                      className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-xs font-semibold text-slate-700">Mật khẩu</label>
                    </div>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Nhập mật khẩu của bạn..."
                        className="w-full pl-3.5 pr-10 py-2.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        tabIndex={-1}
                        title={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 transition-colors p-0.5"
                      >
                        {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-600/20 transition-all disabled:opacity-60"
                  >
                    <LogIn className="size-4" />
                    <span>{submitting ? 'Đang xác thực thông tin...' : 'Đăng nhập vào Hệ thống'}</span>
                  </button>
                </form>
              </div>

              <div className="pt-6 mt-6 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
                <span className="flex items-center gap-1.5">
                  <Lock className="size-3.5 text-emerald-600" /> Kết nối mã hóa an toàn
                </span>
                <span>Phiên bản Enterprise</span>
              </div>
            </div>

            {/* Cột phải: Quy định & Hướng dẫn Truy cập Nội bộ */}
            <div className="bg-slate-50/90 p-7 sm:p-9 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2 text-blue-700">
                    <ShieldCheck className="size-5" />
                    <span className="text-xs font-bold uppercase tracking-wider">
                      Quy định & Hướng dẫn Truy cập
                    </span>
                  </div>
                  <button
                    onClick={() => setShowLoginModal(false)}
                    className="hidden lg:flex p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/60"
                  >
                    <X className="size-5" />
                  </button>
                </div>

                <p className="text-xs text-slate-600 mb-5 leading-relaxed">
                  Hệ thống Quản lý Thiết bị & Vật tư Trường học được phân quyền tự động dựa trên chức vụ và đơn vị công tác của từng cán bộ, giáo viên:
                </p>

                <div className="space-y-3">
                  <div className="p-3.5 rounded-xl bg-white border border-slate-200/80 flex items-start gap-3">
                    <span className="size-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 mt-0.5">
                      <UserCheck className="size-4" />
                    </span>
                    <div>
                      <h5 className="text-xs font-bold text-slate-800">Tự động nhận diện Vai trò công tác</h5>
                      <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                        Sau khi xác thực, hệ thống tự động mở không gian làm việc tương ứng: Ban Giám hiệu, Kế toán, Cán bộ Thiết bị/Thủ kho, Tổ trưởng bộ môn hoặc Giáo viên.
                      </p>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-white border border-slate-200/80 flex items-start gap-3">
                    <span className="size-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 mt-0.5">
                      <KeyRound className="size-4" />
                    </span>
                    <div>
                      <h5 className="text-xs font-bold text-slate-800">An toàn & Bảo mật tài khoản</h5>
                      <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                        Mọi thao tác lập phiếu, phê duyệt chứng từ và bàn giao tài sản đều được ghi nhận nhật ký điện tử phục vụ công tác kiểm tra, đối soát.
                      </p>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-white border border-slate-200/80 flex items-start gap-3">
                    <span className="size-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 mt-0.5">
                      <Headphones className="size-4" />
                    </span>
                    <div>
                      <h5 className="text-xs font-bold text-slate-800">Hỗ trợ cấp mới & Khôi phục mật khẩu</h5>
                      <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                        Trường hợp quên mật khẩu hoặc cần điều chỉnh phân quyền bộ môn, vui lòng liên hệ Quản trị viên hệ thống hoặc Phòng Hành chính – Quản trị.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-5 p-3.5 rounded-xl bg-blue-50/80 border border-blue-200/70 flex items-center justify-between text-[11px] text-slate-700">
                <div>
                  <span className="font-bold text-blue-900 block">Bộ phận Hỗ trợ Kỹ thuật & CNTT</span>
                  <span className="text-slate-600 text-[10px]">Giờ làm việc: Thứ Hai – Thứ Bảy (07:30 – 17:00)</span>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-white text-blue-700 font-bold text-[10px] border border-blue-200">
                  Trực tuyến
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
