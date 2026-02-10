import express from 'express';
import { body } from 'express-validator';
import { getSubjects, getSubjectById, createSubject, updateSubject, deleteSubject } from '../controllers/subjectController.js';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = express.Router();

router.get('/', protect, getSubjects);
router.get('/:id', protect, getSubjectById);

router.post(
  '/',
  protect,
  authorize('admin'),
  [
    body('name').trim().notEmpty().withMessage('Subject name is required'),
    body('duration').optional().isInt({ min: 1 }).withMessage('Duration must be at least 1'),
  ],
  validate,
  createSubject
);
router.put('/:id', protect, authorize('admin'), updateSubject);
router.delete('/:id', protect, authorize('admin'), deleteSubject);

export default router;
