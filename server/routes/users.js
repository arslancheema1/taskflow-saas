// routes/users.js
const express = require('express');
const router = express.Router();
const { protect, authorize, requireOrganization } = require('../middleware/auth');
const asyncHandler = require('../middleware/asyncHandler');
const User = require('../models/User');
const AppError = require('../utils/AppError');

router.use(protect, requireOrganization);

// GET /api/v1/users - List org members
router.get('/', asyncHandler(async (req, res) => {
  const users = await User.find({ organizationId: req.user.organizationId, isActive: true })
    .select('name email avatar role lastLogin createdAt');
  res.json({ success: true, data: users });
}));

// GET /api/v1/users/:id
router.get('/:id', asyncHandler(async (req, res, next) => {
  const user = await User.findOne({ _id: req.params.id, organizationId: req.user.organizationId })
    .select('name email avatar role lastLogin createdAt preferences');
  if (!user) return next(new AppError('User not found', 404));
  res.json({ success: true, data: user });
}));

// PUT /api/v1/users/profile - Update own profile
router.put('/profile', asyncHandler(async (req, res) => {
  const { name, avatar, preferences } = req.body;
  const user = await User.findByIdAndUpdate(
    req.user._id,
    { name, avatar, preferences },
    { new: true, runValidators: true }
  ).select('-password -refreshTokens');
  res.json({ success: true, data: user });
}));

// PUT /api/v1/users/change-password
router.put('/change-password', asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.comparePassword(req.body.currentPassword))) {
    return next(new AppError('Current password is incorrect', 400));
  }
  user.password = req.body.newPassword;
  await user.save();
  res.json({ success: true, message: 'Password changed successfully' });
}));

// PATCH /api/v1/users/:id/role - Change user role (admin only)
router.patch('/:id/role', authorize('admin', 'super_admin'), asyncHandler(async (req, res, next) => {
  const user = await User.findOneAndUpdate(
    { _id: req.params.id, organizationId: req.user.organizationId },
    { role: req.body.role },
    { new: true }
  );
  if (!user) return next(new AppError('User not found', 404));
  res.json({ success: true, data: user });
}));

module.exports = router;

