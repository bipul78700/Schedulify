/**
 * Smart Classroom Scheduler - Backend Entry Point
 */
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import connectDB from './config/db.js';
import { logger } from './utils/logger.js';

// Routes
import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import teacherRoutes from './routes/teacherRoutes.js';
import classroomRoutes from './routes/classroomRoutes.js';
import subjectRoutes from './routes/subjectRoutes.js';
import timeSlotRoutes from './routes/timeSlotRoutes.js';
import scheduleRoutes from './routes/scheduleRoutes.js';
import { getStats } from './controllers/statsController.js';
import { protect, authorize } from './middleware/auth.js';

const app = express();
const PORT = process.env.PORT || 5000;

// Connect to MongoDB
connectDB();

// Middleware
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173', credentials: true }));
app.use(express.json());
app.use(morgan('dev'));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/teachers', teacherRoutes);
app.use('/api/classrooms', classroomRoutes);
app.use('/api/subjects', subjectRoutes);
app.use('/api/time-slots', timeSlotRoutes);
app.use('/api/schedule', scheduleRoutes);
app.get('/api/stats', protect, authorize('admin'), getStats);

// Health check
app.get('/api/health', (req, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));

// 404 handler
app.use((req, res) => res.status(404).json({ message: 'Route not found' }));

// Global error handler
app.use((err, req, res, next) => {
  logger.error(err.message);
  res.status(err.statusCode || 500).json({
    message: err.message || 'Internal Server Error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
});

app.listen(PORT, () => logger.info(`Server running on port ${PORT}`));
