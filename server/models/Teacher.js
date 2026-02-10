/**
 * Teacher model - Faculty with subject and availability
 */
import mongoose from 'mongoose';

const teacherSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Teacher name is required'], trim: true },
    email: { type: String, trim: true, lowercase: true },
    // Subject IDs this teacher can teach (can teach multiple)
    subjects: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Subject' }],
    // Availability: array of { day, slots[] } - day: 0=Mon .. 6=Sun, slots: time slot IDs
    availability: [
      {
        day: { type: Number, min: 0, max: 6 },
        slots: [{ type: mongoose.Schema.Types.ObjectId, ref: 'TimeSlot' }],
      },
    ],
    maxHoursPerDay: { type: Number, default: 6, min: 1, max: 8 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model('Teacher', teacherSchema);
