import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { usersApi } from '../api/services';
import toast from 'react-hot-toast';
import { Loader2, User, Bell, Lock } from 'lucide-react';

const tabs = [
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'security', label: 'Security', icon: Lock },
];

export default function SettingsPage() {
  const { user, updateUser } = useAuth();
  const [activeTab, setActiveTab] = useState('profile');

  const { register, handleSubmit, formState: { isSubmitting } } = useForm({
    defaultValues: { name: user?.name || '', email: user?.email || '' },
  });

  const { register: registerPwd, handleSubmit: handlePwd, formState: { isSubmitting: pwdSubmitting } } = useForm();

  const updateMutation = useMutation({
    mutationFn: (data) => usersApi.updateProfile(data),
    onSuccess: ({ data }) => {
      updateUser(data.data);
      toast.success('Profile updated!');
    },
  });

  const passwordMutation = useMutation({
    mutationFn: ({ currentPassword, newPassword }) =>
      usersApi.changePassword(currentPassword, newPassword),
    onSuccess: () => toast.success('Password changed!'),
  });

  return (
    <div className="max-w-3xl space-y-6 animate-slide-up">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
        <p className="text-gray-500 text-sm">Manage your account and preferences</p>
      </div>

      <div className="card">
        {/* Tabs */}
        <div className="flex border-b border-gray-200 px-6">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`flex items-center gap-2 px-4 py-3.5 text-sm font-medium border-b-2 transition-colors ${
                activeTab === id
                  ? 'border-brand-600 text-brand-700'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              <Icon size={15} />
              {label}
            </button>
          ))}
        </div>

        <div className="p-6">
          {/* Profile Tab */}
          {activeTab === 'profile' && (
            <form onSubmit={handleSubmit((d) => updateMutation.mutate(d))} className="space-y-4 max-w-md">
              <div>
                <label className="label">Full Name</label>
                <input {...register('name')} className="input" />
              </div>
              <div>
                <label className="label">Email</label>
                <input {...register('email')} type="email" className="input" disabled />
                <p className="text-xs text-gray-400 mt-1">Email cannot be changed. Contact support.</p>
              </div>
              <div className="pt-2">
                <button type="submit" disabled={isSubmitting} className="btn-primary">
                  {isSubmitting ? <Loader2 size={15} className="animate-spin" /> : 'Save Changes'}
                </button>
              </div>
            </form>
          )}

          {/* Notifications Tab */}
          {activeTab === 'notifications' && (
            <div className="space-y-4 max-w-md">
              <p className="text-sm text-gray-500">Configure what notifications you receive.</p>
              {['Task assigned to you', 'Task due date approaching', 'Mentions in comments', 'Project updates'].map((item) => (
                <div key={item} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                  <span className="text-sm text-gray-700">{item}</span>
                  <input
                    type="checkbox"
                    defaultChecked
                    className="rounded border-gray-300 text-brand-600 focus:ring-brand-500 cursor-pointer"
                  />
                </div>
              ))}
            </div>
          )}

          {/* Security Tab */}
          {activeTab === 'security' && (
            <form onSubmit={handlePwd((d) => passwordMutation.mutate(d))} className="space-y-4 max-w-md">
              <p className="text-sm text-gray-500 mb-4">Manage your password and security settings.</p>
              <div>
                <label className="label">Current Password</label>
                <input {...registerPwd('currentPassword', { required: true })} type="password" className="input" />
              </div>
              <div>
                <label className="label">New Password</label>
                <input {...registerPwd('newPassword', { required: true, minLength: 8 })} type="password" className="input" />
              </div>
              <div>
                <label className="label">Confirm New Password</label>
                <input {...registerPwd('confirmPassword', { required: true })} type="password" className="input" />
              </div>
              <button type="submit" disabled={pwdSubmitting} className="btn-primary">
                {pwdSubmitting ? <Loader2 size={15} className="animate-spin" /> : 'Update Password'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
