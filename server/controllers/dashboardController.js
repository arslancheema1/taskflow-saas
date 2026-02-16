const Task = require('../models/Task');
const Project = require('../models/Project');
const User = require('../models/User');
const asyncHandler = require('../middleware/asyncHandler');

// ─── GET /api/v1/dashboard ────────────────────────────────────────────────────
exports.getDashboard = asyncHandler(async (req, res) => {
  const orgId = req.user.organizationId;
  const userId = req.user._id;
  const now = new Date();
  const startOfWeek = new Date(now); startOfWeek.setDate(now.getDate() - now.getDay());
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  // Run queries in parallel
  const [
    totalTasks,
    myTasks,
    completedThisWeek,
    overdueTasks,
    activeProjects,
    teamSize,
    tasksByStatus,
    tasksByPriority,
    recentActivity,
    upcomingDeadlines,
    myRecentTasks,
  ] = await Promise.all([
    Task.countDocuments({ organizationId: orgId, isArchived: false }),
    Task.countDocuments({ organizationId: orgId, assignees: userId, isArchived: false, status: { $ne: 'done' } }),
    Task.countDocuments({ organizationId: orgId, status: 'done', completedAt: { $gte: startOfWeek } }),
    Task.countDocuments({ organizationId: orgId, isArchived: false, dueDate: { $lt: now }, status: { $nin: ['done', 'cancelled'] } }),
    Project.countDocuments({ organizationId: orgId, status: 'active', isArchived: false }),
    User.countDocuments({ organizationId: orgId, isActive: true }),
    Task.aggregate([
      { $match: { organizationId: orgId, isArchived: false } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Task.aggregate([
      { $match: { organizationId: orgId, isArchived: false } },
      { $group: { _id: '$priority', count: { $sum: 1 } } },
    ]),
    Task.find({ organizationId: orgId })
      .sort('-updatedAt')
      .limit(10)
      .select('title status updatedAt assignees')
      .populate('assignees', 'name avatar'),
    Task.find({
      organizationId: orgId,
      isArchived: false,
      dueDate: { $gte: now, $lte: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000) },
      status: { $nin: ['done', 'cancelled'] },
    })
      .sort('dueDate')
      .limit(5)
      .populate('projectId', 'name color')
      .populate('assignees', 'name avatar'),
    Task.find({ organizationId: orgId, assignees: userId, isArchived: false })
      .sort('-updatedAt')
      .limit(5)
      .select('title status priority dueDate projectId')
      .populate('projectId', 'name color'),
  ]);

  // Monthly completion trend (last 6 months)
  const monthlyTrend = await Task.aggregate([
    {
      $match: {
        organizationId: orgId,
        status: 'done',
        completedAt: { $gte: new Date(now.getFullYear(), now.getMonth() - 5, 1) },
      },
    },
    {
      $group: {
        _id: { year: { $year: '$completedAt' }, month: { $month: '$completedAt' } },
        count: { $sum: 1 },
      },
    },
    { $sort: { '_id.year': 1, '_id.month': 1 } },
  ]);

  const statusMap = tasksByStatus.reduce((acc, s) => ({ ...acc, [s._id]: s.count }), {});
  const priorityMap = tasksByPriority.reduce((acc, p) => ({ ...acc, [p._id]: p.count }), {});

  res.json({
    success: true,
    data: {
      stats: {
        totalTasks,
        myOpenTasks: myTasks,
        completedThisWeek,
        overdueTasks,
        activeProjects,
        teamSize,
      },
      tasksByStatus: statusMap,
      tasksByPriority: priorityMap,
      monthlyTrend,
      upcomingDeadlines,
      myRecentTasks,
      recentActivity,
    },
  });
});
