import express from 'express';
import { body } from 'express-validator';
import { getClassrooms, getClassroomById, createClassroom, updateClassroom, deleteClassroom } from '../controllers/classroomController.js';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = express.Router();

router.get('/', protect, getClassrooms);
router.get('/:id', protect, getClassroomById);

router.post(
  '/',
  protect,
  authorize('admin'),
  [
    body('roomNumber').trim().notEmpty().withMessage('Room number is required'),
    body('capacity').isInt({ min: 1 }).withMessage('Capacity must be at least 1'),
  ],
  validate,
  createClassroom
);
router.put('/:id', protect, authorize('admin'), updateClassroom);
router.delete('/:id', protect, authorize('admin'), deleteClassroom);

export default router;
