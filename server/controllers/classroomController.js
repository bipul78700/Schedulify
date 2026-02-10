/**
 * Classroom CRUD
 */
import Classroom from '../models/Classroom.js';

export const getClassrooms = async (req, res, next) => {
  try {
    const classrooms = await Classroom.find({ isActive: true }).sort({ roomNumber: 1 });
    res.json(classrooms);
  } catch (err) {
    next(err);
  }
};

export const getClassroomById = async (req, res, next) => {
  try {
    const room = await Classroom.findById(req.params.id);
    if (!room) return res.status(404).json({ message: 'Classroom not found.' });
    res.json(room);
  } catch (err) {
    next(err);
  }
};

export const createClassroom = async (req, res, next) => {
  try {
    const classroom = await Classroom.create(req.body);
    res.status(201).json(classroom);
  } catch (err) {
    next(err);
  }
};

export const updateClassroom = async (req, res, next) => {
  try {
    const classroom = await Classroom.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!classroom) return res.status(404).json({ message: 'Classroom not found.' });
    res.json(classroom);
  } catch (err) {
    next(err);
  }
};

export const deleteClassroom = async (req, res, next) => {
  try {
    const classroom = await Classroom.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
    if (!classroom) return res.status(404).json({ message: 'Classroom deactivated.' });
    res.json({ message: 'Classroom deactivated.', classroom });
  } catch (err) {
    next(err);
  }
};
