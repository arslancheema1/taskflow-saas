// routes/teams.js
const express = require('express');
const router = express.Router();
const { protect, requireOrganization } = require('../middleware/auth');
const asyncHandler = require('../middleware/asyncHandler');
const User = require('../models/User');
const Project = require('../models/Project');

router.use(protect, requireOrganization);

router.get('/overview', asyncHandler(async (req, res) => {
  const members = await User.find({ organizationId: req.user.organizationId, isActive: true })
    .select('name email avatar role lastLogin');
  const projects = await Project.find({ organizationId: req.user.organizationId, isArchived: false })
    .select('name status members');
  res.json({ success: true, data: { members, projects } });
}));

module.exports = router;
