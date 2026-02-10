/**
 * Timetable generation algorithm - assigns teacher, room, time slot without conflicts
 */
import Schedule from '../models/Schedule.js';
import Teacher from '../models/Teacher.js';
import Classroom from '../models/Classroom.js';
import TimeSlot from '../models/TimeSlot.js';

const DAYS = 5; // Monday to Friday

/**
 * Build availability set for teacher: Set of "day-slotId" where teacher is free
 */
function getTeacherAvailableSlots(teacher) {
  const set = new Set();
  for (const av of teacher.availability || []) {
    const day = av.day;
    for (const slot of av.slots || []) {
      const slotId = slot._id ? slot._id.toString() : slot.toString();
      set.add(`${day}-${slotId}`);
    }
  }
  return set;
}

/**
 * Get teacher's hours already assigned per day (for maxHoursPerDay limit)
 */
function getTeacherHoursPerDay(scheduleByTeacher, teacherId) {
  const byDay = {};
  for (let d = 0; d < DAYS; d++) byDay[d] = 0;
  const list = scheduleByTeacher.get(teacherId.toString()) || [];
  for (const s of list) {
    byDay[s.day] = (byDay[s.day] || 0) + 1;
  }
  return byDay;
}

/**
 * Auto-generate timetable: place each (teacher, subject) with 2 periods per week by default
 */
export async function generateTimetable(options = {}) {
  const { clearExisting = true, periodsPerSubject = 2, classGroup = null } = options;

  if (clearExisting) {
    await Schedule.deleteMany({});
  }

  const [teachers, classrooms, timeSlots] = await Promise.all([
    Teacher.find({ isActive: true }).populate('subjects').populate('availability.slots'),
    Classroom.find({ isActive: true }),
    TimeSlot.find({ isActive: true }).sort({ order: 1 }),
  ]);

  if (!timeSlots.length) throw new Error('No time slots defined. Please add time slots first.');
  if (!classrooms.length) throw new Error('No classrooms defined.');
  if (!teachers.length) throw new Error('No teachers defined.');

  const slotIds = timeSlots.map((s) => s._id.toString());
  const teacherAvailable = new Map(); // teacherId -> Set of "day-slotId"
  for (const t of teachers) {
    teacherAvailable.set(t._id.toString(), getTeacherAvailableSlots(t));
  }

  const usedTeacher = new Map(); // "teacherId-day-slotId" -> true
  const usedRoom = new Map();   // "roomId-day-slotId" -> true
  const scheduleByTeacher = new Map(); // teacherId -> [ { day, timeSlotId } ]

  const entries = [];

  for (const teacher of teachers) {
    const tid = teacher._id.toString();
    const available = teacherAvailable.get(tid);
    if (!available || available.size === 0) continue;

    const subjectIds = (teacher.subjects || []).map((s) => s._id.toString());
    if (!subjectIds.length) continue;

    let periodsToAssign = subjectIds.length * periodsPerSubject;
    const hoursPerDay = getTeacherHoursPerDay(scheduleByTeacher, teacher._id);
    const maxPerDay = teacher.maxHoursPerDay || 6;

    for (let p = 0; p < periodsToAssign; p++) {
      const subjectId = subjectIds[p % subjectIds.length];
      let placed = false;

      for (let day = 0; day < DAYS && !placed; day++) {
        if (hoursPerDay[day] >= maxPerDay) continue;
        for (const slot of timeSlots) {
          const slotId = slot._id.toString();
          const keyT = `${tid}-${day}-${slotId}`;
          if (usedTeacher.get(keyT)) continue;
          if (!available.has(`${day}-${slotId}`)) continue;

          let roomFound = null;
          for (const room of classrooms) {
            const rid = room._id.toString();
            const keyR = `${rid}-${day}-${slotId}`;
            if (!usedRoom.get(keyR)) {
              roomFound = room;
              break;
            }
          }
          if (!roomFound) continue;

          usedTeacher.set(keyT, true);
          usedRoom.set(`${roomFound._id.toString()}-${day}-${slotId}`, true);
          hoursPerDay[day] = (hoursPerDay[day] || 0) + 1;

          entries.push({
            teacherId: teacher._id,
            classroomId: roomFound._id,
            subjectId,
            timeSlotId: slot._id,
            day,
            classGroup: classGroup || undefined,
          });
          placed = true;
          break;
        }
      }
    }
  }

  if (entries.length) {
    await Schedule.insertMany(entries);
  }
  return { generated: entries.length, entries };
}
