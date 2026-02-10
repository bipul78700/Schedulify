/**
 * Subject model - Courses with duration
 */
import mongoose from 'mongoose';

const subjectSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Subject name is required'], trim: true },
    code: { type: String, trim: true, unique: true, sparse: true },
    duration: { type: Number, required: [true, 'Duration is required'], min: 1, default: 1 }, // in slots (e.g. 1 = 1 period)
    type: { type: String, enum: ['theory', 'lab', 'both'], default: 'theory' },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model('Subject', subjectSchema);
