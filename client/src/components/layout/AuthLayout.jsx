import { Outlet, Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Zap } from 'lucide-react';

export default function AuthLayout() {
  const { isAuthenticated } = useAuth();
  if (isAuthenticated) return <Navigate to="/dashboard" replace />;

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-brand-50/30 to-gray-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-3">
            <div className="w-10 h-10 bg-brand-600 rounded-xl flex items-center justify-center shadow-lg shadow-brand-200">
              <Zap size={18} className="text-white" />
            </div>
            <span className="text-2xl font-bold text-gray-900 tracking-tight">TaskFlow</span>
          </div>
          <p className="text-gray-500 text-sm mt-2">Streamline your team's workflow</p>
        </div>

        <div className="card p-8 shadow-xl shadow-gray-200/50">
          <Outlet />
        </div>

        <p className="text-center text-xs text-gray-400 mt-6">
          © {new Date().getFullYear()} TaskFlow Inc. All rights reserved.
        </p>
      </div>
    </div>
  );
}
