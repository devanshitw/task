import { body } from 'express-validator';
import { TaskStatus, TaskPriority } from '../models/Task';

export const createTaskValidator = [
  body('title').trim().isLength({ min: 3, max: 100 }).withMessage('Title must be between 3 and 100 characters'),
  body('description').trim().isLength({ min: 1, max: 500 }).withMessage('Description cannot exceed 500 characters'),
  body('status').optional().isIn(Object.values(TaskStatus)).withMessage('Invalid status'),
  body('priority').optional().isIn(Object.values(TaskPriority)).withMessage('Invalid priority'),
  body('assignedTo').optional().isMongoId().withMessage('Invalid assignedTo user ID'),
  body('dueDate').optional().isISO8601().toDate().withMessage('Invalid due date'),
];

export const updateTaskValidator = [
  body('title').optional().trim().isLength({ min: 3, max: 100 }).withMessage('Title must be between 3 and 100 characters'),
  body('description').optional().trim().isLength({ min: 1, max: 500 }).withMessage('Description cannot exceed 500 characters'),
  body('status').optional().isIn(Object.values(TaskStatus)).withMessage('Invalid status'),
  body('priority').optional().isIn(Object.values(TaskPriority)).withMessage('Invalid priority'),
  body('assignedTo').optional().isMongoId().withMessage('Invalid assignedTo user ID'),
  body('dueDate').optional().isISO8601().toDate().withMessage('Invalid due date'),
];
