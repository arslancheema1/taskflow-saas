const mongoose = require('mongoose');

const CommentSchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    content: { type: String, required: true, maxlength: 2000 },
    mentions: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    isEdited: { type: Boolean, default: false },
    editedAt: { type: Date },
  },
  { timestamps: true }
);

const ActivitySchema = new mongoose.Schema(
  {
    actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    action: {
      type: String,
      enum: [
        'created', 'updated', 'status_changed', 'assigned', 'unassigned',
        'commented', 'attachment_added', 'attachment_removed', 'due_date_changed',
        'priority_changed', 'moved', 'archived',
      ],
    },
    metadata: { type: mongoose.Schema.Types.Mixed },
  },
  { timestamps: true }
);

const AttachmentSchema = new mongoose.Schema(
  {
    filename: { type: String, required: true },
    originalName: { type: String, required: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
    url: { type: String, required: true },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

const ChecklistItemSchema = new mongoose.Schema({
  text: { type: String, required: true, maxlength: 500 },
  isCompleted: { type: Boolean, default: false },
  completedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  completedAt: { type: Date },
});

const TaskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Task title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [5000, 'Description cannot exceed 5000 characters'],
    },
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
    },
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    assignees: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    status: {
      type: String,
      enum: ['backlog', 'todo', 'in_progress', 'in_review', 'done', 'cancelled'],
      default: 'todo',
    },
    priority: {
      type: String,
      enum: ['none', 'low', 'medium', 'high', 'urgent'],
      default: 'medium',
    },
    type: {
      type: String,
      enum: ['task', 'bug', 'feature', 'improvement', 'epic'],
      default: 'task',
    },
    // Column position for Kanban board (stored per-status)
    position: {
      type: Number,
      default: 0,
    },
    tags: [{ type: String, trim: true, maxlength: 30 }],
    startDate: { type: Date },
    dueDate: { type: Date },
    completedAt: { type: Date },
    estimatedHours: { type: Number, min: 0, max: 10000 },
    loggedHours: { type: Number, default: 0, min: 0 },
    storyPoints: { type: Number, min: 0, max: 100 },
    parentTaskId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Task',
      default: null,
    },
    subtasks: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Task' }],
    dependencies: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Task' }],
    checklist: [ChecklistItemSchema],
    comments: [CommentSchema],
    attachments: [AttachmentSchema],
    activity: [ActivitySchema],
    isArchived: { type: Boolean, default: false },
    sprintId: { type: mongoose.Schema.Types.ObjectId, ref: 'Sprint' },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// ─── Indexes ─────────────────────────────────────────────────────────────────
TaskSchema.index({ projectId: 1, status: 1, position: 1 });
TaskSchema.index({ organizationId: 1 });
TaskSchema.index({ assignees: 1 });
TaskSchema.index({ createdBy: 1 });
TaskSchema.index({ dueDate: 1 });
TaskSchema.index({ title: 'text', description: 'text' }); // Full-text search

// ─── Virtuals ────────────────────────────────────────────────────────────────
TaskSchema.virtual('isOverdue').get(function () {
  return this.dueDate && new Date() > this.dueDate && this.status !== 'done' && this.status !== 'cancelled';
});

TaskSchema.virtual('checklistProgress').get(function () {
  if (!this.checklist.length) return null;
  const done = this.checklist.filter((i) => i.isCompleted).length;
  return { done, total: this.checklist.length, percent: Math.round((done / this.checklist.length) * 100) };
});

// ─── Post-save: Update project stats ─────────────────────────────────────────
TaskSchema.post('save', async function () {
  const Project = mongoose.model('Project');
  const total = await mongoose.model('Task').countDocuments({ projectId: this.projectId, isArchived: false });
  const completed = await mongoose.model('Task').countDocuments({ projectId: this.projectId, status: 'done', isArchived: false });
  await Project.findByIdAndUpdate(this.projectId, { 'stats.totalTasks': total, 'stats.completedTasks': completed });
});

module.exports = mongoose.model('Task', TaskSchema);
