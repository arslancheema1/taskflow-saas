import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { Loader2, ArrowLeft } from 'lucide-react';
import { authApi } from '../../api/services';
import toast from 'react-hot-toast';

export default function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);
  const { register, handleSubmit, formState: { isSubmitting } } = useForm();

  const onSubmit = async ({ email }) => {
    await authApi.forgotPassword(email);
    setSent(true);
    toast.success('Reset link sent if account exists');
  };

  if (sent) {
    return (
      <div className="text-center">
        <div className="text-4xl mb-3">📬</div>
        <h2 className="text-xl font-bold text-gray-900">Check your email</h2>
        <p className="text-gray-500 text-sm mt-2">If an account exists, we've sent a password reset link.</p>
        <Link to="/login" className="btn-primary mt-6 inline-flex">Back to login</Link>
      </div>
    );
  }

  return (
    <div>
      <Link to="/login" className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-6">
        <ArrowLeft size={14} /> Back to login
      </Link>
      <h1 className="text-2xl font-bold text-gray-900 mb-1">Forgot password?</h1>
      <p className="text-gray-500 text-sm mb-6">Enter your email and we'll send a reset link.</p>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="label">Email address</label>
          <input
            {...register('email', { required: true })}
            type="email"
            className="input"
            placeholder="you@company.com"
            autoFocus
          />
        </div>
        <button type="submit" disabled={isSubmitting} className="btn-primary w-full justify-center h-10">
          {isSubmitting ? <Loader2 size={16} className="animate-spin" /> : 'Send reset link'}
        </button>
      </form>
    </div>
  );
}
