import { useQuery } from '@tanstack/react-query';
import { dashboardApi } from '../api/services';
import { useAuth } from '../context/AuthContext';
import { CheckSquare, FolderKanban, Users, AlertCircle, TrendingUp, Clock } from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from 'recharts';
import { format, formatDistanceToNow } from 'date-fns';
import LoadingSpinner from '../components/common/LoadingSpinner';
import clsx from 'clsx';

const PRIORITY_COLORS = {
  urgent: '#ef4444',
  high: '#f97316',
  medium: '#eab308',
  low: '#22c55e',
  none: '#94a3b8',
};

const STATUS_COLORS = {
  backlog: '#94a3b8',
  todo: '#60a5fa',
  in_progress: '#a78bfa',
  in_review: '#fb923c',
  done: '#34d399',
  cancelled: '#f87171',
};

const statCards = [
  { key: 'myOpenTasks', label: 'My Open Tasks', icon: CheckSquare, color: 'text-brand-600', bg: 'bg-brand-50' },
  { key: 'activeProjects', label: 'Active Projects', icon: FolderKanban, color: 'text-emerald-600', bg: 'bg-emerald-50' },
  { key: 'overdueTasks', label: 'Overdue Tasks', icon: AlertCircle, color: 'text-red-600', bg: 'bg-red-50' },
  { key: 'teamSize', label: 'Team Members', icon: Users, color: 'text-purple-600', bg: 'bg-purple-50' },
];

const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export default function DashboardPage() {
  const { user } = useAuth();
  const { data, isLoading } = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => dashboardApi.getStats().then((r) => r.data.data),
  });

  if (isLoading) return <LoadingSpinner />;

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening';

  const trendData = (data?.monthlyTrend || []).map((m) => ({
    month: monthNames[m._id.month - 1],
    completed: m.count,
  }));

  const priorityData = Object.entries(data?.tasksByPriority || {}).map(([key, value]) => ({
    name: key.charAt(0).toUpperCase() + key.slice(1),
    value,
    color: PRIORITY_COLORS[key],
  }));

  return (
    <div className="space-y-6 animate-slide-up">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Good {greeting}, {user?.name?.split(' ')[0]} 👋
        </h1>
        <p className="text-gray-500 text-sm mt-1">
          Here's what's happening today, {format(new Date(), 'MMMM d, yyyy')}.
        </p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {statCards.map(({ key, label, icon: Icon, color, bg }) => (
          <div key={key} className="card p-5 flex items-center gap-4 hover:shadow-md transition-shadow">
            <div className={clsx('w-11 h-11 rounded-xl flex items-center justify-center', bg)}>
              <Icon size={20} className={color} />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{data?.stats?.[key] ?? 0}</p>
              <p className="text-sm text-gray-500">{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="card p-5 lg:col-span-2">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp size={18} className="text-brand-600" />
            <h3 className="font-semibold text-gray-900">Tasks Completed (6 months)</h3>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={trendData}>
              <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 12, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #e5e7eb' }} />
              <Bar dataKey="completed" fill="#6366f1" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card p-5">
          <h3 className="font-semibold text-gray-900 mb-4">Tasks by Priority</h3>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={priorityData} cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={3} dataKey="value">
                {priorityData.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Pie>
              <Legend iconSize={10} iconType="circle" formatter={(v) => <span className="text-xs text-gray-600">{v}</span>} />
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Upcoming deadlines */}
        <div className="card p-5">
          <div className="flex items-center gap-2 mb-4">
            <Clock size={18} className="text-amber-500" />
            <h3 className="font-semibold text-gray-900">Upcoming Deadlines</h3>
          </div>
          <div className="space-y-3">
            {(!data?.upcomingDeadlines?.length) && (
              <p className="text-sm text-gray-400 text-center py-6">No upcoming deadlines 🎉</p>
            )}
            {(data?.upcomingDeadlines || []).map((task) => (
              <div key={task._id} className="flex items-start gap-3 p-2 rounded-lg hover:bg-gray-50 transition-colors">
                <div
                  className="w-2.5 h-2.5 rounded-full mt-1.5 shrink-0"
                  style={{ background: task.projectId?.color || '#6366f1' }}
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-800 truncate">{task.title}</p>
                  <p className="text-xs text-gray-400">{task.projectId?.name}</p>
                </div>
                <span className="text-xs text-amber-600 font-medium whitespace-nowrap">
                  {formatDistanceToNow(new Date(task.dueDate), { addSuffix: true })}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* My recent tasks */}
        <div className="card p-5">
          <h3 className="font-semibold text-gray-900 mb-4">My Recent Tasks</h3>
          <div className="space-y-3">
            {(data?.myRecentTasks || []).map((task) => (
              <div key={task._id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer">
                <div className="w-2 h-2 rounded-full shrink-0" style={{ background: STATUS_COLORS[task.status] || '#94a3b8' }} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-800 truncate">{task.title}</p>
                  <p className="text-xs text-gray-400">{task.projectId?.name}</p>
                </div>
                <span className={clsx('badge text-xs',
                  task.priority === 'urgent' && 'bg-red-100 text-red-700',
                  task.priority === 'high' && 'bg-orange-100 text-orange-700',
                  task.priority === 'medium' && 'bg-yellow-100 text-yellow-700',
                  task.priority === 'low' && 'bg-green-100 text-green-700',
                )}>
                  {task.priority}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
