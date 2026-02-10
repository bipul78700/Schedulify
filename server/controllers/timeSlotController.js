/**
 * TimeSlot CRUD
 */
import TimeSlot from '../models/TimeSlot.js';

export const getTimeSlots = async (req, res, next) => {
  try {
    const slots = await TimeSlot.find({ isActive: true }).sort({ order: 1 });
    res.json(slots);
  } catch (err) {
    next(err);
  }
};

export const getTimeSlotById = async (req, res, next) => {
  try {
    const slot = await TimeSlot.findById(req.params.id);
    if (!slot) return res.status(404).json({ message: 'Time slot not found.' });
    res.json(slot);
  } catch (err) {
    next(err);
  }
};

export const createTimeSlot = async (req, res, next) => {
  try {
    const slot = await TimeSlot.create(req.body);
    res.status(201).json(slot);
  } catch (err) {
    next(err);
  }
};

export const updateTimeSlot = async (req, res, next) => {
  try {
    const slot = await TimeSlot.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!slot) return res.status(404).json({ message: 'Time slot not found.' });
    res.json(slot);
  } catch (err) {
    next(err);
  }
};

export const deleteTimeSlot = async (req, res, next) => {
  try {
    const slot = await TimeSlot.findByIdAndDelete(req.params.id);
    if (!slot) return res.status(404).json({ message: 'Time slot not found.' });
    res.json({ message: 'Time slot deleted.' });
  } catch (err) {
    next(err);
  }
};

export const bulkCreateTimeSlots = async (req, res, next) => {
  try {
    const { slots } = req.body; // [{ name, startTime, endTime, order }, ...]
    const created = await TimeSlot.insertMany(slots);
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
};
