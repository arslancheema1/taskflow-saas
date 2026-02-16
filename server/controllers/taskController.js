const Task = require('../models/Task');
const Project = require('../models/Project');
const AppError = require('../utils/AppError');
const asyncHandler = require('../middleware/asyncHandler');

// ─── GET /api/v1/tasks (with filters) ────────────────────────────────────────
exports.getTasks = asyncHandler(async (req, res) => {
  const {
    projectId, status, priority, assignee, type,
    search, dueDate, page = 1, limit = 50, sortBy = 'position',
  } = req.query;

  const query = { organizationId: req.user.organizationId, isArchived: false };

  if (projectId) query.projectId = projectId;
  if (status) query.status = { $in: status.split(',') };
  if (priority) query.priority = { $in: priority.split(',') };
  if (assignee) query.assignees = assignee;
  if (type) query.type = type;
  if (search) query.$text = { $search: search };
  if (dueDate === 'overdue') query.dueDate = { $lt: new Date() };
  if (dueDate === 'today') {
    const start = new Date(); start.setHours(0, 0, 0, 0);
    const end = new Date(); end.setHours(23, 59, 59, 999);
    query.dueDate = { $gte: start, $lte: end };
  }
  if (dueDate === 'week') {
    query.dueDate = { $lte: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) };
  }

  const skip = (Number(page) - 1) * Number(limit);
  const total = await Task.countDocuments(query);
  const tasks = await Task.find(query)
    .populate('assignees', 'name avatar email')
    .populate('createdBy', 'name avatar')
    .sort(sortBy)
    .skip(skip)
    .limit(Number(limit))
    .lean();

  res.json({
    success: true,
    data: tasks,
    pagination: { total, page: Number(page), pages: Math.ceil(total / limit), limit: Number(limit) },
  });
});

// ─── GET /api/v1/tasks/:id ────────────────────────────────────────────────────
exports.getTask = asyncHandler(async (req, res, next) => {
  const task = await Task.findOne({ _id: req.params.id, organizationId: req.user.organizationId })
    .populate('assignees', 'name avatar email')
    .populate('createdBy', 'name avatar email')
    .populate('comments.author', 'name avatar')
    .populate('activity.actor', 'name avatar')
    .populate('subtasks', 'title status priority assignees')
    .populate('parentTaskId', 'title status');

  if (!task) return next(new AppError('Task not found', 404));
  res.json({ success: true, data: task });
});

// ─── POST /api/v1/tasks ───────────────────────────────────────────────────────
exports.createTask = asyncHandler(async (req, res, next) => {
  const {
    title, description, projectId, status, priority, type,
    assignees, dueDate, startDate, estimatedHours, storyPoints, tags, parentTaskId,
  } = req.body;

  // Verify project access
  const project = await Project.findOne({ _id: projectId, organizationId: req.user.organizationId });
  if (!project) return next(new AppError('Project not found', 404));

  // Get max position for status column
  const maxPositionTask = await Task.findOne({ projectId, status: status || 'todo' })
    .sort('-position').select('position');
  const position = maxPositionTask ? maxPositionTask.position + 1000 : 1000;

  const task = await Task.create({
    title,
    description,
    projectId,
    organizationId: req.user.organizationId,
    createdBy: req.user._id,
    status,
    priority,
    type,
    assignees,
    dueDate,
    startDate,
    estimatedHours,
    storyPoints,
    tags,
    parentTaskId,
    position,
    activity: [{ actor: req.user._id, action: 'created' }],
  });

  // Add to parent's subtasks
  if (parentTaskId) {
    await Task.findByIdAndUpdate(parentTaskId, { $push: { subtasks: task._id } });
  }

  await task.populate('assignees', 'name avatar email');
  await task.populate('createdBy', 'name avatar');

  res.status(201).json({ success: true, data: task });
});

// ─── PUT /api/v1/tasks/:id ────────────────────────────────────────────────────
exports.updateTask = asyncHandler(async (req, res, next) => {
  const task = await Task.findOne({ _id: req.params.id, organizationId: req.user.organizationId });
  if (!task) return next(new AppError('Task not found', 404));

  const activityEntry = { actor: req.user._id };

  // Track status changes
  if (req.body.status && req.body.status !== task.status) {
    activityEntry.action = 'status_changed';
    activityEntry.metadata = { from: task.status, to: req.body.status };
    if (req.body.status === 'done') req.body.completedAt = new Date();
  } else {
    activityEntry.action = 'updated';
    activityEntry.metadata = { fields: Object.keys(req.body) };
  }

  const allowedFields = [
    'title', 'description', 'status', 'priority', 'type', 'assignees',
    'dueDate', 'startDate', 'estimatedHours', 'loggedHours', 'storyPoints',
    'tags', 'position', 'completedAt', 'sprintId',
  ];

  allowedFields.forEach((field) => {
    if (req.body[field] !== undefined) task[field] = req.body[field];
  });

  task.activity.push(activityEntry);
  await task.save();
  await task.populate('assignees', 'name avatar email');
  await task.populate('createdBy', 'name avatar');

  res.json({ success: true, data: task });
});

// ─── DELETE /api/v1/tasks/:id ────────────────────────────────────────────────
exports.deleteTask = asyncHandler(async (req, res, next) => {
  const task = await Task.findOne({ _id: req.params.id, organizationId: req.user.organizationId });
  if (!task) return next(new AppError('Task not found', 404));

  task.isArchived = true;
  task.activity.push({ actor: req.user._id, action: 'archived' });
  await task.save();

  if (task.parentTaskId) {
    await Task.findByIdAndUpdate(task.parentTaskId, { $pull: { subtasks: task._id } });
  }

  res.json({ success: true, message: 'Task archived' });
});

// ─── POST /api/v1/tasks/:id/comments ─────────────────────────────────────────
exports.addComment = asyncHandler(async (req, res, next) => {
  const task = await Task.findOne({ _id: req.params.id, organizationId: req.user.organizationId });
  if (!task) return next(new AppError('Task not found', 404));

  task.comments.push({ author: req.user._id, content: req.body.content, mentions: req.body.mentions || [] });
  task.activity.push({ actor: req.user._id, action: 'commented' });
  await task.save();
  await task.populate('comments.author', 'name avatar');

  const newComment = task.comments[task.comments.length - 1];
  res.status(201).json({ success: true, data: newComment });
});

// ─── PATCH /api/v1/tasks/:id/checklist/:itemId ───────────────────────────────
exports.toggleChecklistItem = asyncHandler(async (req, res, next) => {
  const task = await Task.findOne({ _id: req.params.id, organizationId: req.user.organizationId });
  if (!task) return next(new AppError('Task not found', 404));

  const item = task.checklist.id(req.params.itemId);
  if (!item) return next(new AppError('Checklist item not found', 404));

  item.isCompleted = !item.isCompleted;
  item.completedBy = item.isCompleted ? req.user._id : undefined;
  item.completedAt = item.isCompleted ? new Date() : undefined;
  await task.save();

  res.json({ success: true, data: item });
});
