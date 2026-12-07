'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Box, Eye, EyeOff, Headphones, KeyRound, Lock, LogIn, ShieldCheck, UserCheck } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiRequest } from '@/lib/api';

export function LoginScreen() {
  const { login } = useAuth();
  const router = useRouter();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Quên / Đặt lại mật khẩu
  const [resetMode, setResetMode] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [resetMessage, setResetMessage] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(identifier.trim(), password.trim());
      router.push('/');
    } catch (err: any) {
      setError(err.message || 'Thông tin đăng nhập không chính xác');
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setResetMessage('');
    setSubmitting(true);
    try {
      const res = await apiRequest('/auth/forgot-password', {
        method: 'POST',
        body: { email: resetEmail.trim() },
      });
      setResetToken(res.data.resetToken);
      setResetMessage('Đã xác thực địa chỉ email! Vui lòng nhập mật khẩu mới bên dưới để hoàn tất.');
    } catch (err: any) {
      setError(err.message || 'Không tìm thấy tài khoản gắn với địa chỉ email này');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await apiRequest('/auth/reset-password', {
        method: 'POST',
        body: { resetToken, newPassword },
      });
      setResetMessage('Đặt lại mật khẩu thành công! Bạn có thể đăng nhập ngay.');
      setResetToken('');
      setTimeout(() => setResetMode(false), 1200);
    } catch (err: any) {
      setError(err.message || 'Đặt lại mật khẩu không thành công');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f7fb] flex items-center justify-center p-4 text-[#172033]">
      <div className="w-full max-w-4xl grid lg:grid-cols-[1.08fr_1.12fr] bg-white rounded-2xl border border-[#e5eaf2] shadow-[0_16px_40px_rgba(20,35,60,0.07)] overflow-hidden">
        {/* Cột trái: Form đăng nhập */}
        <div className="p-7 sm:p-10 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-[#edf0f5]">
          <div>
            <div className="flex items-center gap-3 mb-7">
              <span className="flex size-10 items-center justify-center rounded-xl bg-[#1e4f86] text-white shadow-[0_6px_14px_rgba(30,79,134,.25)]">
                <Box className="size-5" strokeWidth={2.5} />
              </span>
              <div>
                <span className="block text-[17px] font-bold tracking-tight">EduAsset Enterprise</span>
                <span className="block text-[11px] font-medium uppercase tracking-widest text-[#667085]">
                  Quản lý Thiết bị & Vật tư Trường học
                </span>
              </div>
            </div>

            {!resetMode ? (
              <>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    Cổng Xác Thực Nội Bộ
                  </span>
                  <Link
                    href="/landing"
                    className="text-xs font-semibold text-blue-600 hover:text-blue-800 hover:underline"
                  >
                    Trang giới thiệu →
                  </Link>
                </div>
                <h1 className="text-[22px] font-bold tracking-tight text-[#172033]">
                  Đăng nhập Hệ thống
                </h1>
                <p className="mt-1 text-[13px] text-[#667085]">
                  Sử dụng tài khoản Email công vụ hoặc Mã cán bộ đã được nhà trường cấp phát.
                </p>

                {error && (
                  <div className="mt-4 rounded-lg bg-[#fdf0f1] border border-[#f5c2c7] px-3.5 py-2.5 text-[12px] font-medium text-[#b42318]">
                    {error}
                  </div>
                )}

                <form onSubmit={handleLogin} className="mt-6 space-y-4">
                  <div>
                    <label className="block text-[12px] font-semibold text-[#344054] mb-1.5">
                      Email công vụ / Tên đăng nhập / Mã cán bộ
                    </label>
                    <input
                      type="text"
                      required
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder="Nhập email hoặc tên đăng nhập..."
                      className="w-full rounded-lg border border-[#d0d5dd] px-3.5 py-2.5 text-[13px] outline-none focus:border-[#1e4f86] focus:ring-2 focus:ring-[#1e4f86]/15"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-[12px] font-semibold text-[#344054]">
                        Mật khẩu
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setResetMode(true);
                          setError('');
                          setResetMessage('');
                        }}
                        className="text-[11px] font-semibold text-[#1e5a99] hover:underline"
                      >
                        Quên mật khẩu?
                      </button>
                    </div>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Nhập mật khẩu của bạn..."
                        className="w-full rounded-lg border border-[#d0d5dd] pl-3.5 pr-10 py-2.5 text-[13px] outline-none focus:border-[#1e4f86] focus:ring-2 focus:ring-[#1e4f86]/15"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        tabIndex={-1}
                        title={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#98a2b3] hover:text-[#344054] transition-colors p-0.5"
                      >
                        {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full flex items-center justify-center gap-2 rounded-lg bg-[#1e4f86] px-4 py-2.5 text-[13px] font-semibold text-white shadow-sm hover:bg-[#163d69] disabled:opacity-60 transition"
                  >
                    <LogIn className="size-4" />
                    {submitting ? 'Đang xác thực thông tin...' : 'Đăng nhập vào Hệ thống'}
                  </button>
                </form>
              </>
            ) : (
              <div>
                <h2 className="text-[20px] font-bold text-[#172033] flex items-center gap-2">
                  <KeyRound className="size-5 text-[#1e5a99]" /> Khôi phục mật khẩu
                </h2>
                <p className="mt-1 text-[12px] text-[#667085]">
                  Nhập địa chỉ email tài khoản đã đăng ký để xác thực và đặt lại mật khẩu mới.
                </p>

                {error && (
                  <div className="mt-3 rounded-lg bg-[#fdf0f1] px-3 py-2 text-[12px] text-[#b42318]">
                    {error}
                  </div>
                )}
                {resetMessage && (
                  <div className="mt-3 rounded-lg bg-[#eef8f3] px-3 py-2 text-[12px] text-[#2b6e52]">
                    {resetMessage}
                  </div>
                )}

                {!resetToken ? (
                  <form onSubmit={handleForgotPassword} className="mt-4 space-y-3">
                    <div>
                      <label className="block text-[12px] font-semibold mb-1">Email tài khoản</label>
                      <input
                        type="email"
                        required
                        value={resetEmail}
                        onChange={(e) => setResetEmail(e.target.value)}
                        placeholder="Nhập địa chỉ email của bạn..."
                        className="w-full rounded-lg border border-[#d0d5dd] px-3 py-2 text-[13px]"
                      />
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="submit"
                        disabled={submitting}
                        className="flex-1 rounded-lg bg-[#1e4f86] px-4 py-2 text-[12px] font-semibold text-white"
                      >
                        Tiếp tục
                      </button>
                      <button
                        type="button"
                        onClick={() => setResetMode(false)}
                        className="rounded-lg border border-[#d0d5dd] px-3 py-2 text-[12px] font-medium"
                      >
                        Quay lại
                      </button>
                    </div>
                  </form>
                ) : (
                  <form onSubmit={handleResetPassword} className="mt-4 space-y-3">
                    <div>
                      <label className="block text-[12px] font-semibold mb-1">Mật khẩu mới</label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Tối thiểu 6 ký tự..."
                        className="w-full rounded-lg border border-[#d0d5dd] px-3 py-2 text-[13px]"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full rounded-lg bg-[#1e4f86] px-4 py-2 text-[12px] font-semibold text-white"
                    >
                      Xác nhận đặt lại mật khẩu
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>

          <div className="mt-8 pt-4 border-t border-[#edf0f5] flex items-center justify-between text-[11px] text-[#98a2b3]">
            <span className="flex items-center gap-1.5">
              <Lock className="size-3.5 text-[#4d9b7c]" /> Kết nối mã hóa an toàn
            </span>
            <span>Phiên bản Enterprise</span>
          </div>
        </div>

        {/* Cột phải: Quy định & Hướng dẫn Truy cập Hệ thống */}
        <div className="bg-[#f8fafd] p-7 sm:p-10 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-[#1e5a99] mb-3">
              <ShieldCheck className="size-5" />
              <span className="text-[12px] font-bold uppercase tracking-wider">
                Quy định & Hướng dẫn Truy cập Nội bộ
              </span>
            </div>
            <p className="text-[12px] text-[#667085] mb-5 leading-relaxed">
              Hệ thống Quản lý Thiết bị & Vật tư Trường học được thiết lập quyền hạn truy cập riêng biệt theo chức trách nhiệm vụ của từng phòng ban và tổ bộ môn:
            </p>

            <div className="space-y-3">
              <div className="rounded-xl border border-[#e2e8f0] bg-white p-3.5 flex items-start gap-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#edf4fb] text-[#1e5a99]">
                  <UserCheck className="size-4" />
                </span>
                <div>
                  <p className="text-[12px] font-bold text-[#172033]">Phân quyền tự động theo vị trí công tác</p>
                  <p className="text-[11px] text-[#667085] mt-0.5 leading-relaxed">
                    Giao diện làm việc tự động hiển thị đúng thẩm quyền của Ban Giám hiệu, Kế toán, Cán bộ Thiết bị/Thủ kho, Tổ trưởng chuyên môn hoặc Giáo viên.
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-[#e2e8f0] bg-white p-3.5 flex items-start gap-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#eef8f3] text-[#2b6e52]">
                  <KeyRound className="size-4" />
                </span>
                <div>
                  <p className="text-[12px] font-bold text-[#172033]">Bảo mật chứng từ & Nhật ký điện tử</p>
                  <p className="text-[11px] text-[#667085] mt-0.5 leading-relaxed">
                    Mọi thao tác lập phiếu, phê duyệt nhập xuất, điều chuyển và kiểm kê tài sản đều được lưu vết định danh thời gian thực.
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-[#e2e8f0] bg-white p-3.5 flex items-start gap-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#fef6ee] text-[#b96815]">
                  <Headphones className="size-4" />
                </span>
                <div>
                  <p className="text-[12px] font-bold text-[#172033]">Hỗ trợ cấp tài khoản & Khôi phục quyền</p>
                  <p className="text-[11px] text-[#667085] mt-0.5 leading-relaxed">
                    Cán bộ, giáo viên mới nhận công tác hoặc cần hỗ trợ kỹ thuật vui lòng liên hệ Quản trị viên hệ thống hoặc Phòng Hành chính – Quản trị.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 rounded-xl bg-[#edf4fb]/80 border border-[#d6e6f7] p-3.5 flex items-center justify-between text-[11px] text-[#344054]">
            <div>
              <p className="font-bold text-[#1e4f86]">Bộ phận Quản trị Hệ thống & Thiết bị Trường học</p>
              <p className="text-[10px] text-[#667085] mt-0.5">
                Hỗ trợ trực tuyến trong giờ hành chính (Thứ Hai – Thứ Bảy)
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-md bg-white text-[#1e4f86] font-bold text-[10px] border border-[#bfd8f2]">
              Đang hoạt động
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
