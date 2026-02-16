import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { teamsApi, invitesApi } from '../api/services';
import { UserPlus, Mail, Shield, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import { useAuth } from '../context/AuthContext';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import clsx from 'clsx';

const ROLE_BADGES = {
  super_admin: 'bg-red-100 text-red-700',
  admin: 'bg-purple-100 text-purple-700',
  manager: 'bg-blue-100 text-blue-700',
  member: 'bg-green-100 text-green-700',
  viewer: 'bg-gray-100 text-gray-600',
};

export default function TeamPage() {
  const { hasRole } = useAuth();
  const [showInvite, setShowInvite] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['team'],
    queryFn: () => teamsApi.getOverview().then((r) => r.data.data),
  });

  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm();

  const inviteMutation = useMutation({
    mutationFn: ({ email, role }) => invitesApi.invite(email, role),
    onSuccess: () => {
      toast.success('Invitation sent!');
      setShowInvite(false);
      reset();
    },
  });

  return (
    <div className="space-y-6 animate-slide-up">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Team</h1>
          <p className="text-gray-500 text-sm">{data?.members?.length || 0} members</p>
        </div>
        {hasRole(['admin', 'super_admin']) && (
          <button onClick={() => setShowInvite(true)} className="btn-primary">
            <UserPlus size={16} /> Invite Member
          </button>
        )}
      </div>

      <div className="card overflow-hidden">
        <div className="px-5 py-3 border-b border-gray-100 bg-gray-50">
          <div className="grid grid-cols-12 text-xs font-medium text-gray-500 uppercase tracking-wide">
            <div className="col-span-4">Member</div>
            <div className="col-span-3">Role</div>
            <div className="col-span-3">Last active</div>
            <div className="col-span-2">Joined</div>
          </div>
        </div>
        <div className="divide-y divide-gray-100">
          {isLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="animate-spin text-brand-500" />
            </div>
          ) : (data?.members || []).map((member) => (
            <div key={member._id} className="grid grid-cols-12 px-5 py-3.5 items-center hover:bg-gray-50 transition-colors">
              <div className="col-span-4 flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-brand-100 flex items-center justify-center text-brand-700 text-xs font-bold shrink-0">
                  {member.avatar ? (
                    <img src={member.avatar} alt={member.name} className="w-8 h-8 rounded-full" />
                  ) : member.name?.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">{member.name}</p>
                  <p className="text-xs text-gray-400">{member.email}</p>
                </div>
              </div>
              <div className="col-span-3">
                <span className={clsx('badge', ROLE_BADGES[member.role])}>
                  {member.role === 'admin' && <Shield size={10} />}
                  {member.role?.replace('_', ' ')}
                </span>
              </div>
              <div className="col-span-3 text-sm text-gray-500">
                {member.lastLogin ? format(new Date(member.lastLogin), 'MMM d, yyyy') : 'Never'}
              </div>
              <div className="col-span-2 text-sm text-gray-500">
                {format(new Date(member.createdAt), 'MMM d, yyyy')}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Invite Modal */}
      {showInvite && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="card p-6 w-full max-w-sm shadow-2xl animate-slide-up">
            <div className="flex items-center gap-2 mb-4">
              <Mail size={18} className="text-brand-600" />
              <h2 className="text-lg font-bold text-gray-900">Invite Member</h2>
            </div>
            <form onSubmit={handleSubmit((d) => inviteMutation.mutate(d))} className="space-y-4">
              <div>
                <label className="label">Email address</label>
                <input
                  {...register('email', { required: true })}
                  type="email"
                  className="input"
                  placeholder="colleague@company.com"
                  autoFocus
                />
              </div>
              <div>
                <label className="label">Role</label>
                <select {...register('role')} className="input">
                  <option value="member">Member</option>
                  <option value="manager">Manager</option>
                  <option value="viewer">Viewer</option>
                </select>
              </div>
              <div className="flex gap-3 pt-1">
                <button type="button" onClick={() => setShowInvite(false)} className="btn-secondary flex-1 justify-center">
                  Cancel
                </button>
                <button type="submit" disabled={isSubmitting} className="btn-primary flex-1 justify-center">
                  {isSubmitting ? <Loader2 size={15} className="animate-spin" /> : 'Send Invite'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
