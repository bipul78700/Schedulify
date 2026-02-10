/**
 * Validation middleware - collects express-validator errors
 */
import { validationResult } from 'express-validator';

export const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (errors.isEmpty()) return next();
  const messages = errors.array().map((e) => e.msg).join('. ');
  return res.status(400).json({ message: messages });
};
