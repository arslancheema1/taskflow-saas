import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, FolderKanban, Users, Settings,
  LogOut, ChevronLeft, Zap, Plus,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import clsx from 'clsx';

const navItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/projects', icon: FolderKanban, label: 'Projects' },
  { to: '/team', icon: Users, label: 'Team' },
  { to: '/settings', icon: Settings, label: 'Settings' },
];

export default function Sidebar({ isOpen, onToggle }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <aside className={clsx(
      'flex flex-col bg-white border-r border-gray-200 transition-all duration-300 shrink-0',
      isOpen ? 'w-64' : 'w-16'
    )}>
      {/* Logo */}
      <div className="flex items-center justify-between px-4 h-16 border-b border-gray-200">
        {isOpen && (
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 bg-brand-600 rounded-lg flex items-center justify-center">
              <Zap size={14} className="text-white" />
            </div>
            <span className="font-bold text-gray-900 text-lg tracking-tight">TaskFlow</span>
          </div>
        )}
        {!isOpen && (
          <div className="w-7 h-7 bg-brand-600 rounded-lg flex items-center justify-center mx-auto">
            <Zap size={14} className="text-white" />
          </div>
        )}
        {isOpen && (
          <button onClick={onToggle} className="p-1 rounded-md hover:bg-gray-100 text-gray-400">
            <ChevronLeft size={16} />
          </button>
        )}
      </div>

      {/* New Project Button */}
      <div className="px-3 pt-4 pb-2">
        <button
          onClick={() => navigate('/projects')}
          className={clsx('btn-primary w-full justify-center', !isOpen && 'px-2')}
        >
          <Plus size={16} />
          {isOpen && 'New Project'}
        </button>
      </div>

      {/* Nav Links */}
      <nav className="flex-1 px-3 py-2 space-y-0.5 overflow-y-auto scrollbar-hide">
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              clsx('sidebar-link', isActive && 'active', !isOpen && 'justify-center px-2')
            }
            title={!isOpen ? label : undefined}
          >
            <Icon size={18} className="shrink-0" />
            {isOpen && <span>{label}</span>}
          </NavLink>
        ))}
      </nav>

      {/* User footer */}
      <div className="border-t border-gray-200 p-3">
        <div className={clsx('flex items-center gap-3', !isOpen && 'justify-center')}>
          <div className="w-8 h-8 rounded-full bg-brand-100 flex items-center justify-center shrink-0">
            {user?.avatar ? (
              <img src={user.avatar} alt={user.name} className="w-8 h-8 rounded-full object-cover" />
            ) : (
              <span className="text-brand-700 text-xs font-bold">
                {user?.name?.slice(0, 2).toUpperCase()}
              </span>
            )}
          </div>
          {isOpen && (
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">{user?.name}</p>
              <p className="text-xs text-gray-500 capitalize">{user?.role}</p>
            </div>
          )}
          {isOpen && (
            <button
              onClick={logout}
              className="p-1.5 rounded-md text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"
              title="Logout"
            >
              <LogOut size={15} />
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}
