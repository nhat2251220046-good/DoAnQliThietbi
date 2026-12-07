'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { apiRequest, getStoredToken, setStoredToken } from './api';

export interface AuthUser {
  id: number;
  employee_code: string;
  username: string;
  email: string;
  full_name: string;
  phone?: string;
  position?: string;
  role_id: number;
  department_id?: number | null;
  status: string;
  avatar_url?: string | null;
  role?: {
    id: number;
    code: string;
    name: string;
    permissions?: Array<{
      id: number;
      code: string;
      name: string;
      module: string;
    }>;
  };
  department?: {
    id: number;
    code: string;
    name: string;
    type: string;
  } | null;
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  login: (identifier: string, password: string) => Promise<void>;
  quickSwitchAccount: (username: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  hasRole: (...roles: (string | string[])[]) => boolean;
  hasPermission: (...permCodes: (string | string[])[]) => boolean;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const DEMO_ACCOUNTS = [
  { username: 'admin', label: 'Quản trị viên (ADMIN)', name: 'Nguyễn Quốc Cường', roleCode: 'ADMIN' },
  { username: 'hieutruong', label: 'Ban Giám hiệu (PRINCIPAL)', name: 'TS. Trần Minh Đức', roleCode: 'PRINCIPAL' },
  { username: 'thukho', label: 'Nhân viên thiết bị / Thủ kho (WAREHOUSE_STAFF)', name: 'Lê Thị Thanh Hương', roleCode: 'WAREHOUSE_STAFF' },
  { username: 'ketoan', label: 'Kế toán (ACCOUNTANT)', name: 'Vũ Thị Mai Lan', roleCode: 'ACCOUNTANT' },
  { username: 'teacher', label: 'Giáo viên bộ môn (TEACHER)', name: 'Bùi Văn Test (Giáo Viên)', roleCode: 'TEACHER' },
  { username: 'truongbomon_toan', label: 'Trưởng bộ môn / Trưởng phòng (DEPARTMENT_HEAD)', name: 'ThS. Hoàng Văn Thái', roleCode: 'DEPARTMENT_HEAD' },
  { username: 'gv_toantin', label: 'Giáo viên Toán - Tin (TEACHER)', name: 'Bùi Tuấn Anh', roleCode: 'TEACHER' },
  { username: 'nvthietbi', label: 'Chuyên viên Bảo trì (WAREHOUSE_STAFF)', name: 'Phạm Hoàng Nam', roleCode: 'WAREHOUSE_STAFF' },
  { username: 'gv_hoahoc', label: 'Giáo viên Hóa học (TEACHER)', name: 'Ngô Thị Thu Hà', roleCode: 'TEACHER' },
];

export const TEST_ACCOUNTS = [
  {
    roleName: 'Quản trị viên (ADMIN)',
    roleCode: 'ADMIN',
    email: 'admin@gmail.com',
    username: 'admin_test',
    password: 'adminpassword',
    name: 'Nguyễn Văn Admin (Test)',
    note: 'Toàn quyền hệ thống, quản lý tài khoản, danh mục, phân quyền',
  },
  {
    roleName: 'Ban Giám hiệu (PRINCIPAL)',
    roleCode: 'PRINCIPAL',
    email: 'principal@gmail.com',
    username: 'principal',
    password: 'principalpassword',
    name: 'Trần Văn Hiệu Trưởng (Test)',
    note: 'Phê duyệt phiếu nhập, cấp phát, điều chuyển, thanh lý, báo cáo tổng hợp',
  },
  {
    roleName: 'Nhân viên Thiết bị / Thủ kho (WAREHOUSE_STAFF)',
    roleCode: 'WAREHOUSE_STAFF',
    email: 'warehouse@gmail.com',
    username: 'warehouse',
    password: 'warehousepassword',
    name: 'Lê Văn Thủ Kho (Test)',
    note: 'Xuất nhập kho, kiểm đếm thực tế, bàn giao mượn trả, quản lý kho vật tư',
  },
  {
    roleName: 'Kế toán (ACCOUNTANT)',
    roleCode: 'ACCOUNTANT',
    email: 'accountant@gmail.com',
    username: 'accountant',
    password: 'accountantpassword',
    name: 'Vũ Thị Kế Toán (Test)',
    note: 'Theo dõi nguyên giá, khấu hao lũy kế, chi phí sửa chữa, đối soát',
  },
  {
    roleName: 'Giáo viên bộ môn (TEACHER)',
    roleCode: 'TEACHER',
    email: 'teacher@gmail.com',
    username: 'teacher',
    password: 'teacherpassword',
    name: 'Bùi Văn Giáo Viên (Test)',
    note: 'Gửi yêu cầu mượn thiết bị dạy học, báo hỏng sự cố, theo dõi đề nghị',
  },
  {
    roleName: 'Trưởng bộ môn (DEPARTMENT_HEAD - Mở rộng Mục 1.3)',
    roleCode: 'DEPARTMENT_HEAD',
    email: 'head@gmail.com',
    username: 'head',
    password: 'headpassword',
    name: 'Hoàng Văn Trưởng Bộ Môn (Test)',
    note: 'Xác nhận nhu cầu cấp phát trang thiết bị cho tổ bộ môn trước khi BGH duyệt',
  },
];

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const refreshProfile = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }

    try {
      const res = await apiRequest<AuthUser>('/auth/me', { token });
      setUser(res.data);
    } catch {
      setStoredToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  const login = useCallback(async (identifier: string, password: string) => {
    const res = await apiRequest<{ accessToken: string; user: AuthUser }>('/auth/login', {
      method: 'POST',
      body: { identifier, password },
      token: null,
    });
    setStoredToken(res.data.accessToken);
    setUser(res.data.user);
  }, []);

  const quickSwitchAccount = useCallback(
    async (username: string) => {
      const passwordMap: Record<string, string> = {
        admin: 'adminpassword',
        admin_test: 'adminpassword',
        'admin@gmail.com': 'adminpassword',
        principal: 'principalpassword',
        'principal@gmail.com': 'principalpassword',
        warehouse: 'warehousepassword',
        'warehouse@gmail.com': 'warehousepassword',
        accountant: 'accountantpassword',
        'accountant@gmail.com': 'accountantpassword',
        teacher: 'teacherpassword',
        'teacher@gmail.com': 'teacherpassword',
        head: 'headpassword',
        'head@gmail.com': 'headpassword',
      };

      const preferredPassword = passwordMap[username] || '123456';
      try {
        await login(username, preferredPassword);
      } catch {
        try {
          await login(username, '123456');
        } catch {
          await login(username, 'adminpassword');
        }
      }
    },
    [login]
  );

  const logout = useCallback(async () => {
    try {
      await apiRequest('/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    } finally {
      setStoredToken(null);
      setUser(null);
    }
  }, []);

  const hasRole = useCallback(
    (...roles: (string | string[])[]) => {
      if (!user || !user.role) return false;
      if (user.role.code === 'ADMIN') return true;
      const flatRoles = roles.flat();
      return flatRoles.includes(user.role.code);
    },
    [user]
  );

  const hasPermission = useCallback(
    (...permCodes: (string | string[])[]) => {
      if (!user || !user.role) return false;
      if (user.role.code === 'ADMIN') return true;
      const flatPerms = permCodes.flat();
      const userPerms = (user.role.permissions || []).map((p) => p.code);
      return flatPerms.some((code) => userPerms.includes(code));
    },
    [user]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        quickSwitchAccount,
        logout,
        refreshProfile,
        hasRole,
        hasPermission,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}

