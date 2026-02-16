const express = require('express');
const router = express.Router();
const { protect, requireOrganization } = require('../middleware/auth');
const {
  getTasks, getTask, createTask, updateTask, deleteTask, addComment, toggleChecklistItem,
} = require('../controllers/taskController');

router.use(protect, requireOrganization);

router.route('/').get(getTasks).post(createTask);
router.route('/:id').get(getTask).put(updateTask).delete(deleteTask);
router.post('/:id/comments', addComment);
router.patch('/:id/checklist/:itemId', toggleChecklistItem);

module.exports = router;
