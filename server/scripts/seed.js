/**
 * Seed script: creates admin user and sample teachers, classrooms, subjects, time slots.
 * Run: node scripts/seed.js (from server folder, with MONGODB_URI set)
 */
import 'dotenv/config';
import mongoose from 'mongoose';
import User from '../models/User.js';
import Teacher from '../models/Teacher.js';
import Classroom from '../models/Classroom.js';
import Subject from '../models/Subject.js';
import TimeSlot from '../models/TimeSlot.js';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://vishal:VISHAL78700@cluster0.dgi014j.mongodb.net/schedulify';

async function seed() {
  await mongoose.connect(MONGODB_URI);
  console.log('Connected to MongoDB');

  const existingAdmin = await User.findOne({ email: 'admin@schedulify.com' });
  if (!existingAdmin) {
    await User.create({
      name: 'Admin',
      email: 'admin@schedulify.com',
      password: 'admin123',
      role: 'admin',
    });
    console.log('Admin user created: admin@schedulify.com / admin123');
  } else {
    console.log('Admin user already exists');
  }

  if ((await Subject.countDocuments()) === 0) {
    const subjects = await Subject.insertMany([
      { name: 'Mathematics', code: 'MATH101', duration: 1 },
      { name: 'Physics', code: 'PHY101', duration: 1 },
      { name: 'Chemistry', code: 'CHEM101', duration: 1 },
      { name: 'English', code: 'ENG101', duration: 1 },
      { name: 'Computer Science', code: 'CS101', duration: 1 },
    ]);
    console.log('Subjects created:', subjects.length);
  }

  if ((await TimeSlot.countDocuments()) === 0) {
    const slots = await TimeSlot.insertMany([
      { name: 'Period 1', startTime: '09:00', endTime: '10:00', order: 1 },
      { name: 'Period 2', startTime: '10:00', endTime: '11:00', order: 2 },
      { name: 'Period 3', startTime: '11:15', endTime: '12:15', order: 3 },
      { name: 'Period 4', startTime: '12:15', endTime: '13:15', order: 4 },
      { name: 'Period 5', startTime: '14:00', endTime: '15:00', order: 5 },
      { name: 'Period 6', startTime: '15:00', endTime: '16:00', order: 6 },
    ]);
    console.log('Time slots created:', slots.length);
  }

  const subjects = await Subject.find();
  const timeSlots = await TimeSlot.find();

  if ((await Classroom.countDocuments()) === 0) {
    await Classroom.insertMany([
      { roomNumber: 'R101', capacity: 40, type: 'lecture' },
      { roomNumber: 'R102', capacity: 40, type: 'lecture' },
      { roomNumber: 'R201', capacity: 30, type: 'lab' },
    ]);
    console.log('Classrooms created');
  }

  if ((await Teacher.countDocuments()) === 0 && subjects.length && timeSlots.length) {
    const allSlotIds = timeSlots.map((s) => s._id);
    const availability = [0, 1, 2, 3, 4].map((day) => ({ day, slots: allSlotIds }));
    await Teacher.insertMany([
      { name: 'Dr. Smith', email: 'smith@school.com', subjects: [subjects[0]._id, subjects[1]._id], availability, maxHoursPerDay: 6 },
      { name: 'Dr. Jones', email: 'jones@school.com', subjects: [subjects[2]._id, subjects[3]._id], availability, maxHoursPerDay: 6 },
      { name: 'Ms. Davis', email: 'davis@school.com', subjects: [subjects[4]._id], availability, maxHoursPerDay: 6 },
    ]);
    console.log('Teachers created');
  }

  await mongoose.disconnect();
  console.log('Seed completed.');
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
