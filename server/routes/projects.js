const express = require('express');
const router = express.Router();
const { protect, authorize, requireOrganization } = require('../middleware/auth');
const {
  getProjects, getProject, createProject, updateProject, deleteProject, addMember, removeMember,
} = require('../controllers/projectController');

router.use(protect, requireOrganization);

router.route('/')
  .get(getProjects)
  .post(createProject);

router.route('/:id')
  .get(getProject)
  .put(updateProject)
  .delete(authorize('admin', 'super_admin'), deleteProject);

router.route('/:id/members')
  .post(authorize('admin', 'manager', 'super_admin'), addMember);

router.route('/:id/members/:userId')
  .delete(authorize('admin', 'manager', 'super_admin'), removeMember);

module.exports = router;
