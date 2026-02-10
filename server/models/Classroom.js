/**
 * Classroom model - Rooms with capacity and type
 */
import mongoose from 'mongoose';

const classroomSchema = new mongoose.Schema(
  {
    roomNumber: { type: String, required: [true, 'Room number is required'], trim: true, unique: true },
    capacity: { type: Number, required: [true, 'Capacity is required'], min: 1 },
    type: {
      type: String,
      enum: ['lecture', 'lab', 'seminar', 'general'],
      default: 'lecture',
    },
    facilities: [{ type: String, trim: true }],
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model('Classroom', classroomSchema);
