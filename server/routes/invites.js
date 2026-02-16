// routes/invites.js
const express = require('express');
const router = express.Router();
const { protect, requireOrganization, authorize } = require('../middleware/auth');
const asyncHandler = require('../middleware/asyncHandler');
const User = require('../models/User');
const sendEmail = require('../utils/sendEmail');
const AppError = require('../utils/AppError');
const crypto = require('crypto');

router.use(protect, requireOrganization);

// POST /api/v1/invites - Invite user to organization by email
router.post('/', authorize('admin', 'super_admin'), asyncHandler(async (req, res, next) => {
  const { email, role = 'member' } = req.body;

  const existingUser = await User.findOne({ email, organizationId: req.user.organizationId });
  if (existingUser) return next(new AppError('User is already in your organization', 409));

  const inviteToken = crypto.randomBytes(32).toString('hex');
  const inviteUrl = `${process.env.CLIENT_URL}/accept-invite/${inviteToken}?org=${req.user.organizationId}&role=${role}`;

  await sendEmail({
    to: email,
    subject: `${req.user.name} invited you to join TaskFlow`,
    template: 'invite',
    data: { inviterName: req.user.name, inviteUrl, role },
  });

  res.json({ success: true, message: `Invitation sent to ${email}` });
}));

module.exports = router;
