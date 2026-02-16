const Project = require('../models/Project');
const Task = require('../models/Task');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../middleware/asyncHandler');

// ─── GET /api/v1/projects ────────────────────────────────────────────────────
exports.getProjects = asyncHandler(async (req, res) => {
  const { status, search, sortBy = '-createdAt', page = 1, limit = 20 } = req.query;

  const query = {
    organizationId: req.user.organizationId,
    isArchived: false,
    $or: [
      { visibility: 'public' },
      { 'members.userId': req.user._id },
      { ownerId: req.user._id },
    ],
  };

  if (status) query.status = status;
  if (search) query.$text = { $search: search };

  const skip = (Number(page) - 1) * Number(limit);
  const total = await Project.countDocuments(query);
  const projects = await Project.find(query)
    .populate('ownerId', 'name avatar email')
    .populate('members.userId', 'name avatar email')
    .sort(sortBy)
    .skip(skip)
    .limit(Number(limit));

  res.json({
    success: true,
    data: projects,
    pagination: { total, page: Number(page), pages: Math.ceil(total / limit), limit: Number(limit) },
  });
});

// ─── GET /api/v1/projects/:id ────────────────────────────────────────────────
exports.getProject = asyncHandler(async (req, res, next) => {
  const project = await Project.findOne({
    _id: req.params.id,
    organizationId: req.user.organizationId,
  })
    .populate('ownerId', 'name avatar email role')
    .populate('members.userId', 'name avatar email role');

  if (!project) return next(new AppError('Project not found', 404));

  res.json({ success: true, data: project });
});

// ─── POST /api/v1/projects ────────────────────────────────────────────────────
exports.createProject = asyncHandler(async (req, res) => {
  const { name, description, status, priority, visibility, color, icon, dueDate, startDate, tags } = req.body;

  const project = await Project.create({
    name,
    description,
    status,
    priority,
    visibility,
    color,
    icon,
    dueDate,
    startDate,
    tags,
    organizationId: req.user.organizationId,
    ownerId: req.user._id,
    members: [{ userId: req.user._id, role: 'admin' }],
  });

  await project.populate('ownerId', 'name avatar email');
  res.status(201).json({ success: true, data: project });
});

// ─── PUT /api/v1/projects/:id ────────────────────────────────────────────────
exports.updateProject = asyncHandler(async (req, res, next) => {
  const allowedFields = ['name', 'description', 'status', 'priority', 'visibility', 'color', 'icon', 'dueDate', 'startDate', 'tags', 'settings'];
  const updateData = {};
  allowedFields.forEach((field) => {
    if (req.body[field] !== undefined) updateData[field] = req.body[field];
  });

  if (req.body.status === 'completed' && !updateData.completedAt) {
    updateData.completedAt = new Date();
  }

  const project = await Project.findOneAndUpdate(
    { _id: req.params.id, organizationId: req.user.organizationId },
    updateData,
    { new: true, runValidators: true }
  ).populate('ownerId', 'name avatar email').populate('members.userId', 'name avatar email');

  if (!project) return next(new AppError('Project not found', 404));
  res.json({ success: true, data: project });
});

// ─── DELETE /api/v1/projects/:id ─────────────────────────────────────────────
exports.deleteProject = asyncHandler(async (req, res, next) => {
  const project = await Project.findOne({
    _id: req.params.id,
    organizationId: req.user.organizationId,
  });

  if (!project) return next(new AppError('Project not found', 404));

  // Archive instead of hard delete for data safety
  project.isArchived = true;
  await project.save();
  await Task.updateMany({ projectId: project._id }, { isArchived: true });

  res.json({ success: true, message: 'Project archived successfully' });
});

// ─── POST /api/v1/projects/:id/members ───────────────────────────────────────
exports.addMember = asyncHandler(async (req, res, next) => {
  const { userId, role = 'member' } = req.body;

  const project = await Project.findOne({
    _id: req.params.id,
    organizationId: req.user.organizationId,
  });

  if (!project) return next(new AppError('Project not found', 404));

  const alreadyMember = project.members.some((m) => m.userId.toString() === userId);
  if (alreadyMember) return next(new AppError('User is already a project member', 409));

  const userToAdd = await User.findOne({ _id: userId, organizationId: req.user.organizationId });
  if (!userToAdd) return next(new AppError('User not found in your organization', 404));

  project.members.push({ userId, role });
  await project.save();
  await project.populate('members.userId', 'name avatar email');

  res.json({ success: true, data: project.members });
});

// ─── DELETE /api/v1/projects/:id/members/:userId ─────────────────────────────
exports.removeMember = asyncHandler(async (req, res, next) => {
  const project = await Project.findOne({
    _id: req.params.id,
    organizationId: req.user.organizationId,
  });

  if (!project) return next(new AppError('Project not found', 404));
  if (project.ownerId.toString() === req.params.userId) {
    return next(new AppError('Cannot remove the project owner', 400));
  }

  project.members = project.members.filter((m) => m.userId.toString() !== req.params.userId);
  await project.save();

  res.json({ success: true, message: 'Member removed from project' });
});
