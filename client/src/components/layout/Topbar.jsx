import { Menu, Bell, Search, Command } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function Topbar({ onMenuClick }) {
  const { user } = useAuth();

  return (
    <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-6 shrink-0">
      {/* Left */}
      <div className="flex items-center gap-4">
        <button onClick={onMenuClick} className="p-1.5 rounded-md hover:bg-gray-100 text-gray-500 lg:hidden">
          <Menu size={20} />
        </button>

        <button className="flex items-center gap-2 px-3 py-2 text-sm text-gray-400 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors w-64">
          <Search size={15} />
          <span>Search tasks, projects...</span>
          <div className="ml-auto flex items-center gap-0.5 text-xs text-gray-300">
            <Command size={11} />
            <span>K</span>
          </div>
        </button>
      </div>

      {/* Right */}
      <div className="flex items-center gap-3">
        <button className="relative p-2 rounded-lg hover:bg-gray-100 text-gray-500 transition-colors">
          <Bell size={18} />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white" />
        </button>

        <div className="w-8 h-8 rounded-full bg-brand-100 flex items-center justify-center cursor-pointer hover:ring-2 hover:ring-brand-400 transition-all">
          {user?.avatar ? (
            <img src={user.avatar} alt={user.name} className="w-8 h-8 rounded-full" />
          ) : (
            <span className="text-brand-700 text-xs font-bold">
              {user?.name?.slice(0, 2).toUpperCase()}
            </span>
          )}
        </div>
      </div>
    </header>
  );
}
