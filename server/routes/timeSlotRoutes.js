import express from 'express';
import { body } from 'express-validator';
import {
  getTimeSlots,
  getTimeSlotById,
  createTimeSlot,
  updateTimeSlot,
  deleteTimeSlot,
  bulkCreateTimeSlots,
} from '../controllers/timeSlotController.js';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = express.Router();

router.get('/', protect, getTimeSlots);
router.get('/:id', protect, getTimeSlotById);

router.post(
  '/',
  protect,
  authorize('admin'),
  [
    body('name').trim().notEmpty(),
    body('startTime').trim().notEmpty(),
    body('endTime').trim().notEmpty(),
  ],
  validate,
  createTimeSlot
);
router.post('/bulk', protect, authorize('admin'), bulkCreateTimeSlots);
router.put('/:id', protect, authorize('admin'), updateTimeSlot);
router.delete('/:id', protect, authorize('admin'), deleteTimeSlot);

export default router;
