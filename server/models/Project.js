const mongoose = require('mongoose');

const ProjectSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Project name is required'],
      trim: true,
      maxlength: [100, 'Project name cannot exceed 100 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
    },
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
    },
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    status: {
      type: String,
      enum: ['planning', 'active', 'on_hold', 'completed', 'archived'],
      default: 'planning',
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high', 'critical'],
      default: 'medium',
    },
    visibility: {
      type: String,
      enum: ['public', 'private'],
      default: 'private',
    },
    color: {
      type: String,
      default: '#6366f1',
      match: [/^#[0-9A-Fa-f]{6}$/, 'Color must be a valid hex code'],
    },
    icon: {
      type: String,
      default: '📋',
    },
    members: [
      {
        userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        role: { type: String, enum: ['admin', 'manager', 'member', 'viewer'], default: 'member' },
        joinedAt: { type: Date, default: Date.now },
      },
    ],
    tags: [{ type: String, trim: true, maxlength: 30 }],
    startDate: { type: Date },
    dueDate: { type: Date },
    completedAt: { type: Date },
    settings: {
      allowComments: { type: Boolean, default: true },
      defaultTaskView: { type: String, enum: ['list', 'board', 'calendar'], default: 'board' },
    },
    stats: {
      totalTasks: { type: Number, default: 0 },
      completedTasks: { type: Number, default: 0 },
      totalHours: { type: Number, default: 0 },
    },
    isArchived: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// ─── Indexes ─────────────────────────────────────────────────────────────────
ProjectSchema.index({ organizationId: 1, status: 1 });
ProjectSchema.index({ ownerId: 1 });
ProjectSchema.index({ 'members.userId': 1 });

// ─── Virtuals ────────────────────────────────────────────────────────────────
ProjectSchema.virtual('progress').get(function () {
  if (this.stats.totalTasks === 0) return 0;
  return Math.round((this.stats.completedTasks / this.stats.totalTasks) * 100);
});

ProjectSchema.virtual('isOverdue').get(function () {
  return this.dueDate && new Date() > this.dueDate && this.status !== 'completed';
});

module.exports = mongoose.model('Project', ProjectSchema);
