/**
 * Dashboard statistics (admin)
 */
import Teacher from '../models/Teacher.js';
import Classroom from '../models/Classroom.js';
import Subject from '../models/Subject.js';
import Schedule from '../models/Schedule.js';
import User from '../models/User.js';

export const getStats = async (req, res, next) => {
  try {
    const [teachers, classrooms, subjects, scheduleCount, users] = await Promise.all([
      Teacher.countDocuments({ isActive: true }),
      Classroom.countDocuments({ isActive: true }),
      Subject.countDocuments({ isActive: true }),
      Schedule.countDocuments(),
      User.countDocuments(),
    ]);
    res.json({
      teachers,
      classrooms,
      subjects,
      scheduleEntries: scheduleCount,
      users,
    });
  } catch (err) {
    next(err);
  }
};
