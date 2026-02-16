import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { tasksApi } from '../api/services';
import { useAuth } from '../context/AuthContext';
import { ArrowLeft, Send, Trash2, Loader2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import clsx from 'clsx';

const PRIORITY_BADGE = {
  urgent: 'bg-red-100 text-red-700',
  high: 'bg-orange-100 text-orange-700',
  medium: 'bg-yellow-100 text-yellow-700',
  low: 'bg-green-100 text-green-700',
  none: 'bg-gray-100 text-gray-500',
};

export default function TaskDetailPage() {
  const { taskId } = useParams();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { register, handleSubmit, reset } = useForm();

  const { data: task, isLoading } = useQuery({
    queryKey: ['task', taskId],
    queryFn: () => tasksApi.getById(taskId).then((r) => r.data.data),
  });

  const updateMutation = useMutation({
    mutationFn: (d) => tasksApi.update(taskId, d),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['task', taskId] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    },
  });

  const commentMutation = useMutation({
    mutationFn: (content) => tasksApi.addComment(taskId, content),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['task', taskId] });
      reset();
      toast.success('Comment added');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => tasksApi.delete(taskId),
    onSuccess: () => {
      navigate(-1);
      toast.success('Task archived');
    },
  });

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="animate-spin text-brand-500" />
      </div>
    );
  }

  if (!task) {
    return <p className="text-center text-gray-500 py-12">Task not found</p>;
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-slide-up">
      <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700">
        <ArrowLeft size={14} /> Back
      </button>

      <div className="card p-6">
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <span className={clsx('badge', PRIORITY_BADGE[task.priority])}>{task.priority}</span>
              <span className="badge bg-gray-100 text-gray-600">{task.type}</span>
            </div>
            <h1 className="text-xl font-bold text-gray-900">{task.title}</h1>
          </div>
          <button
            onClick={() => deleteMutation.mutate()}
            className="btn-ghost text-red-400 hover:text-red-600 hover:bg-red-50"
          >
            <Trash2 size={16} />
          </button>
        </div>

        {task.description && (
          <p className="text-gray-600 text-sm leading-relaxed mb-4">{task.description}</p>
        )}

        {/* Meta Grid */}
        <div className="grid grid-cols-2 gap-4 py-4 border-t border-b border-gray-100 mb-4 text-sm">
          <div>
            <p className="text-gray-400 text-xs mb-1 uppercase tracking-wide">Status</p>
            <select
              value={task.status}
              onChange={(e) => updateMutation.mutate({ status: e.target.value })}
              className="input py-1"
            >
              {['backlog', 'todo', 'in_progress', 'in_review', 'done', 'cancelled'].map((s) => (
                <option key={s} value={s}>{s.replace('_', ' ')}</option>
              ))}
            </select>
          </div>
          <div>
            <p className="text-gray-400 text-xs mb-1 uppercase tracking-wide">Due Date</p>
            <p className="font-medium">
              {task.dueDate ? format(new Date(task.dueDate), 'MMM d, yyyy') : 'No due date'}
            </p>
          </div>
          <div>
            <p className="text-gray-400 text-xs mb-1 uppercase tracking-wide">Assignees</p>
            <div className="flex -space-x-1">
              {(task.assignees || []).map((a) => (
                <div key={a._id} className="w-7 h-7 rounded-full bg-brand-100 border-2 border-white flex items-center justify-center text-xs font-bold text-brand-700">
                  {a.name?.charAt(0)}
                </div>
              ))}
              {task.assignees?.length === 0 && (
                <span className="text-gray-400 text-sm">Unassigned</span>
              )}
            </div>
          </div>
          <div>
            <p className="text-gray-400 text-xs mb-1 uppercase tracking-wide">Created</p>
            <p className="font-medium">{format(new Date(task.createdAt), 'MMM d, yyyy')}</p>
          </div>
        </div>

        {/* Comments */}
        <div>
          <h3 className="font-semibold text-gray-800 mb-3">
            Comments ({task.comments?.length || 0})
          </h3>
          <div className="space-y-3 mb-4">
            {(task.comments || []).map((c) => (
              <div key={c._id} className="flex gap-3">
                <div className="w-7 h-7 rounded-full bg-brand-100 flex items-center justify-center text-xs font-bold text-brand-700 shrink-0">
                  {c.author?.name?.charAt(0)}
                </div>
                <div className="flex-1 bg-gray-50 rounded-lg p-3">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-sm font-medium text-gray-800">{c.author?.name}</span>
                    <span className="text-xs text-gray-400">
                      {format(new Date(c.createdAt), 'MMM d, h:mm a')}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600">{c.content}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Add comment */}
          <form
            onSubmit={handleSubmit(({ content }) => commentMutation.mutate(content))}
            className="flex gap-2"
          >
            <div className="w-7 h-7 rounded-full bg-brand-100 flex items-center justify-center text-xs font-bold text-brand-700 shrink-0 mt-1.5">
              {user?.name?.charAt(0)}
            </div>
            <input
              {...register('content', { required: true })}
              className="input flex-1"
              placeholder="Add a comment..."
            />
            <button type="submit" className="btn-primary px-3">
              <Send size={15} />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
