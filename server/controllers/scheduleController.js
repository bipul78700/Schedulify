/**
 * Schedule CRUD, generate, conflict check, export
 */
import Schedule from '../models/Schedule.js';
import { generateTimetable } from '../services/timetableService.js';

// GET /api/schedule - list with optional filters
export const getSchedule = async (req, res, next) => {
  try {
    const { teacherId, classroomId, day, classGroup } = req.query;
    const filter = {};
    if (teacherId) filter.teacherId = teacherId;
    if (classroomId) filter.classroomId = classroomId;
    if (day !== undefined && day !== '') filter.day = Number(day);
    if (classGroup) filter.classGroup = classGroup;

    const schedule = await Schedule.find(filter)
      .populate('teacherId', 'name')
      .populate('classroomId', 'roomNumber capacity type')
      .populate('subjectId', 'name code duration')
      .populate('timeSlotId', 'name startTime endTime order')
      .sort({ day: 1, 'timeSlotId.order': 1 });
    res.json(schedule);
  } catch (err) {
    next(err);
  }
};

// GET /api/schedule/conflicts - check for conflicts
export const checkConflicts = async (req, res, next) => {
  try {
    const schedule = await Schedule.find()
      .populate('timeSlotId', 'name startTime endTime');
    const teacherSlots = new Map(); // "teacherId-day-slotId"
    const roomSlots = new Map();
    const conflicts = [];

    for (const s of schedule) {
      const tKey = `${s.teacherId}-${s.day}-${s.timeSlotId?._id || s.timeSlotId}`;
      const rKey = `${s.classroomId}-${s.day}-${s.timeSlotId?._id || s.timeSlotId}`;
      if (teacherSlots.has(tKey)) conflicts.push({ type: 'teacher', entry: s, message: 'Teacher double-booked' });
      else teacherSlots.set(tKey, s);
      if (roomSlots.has(rKey)) conflicts.push({ type: 'room', entry: s, message: 'Room double-booked' });
      else roomSlots.set(rKey, s);
    }
    res.json({ conflicts, hasConflicts: conflicts.length > 0 });
  } catch (err) {
    next(err);
  }
};

// POST /api/schedule/generate
export const generate = async (req, res, next) => {
  try {
    const result = await generateTimetable(req.body);
    res.json({ message: 'Timetable generated.', ...result });
  } catch (err) {
    next(err);
  }
};

// POST /api/schedule - add single entry (manual) with conflict check
export const createScheduleEntry = async (req, res, next) => {
  try {
    const { teacherId, classroomId, subjectId, timeSlotId, day, classGroup } = req.body;
    const existingTeacher = await Schedule.findOne({ teacherId, day, timeSlotId });
    if (existingTeacher) {
      return res.status(400).json({ message: 'Teacher is already assigned in this time slot on this day.' });
    }
    const existingRoom = await Schedule.findOne({ classroomId, day, timeSlotId });
    if (existingRoom) {
      return res.status(400).json({ message: 'Classroom is already booked in this time slot on this day.' });
    }
    const entry = await Schedule.create({
      teacherId,
      classroomId,
      subjectId,
      timeSlotId,
      day: Number(day),
      classGroup: classGroup || null,
    });
    const populated = await Schedule.findById(entry._id)
      .populate('teacherId', 'name')
      .populate('classroomId', 'roomNumber')
      .populate('subjectId', 'name')
      .populate('timeSlotId', 'name startTime endTime');
    res.status(201).json(populated);
  } catch (err) {
    next(err);
  }
};

// POST /api/schedule/self - teacher creates their own schedule entry
export const createTeacherSelfEntry = async (req, res, next) => {
  try {
    const { classroomId, subjectId, timeSlotId, day, classGroup } = req.body;
    const teacherId = req.user?.teacherId;

    if (!teacherId) {
      return res.status(400).json({ message: 'No teacher profile linked to this user.' });
    }

    const existingTeacher = await Schedule.findOne({ teacherId, day, timeSlotId });
    if (existingTeacher) {
      return res.status(400).json({ message: 'You are already assigned in this time slot on this day.' });
    }

    const existingRoom = await Schedule.findOne({ classroomId, day, timeSlotId });
    if (existingRoom) {
      return res.status(400).json({ message: 'Classroom is already booked in this time slot on this day.' });
    }

    const entry = await Schedule.create({
      teacherId,
      classroomId,
      subjectId,
      timeSlotId,
      day: Number(day),
      classGroup: classGroup || null,
    });

    const populated = await Schedule.findById(entry._id)
      .populate('teacherId', 'name')
      .populate('classroomId', 'roomNumber')
      .populate('subjectId', 'name')
      .populate('timeSlotId', 'name startTime endTime');
    res.status(201).json(populated);
  } catch (err) {
    next(err);
  }
};

// PUT /api/schedule/:id
export const updateScheduleEntry = async (req, res, next) => {
  try {
    const { teacherId, classroomId, subjectId, timeSlotId, day, classGroup } = req.body;
    const current = await Schedule.findById(req.params.id);
    if (!current) return res.status(404).json({ message: 'Schedule entry not found.' });

    const t = teacherId || current.teacherId;
    const r = classroomId || current.classroomId;
    const d = day !== undefined ? Number(day) : current.day;
    const ts = timeSlotId || current.timeSlotId;

    const existingTeacher = await Schedule.findOne({ teacherId: t, day: d, timeSlotId: ts, _id: { $ne: req.params.id } });
    if (existingTeacher) return res.status(400).json({ message: 'Teacher conflict.' });
    const existingRoom = await Schedule.findOne({ classroomId: r, day: d, timeSlotId: ts, _id: { $ne: req.params.id } });
    if (existingRoom) return res.status(400).json({ message: 'Classroom conflict.' });

    const entry = await Schedule.findByIdAndUpdate(
      req.params.id,
      { teacherId: t, classroomId: r, subjectId: subjectId || current.subjectId, timeSlotId: ts, day: d, classGroup: classGroup !== undefined ? classGroup : current.classGroup },
      { new: true }
    )
      .populate('teacherId', 'name')
      .populate('classroomId', 'roomNumber')
      .populate('subjectId', 'name')
      .populate('timeSlotId', 'name startTime endTime');
    res.json(entry);
  } catch (err) {
    next(err);
  }
};

// DELETE /api/schedule/:id
export const deleteScheduleEntry = async (req, res, next) => {
  try {
    const entry = await Schedule.findByIdAndDelete(req.params.id);
    if (!entry) return res.status(404).json({ message: 'Schedule entry not found.' });
    res.json({ message: 'Entry deleted.' });
  } catch (err) {
    next(err);
  }
};

// GET /api/schedule/export/excel - export as Excel (JSON array for xlsx)
export const exportExcel = async (req, res, next) => {
  try {
    const schedule = await Schedule.find()
      .populate('teacherId', 'name')
      .populate('classroomId', 'roomNumber')
      .populate('subjectId', 'name code')
      .populate('timeSlotId', 'name startTime endTime')
      .sort({ day: 1, 'timeSlotId.order': 1 });
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
    const rows = schedule.map((s) => ({
      Day: days[s.day],
      'Time Slot': s.timeSlotId?.name || '',
      'Start': s.timeSlotId?.startTime || '',
      'End': s.timeSlotId?.endTime || '',
      Teacher: s.teacherId?.name || '',
      Classroom: s.classroomId?.roomNumber || '',
      Subject: s.subjectId?.name || '',
      'Class/Group': s.classGroup || '',
    }));
    req.exportData = rows;
    next();
  } catch (err) {
    next(err);
  }
};
