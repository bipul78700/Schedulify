/**
 * Schedule model - Single timetable entry (teacher + room + subject + day + slot)
 */
import mongoose from 'mongoose';

const scheduleSchema = new mongoose.Schema(
  {
    teacherId: { type: mongoose.Schema.Types.ObjectId, ref: 'Teacher', required: true },
    classroomId: { type: mongoose.Schema.Types.ObjectId, ref: 'Classroom', required: true },
    subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
    timeSlotId: { type: mongoose.Schema.Types.ObjectId, ref: 'TimeSlot', required: true },
    day: { type: Number, required: true, min: 0, max: 6 }, // 0=Monday .. 6=Sunday
    // Optional: class/section this slot is for (e.g. "10-A", "CS-3")
    classGroup: { type: String, trim: true, default: null },
  },
  { timestamps: true }
);

// Compound index to prevent duplicate booking (same room, same day, same slot)
scheduleSchema.index({ classroomId: 1, day: 1, timeSlotId: 1 }, { unique: true });
scheduleSchema.index({ teacherId: 1, day: 1, timeSlotId: 1 }, { unique: true });

export default mongoose.model('Schedule', scheduleSchema);
