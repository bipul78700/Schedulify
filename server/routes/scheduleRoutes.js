import express from 'express';
import * as XLSX from 'xlsx';
import {
  getSchedule,
  checkConflicts,
  generate,
  createScheduleEntry,
  createTeacherSelfEntry,
  updateScheduleEntry,
  deleteScheduleEntry,
  exportExcel,
} from '../controllers/scheduleController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

router.get('/', protect, getSchedule);
router.get('/conflicts', protect, authorize('admin'), checkConflicts);
router.post('/generate', protect, authorize('admin'), generate);
router.post('/self', protect, authorize('teacher'), createTeacherSelfEntry);
router.post('/', protect, authorize('admin'), createScheduleEntry);
router.put('/:id', protect, authorize('admin'), updateScheduleEntry);
router.delete('/:id', protect, authorize('admin'), deleteScheduleEntry);

// Export Excel - controller sets req.exportData
router.get('/export/excel', protect, authorize('admin'), exportExcel, (req, res) => {
  if (!req.exportData) return res.status(500).json({ message: 'Export data not available.' });
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(req.exportData);
  XLSX.utils.book_append_sheet(wb, ws, 'Timetable');
  const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
  res.setHeader('Content-Disposition', 'attachment; filename=timetable.xlsx');
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.send(buf);
});

export default router;
