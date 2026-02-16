const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('./asyncHandler');

// ─── Protect: Verify JWT ─────────────────────────────────────────────────────
exports.protect = asyncHandler(async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return next(new AppError('Not authorized to access this route', 401));
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password -refreshTokens -passwordResetToken -emailVerifyToken');

    if (!user) {
      return next(new AppError('User no longer exists', 401));
    }

    if (!user.isActive) {
      return next(new AppError('Your account has been deactivated', 403));
    }

    req.user = user;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return next(new AppError('Token has expired. Please log in again', 401));
    }
    return next(new AppError('Invalid token. Please log in again', 401));
  }
});

// ─── Authorize: Role-based access ────────────────────────────────────────────
exports.authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return next(
        new AppError(`Role '${req.user.role}' is not authorized to perform this action`, 403)
      );
    }
    next();
  };
};

// ─── Organization membership guard ───────────────────────────────────────────
exports.requireOrganization = asyncHandler(async (req, res, next) => {
  if (!req.user.organizationId) {
    return next(new AppError('You must belong to an organization to access this resource', 403));
  }
  next();
});

// ─── Project membership guard ─────────────────────────────────────────────────
exports.requireProjectAccess = (minRole = 'viewer') => {
  const roleHierarchy = { viewer: 0, member: 1, manager: 2, admin: 3 };

  return asyncHandler(async (req, res, next) => {
    const Project = require('../models/Project');
    const projectId = req.params.projectId || req.params.id || req.body.projectId;

    const project = await Project.findOne({
      _id: projectId,
      organizationId: req.user.organizationId,
    });

    if (!project) {
      return next(new AppError('Project not found', 404));
    }

    // Super admin and org admin bypass project-level checks
    if (['super_admin', 'admin'].includes(req.user.role)) {
      req.project = project;
      return next();
    }

    const member = project.members.find((m) => m.userId.toString() === req.user._id.toString());

    if (!member && project.visibility === 'private') {
      return next(new AppError('You do not have access to this project', 403));
    }

    const userProjectRole = member?.role || 'viewer';
    if (roleHierarchy[userProjectRole] < roleHierarchy[minRole]) {
      return next(new AppError(`You need at least '${minRole}' access to perform this action`, 403));
    }

    req.project = project;
    req.projectRole = userProjectRole;
    next();
  });
};
