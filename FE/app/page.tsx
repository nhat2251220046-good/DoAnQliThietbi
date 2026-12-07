'use client';

import React from 'react';
import { Dashboard } from '@/components/dashboard';
import { LandingPage } from '@/components/landing-page';
import { useAuth } from '@/lib/auth-context';
import { RefreshCw } from 'lucide-react';

export default function Page() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-slate-900">
        <div className="flex items-center gap-3 rounded-2xl bg-white px-6 py-4 shadow-sm border border-slate-200">
          <RefreshCw className="size-5 animate-spin text-blue-600" />
          <span className="text-sm font-semibold">Đang nạp hệ thống EduAsset Enterprise...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <LandingPage />;
  }

  return <Dashboard />;
}
