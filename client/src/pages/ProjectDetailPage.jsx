import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { projectsApi, tasksApi } from '../api/services';
import { ArrowLeft, Plus, Loader2, CheckSquare } from 'lucide-react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import clsx from 'clsx';

const STATUSES = ['backlog', 'todo', 'in_progress', 'in_review', 'done'];
const STATUS_LABELS = {
  backlog: 'Backlog',
  todo: 'To Do',
  in_progress: 'In Progress',
  in_review: 'In Review',
  done: 'Done',
};
const STATUS_COLORS = {
  backlog: 'bg-gray-100',
  todo: 'bg-blue-50',
  in_progress: 'bg-purple-50',
  in_review: 'bg-orange-50',
  done: 'bg-green-50',
};

export default function ProjectDetailPage() {
  const { projectId } = useParams();
  const queryClient = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);

  const { data: project } = useQuery({
    queryKey: ['project', projectId],
    queryFn: () => projectsApi.getById(projectId).then((r) => r.data.data),
  });

  const { data: tasks, isLoading } = useQuery({
    queryKey: ['tasks', { projectId }],
    queryFn: () => tasksApi.getAll({ projectId, limit: 100 }).then((r) => r.data.data),
  });

  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm({
    defaultValues: { priority: 'medium', status: 'todo' },
  });

  const createTask = useMutation({
    mutationFn: (d) => tasksApi.create({ ...d, projectId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks', { projectId }] });
      toast.success('Task created!');
      setShowCreate(false);
      reset();
    },
  });

  const tasksByStatus = STATUSES.reduce((acc, s) => {
    acc[s] = (tasks || []).filter((t) => t.status === s);
    return acc;
  }, {});

  return (
    <div className="space-y-6 animate-slide-up">
      <div>
        <Link to="/projects" className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-3">
          <ArrowLeft size={14} /> All Projects
        </Link>
        {project && (
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div
                className="w-9 h-9 rounded-lg flex items-center justify-center text-white font-bold"
                style={{ background: project.color }}
              >
                {project.name.charAt(0)}
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">{project.name}</h1>
                {project.description && (
                  <p className="text-gray-500 text-sm">{project.description}</p>
                )}
              </div>
            </div>
            <button onClick={() => setShowCreate(true)} className="btn-primary">
              <Plus size={16} /> Add Task
            </button>
          </div>
        )}
      </div>

      {/* Kanban Board */}
      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="animate-spin text-brand-500" />
        </div>
      ) : (
        <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide">
          {STATUSES.map((status) => (
            <div key={status} className="shrink-0 w-72">
              <div className={clsx('rounded-xl p-3', STATUS_COLORS[status])}>
                <div className="flex items-center justify-between mb-3 px-1">
                  <h3 className="text-sm font-semibold text-gray-700">{STATUS_LABELS[status]}</h3>
                  <span className="badge bg-white text-gray-500 shadow-sm">
                    {tasksByStatus[status]?.length || 0}
                  </span>
                </div>
                <div className="space-y-2">
                  {(tasksByStatus[status] || []).map((task) => (
                    <Link
                      to={`/tasks/${task._id}`}
                      key={task._id}
                      className="block card p-3 hover:shadow-md transition-all cursor-pointer hover:-translate-y-0.5"
                    >
                      <div className="flex items-start gap-2 mb-2">
                        <CheckSquare size={14} className="text-gray-300 mt-0.5 shrink-0" />
                        <p className="text-sm font-medium text-gray-800 line-clamp-2">{task.title}</p>
                      </div>
                      <div className="flex items-center justify-between mt-2">
                        <span className={clsx('badge text-xs',
                          task.priority === 'urgent' && 'bg-red-100 text-red-700',
                          task.priority === 'high' && 'bg-orange-100 text-orange-700',
                          task.priority === 'medium' && 'bg-yellow-100 text-yellow-700',
                          task.priority === 'low' && 'bg-green-100 text-green-700',
                        )}>
                          {task.priority}
                        </span>
                        {task.dueDate && (
                          <span className="text-xs text-gray-400">
                            {format(new Date(task.dueDate), 'MMM d')}
                          </span>
                        )}
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Task Modal */}
      {showCreate && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="card p-6 w-full max-w-md shadow-2xl animate-slide-up">
            <h2 className="text-lg font-bold text-gray-900 mb-4">Create Task</h2>
            <form onSubmit={handleSubmit((d) => createTask.mutate(d))} className="space-y-4">
              <div>
                <label className="label">Task title *</label>
                <input
                  {...register('title', { required: true })}
                  className="input"
                  placeholder="What needs to be done?"
                  autoFocus
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Priority</label>
                  <select {...register('priority')} className="input">
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
                <div>
                  <label className="label">Status</label>
                  <select {...register('status')} className="input">
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>{STATUS_LABELS[s]}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowCreate(false)} className="btn-secondary flex-1 justify-center">
                  Cancel
                </button>
                <button type="submit" disabled={isSubmitting} className="btn-primary flex-1 justify-center">
                  {isSubmitting ? <Loader2 size={15} className="animate-spin" /> : 'Create Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
