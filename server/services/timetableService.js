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

function slotHasAnyClass(usedRoom, classrooms, day, slotIdStr) {
  return classrooms.some((room) => usedRoom.get(`${room._id.toString()}-${day}-${slotIdStr}`));
}

function pushPlannedEntry(
  entries,
  usedTeacher,
  usedRoom,
  scheduleByTeacher,
  teacher,
  subjectId,
  room,
  day,
  slot,
  classGroup
) {
  const tid = teacher._id.toString();
  const slotId = slot._id.toString();
  const keyT = `${tid}-${day}-${slotId}`;
  const keyR = `${room._id.toString()}-${day}-${slotId}`;
  usedTeacher.set(keyT, true);
  usedRoom.set(keyR, true);
  if (!scheduleByTeacher.has(tid)) scheduleByTeacher.set(tid, []);
  scheduleByTeacher.get(tid).push({ day, timeSlotId: slot._id });
  entries.push({
    teacherId: teacher._id,
    classroomId: room._id,
    subjectId,
    timeSlotId: slot._id,
    day,
    classGroup: classGroup || undefined,
  });
}

/**
 * Place one lesson in (day, slot) if a teacher, one of their subjects, and a room are free.
 */
function tryPlaceOneInSlot(
  teachers,
  classrooms,
  teacherAvailable,
  usedTeacher,
  usedRoom,
  scheduleByTeacher,
  entries,
  classGroup,
  subjectRotateByTeacher,
  day,
  slot
) {
  const slotId = slot._id.toString();

  const candidates = teachers.filter((t) => {
    const tid = t._id.toString();
    const av = teacherAvailable.get(tid);
    if (!av || !av.has(`${day}-${slotId}`)) return false;
    if (!t.subjects?.length) return false;
    if (usedTeacher.get(`${tid}-${day}-${slotId}`)) return false;
    const hours = getTeacherHoursPerDay(scheduleByTeacher, t._id);
    if (hours[day] >= (t.maxHoursPerDay || 6)) return false;
    return true;
  });

  candidates.sort((a, b) => {
    const ha = getTeacherHoursPerDay(scheduleByTeacher, a._id)[day];
    const hb = getTeacherHoursPerDay(scheduleByTeacher, b._id)[day];
    return ha - hb;
  });

  for (const teacher of candidates) {
    const tid = teacher._id.toString();
    const subjs = teacher.subjects;
    const i = subjectRotateByTeacher.get(tid) || 0;
    const subjectId = subjs[i % subjs.length]._id;
    subjectRotateByTeacher.set(tid, i + 1);

    for (const room of classrooms) {
      const keyR = `${room._id.toString()}-${day}-${slotId}`;
      if (usedRoom.get(keyR)) continue;
      pushPlannedEntry(
        entries,
        usedTeacher,
        usedRoom,
        scheduleByTeacher,
        teacher,
        subjectId,
        room,
        day,
        slot,
        classGroup
      );
      return true;
    }
  }
  return false;
}

function fillEmptyPeriodSlots(
  teachers,
  classrooms,
  timeSlots,
  teacherAvailable,
  usedTeacher,
  usedRoom,
  scheduleByTeacher,
  entries,
  classGroup,
  subjectRotateByTeacher
) {
  for (let day = 0; day < DAYS; day++) {
    for (const slot of timeSlots) {
      const slotId = slot._id.toString();
      if (slotHasAnyClass(usedRoom, classrooms, day, slotId)) continue;
      tryPlaceOneInSlot(
        teachers,
        classrooms,
        teacherAvailable,
        usedTeacher,
        usedRoom,
        scheduleByTeacher,
        entries,
        classGroup,
        subjectRotateByTeacher,
        day,
        slot
      );
    }
  }
}

/**
 * Auto-generate timetable: place each (teacher, subject) with 2 periods per week by default.
 * Optional fillAllPeriods: ensure every Mon–Fri time slot has at least one class when resources allow.
 */
export async function generateTimetable(options = {}) {
  const { clearExisting = true, periodsPerSubject = 2, classGroup = null, fillAllPeriods = false } = options;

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

  const teacherAvailable = new Map(); // teacherId -> Set of "day-slotId"
  for (const t of teachers) {
    teacherAvailable.set(t._id.toString(), getTeacherAvailableSlots(t));
  }

  const usedTeacher = new Map(); // "teacherId-day-slotId" -> true
  const usedRoom = new Map(); // "roomId-day-slotId" -> true
  const scheduleByTeacher = new Map(); // teacherId -> [ { day, timeSlotId } ]

  if (!clearExisting) {
    const existing = await Schedule.find({}).lean();
    for (const e of existing) {
      const tid = e.teacherId.toString();
      const slotId = e.timeSlotId.toString();
      const rid = e.classroomId.toString();
      usedTeacher.set(`${tid}-${e.day}-${slotId}`, true);
      usedRoom.set(`${rid}-${e.day}-${slotId}`, true);
      if (!scheduleByTeacher.has(tid)) scheduleByTeacher.set(tid, []);
      scheduleByTeacher.get(tid).push({ day: e.day, timeSlotId: e.timeSlotId });
    }
  }

  const entries = [];
  const subjectRotateByTeacher = fillAllPeriods ? new Map() : null;

  if (fillAllPeriods) {
    fillEmptyPeriodSlots(
      teachers,
      classrooms,
      timeSlots,
      teacherAvailable,
      usedTeacher,
      usedRoom,
      scheduleByTeacher,
      entries,
      classGroup,
      subjectRotateByTeacher
    );
  }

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
          if (!scheduleByTeacher.has(tid)) scheduleByTeacher.set(tid, []);
          scheduleByTeacher.get(tid).push({ day, timeSlotId: slot._id });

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

  if (fillAllPeriods) {
    fillEmptyPeriodSlots(
      teachers,
      classrooms,
      timeSlots,
      teacherAvailable,
      usedTeacher,
      usedRoom,
      scheduleByTeacher,
      entries,
      classGroup,
      subjectRotateByTeacher
    );
  }

  if (entries.length) {
    await Schedule.insertMany(entries);
  }
  return { generated: entries.length, entries };
}
