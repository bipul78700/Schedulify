/**
 * TimeSlot model - Defines periods (e.g. 9:00-10:00)
 */
import mongoose from 'mongoose';

const timeSlotSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true }, // e.g. "Period 1"
    startTime: { type: String, required: true }, // "09:00"
    endTime: { type: String, required: true },   // "10:00"
    order: { type: Number, default: 0 },        // For sorting (1, 2, 3...)
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model('TimeSlot', timeSlotSchema);
