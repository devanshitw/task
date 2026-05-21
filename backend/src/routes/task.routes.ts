import { Router } from 'express';
import { TaskController } from '../controllers/task.controller';
import { authenticate } from '../middleware/auth';
import { validate } from '../middleware/validation';
import { createTaskValidator, updateTaskValidator } from '../validators/task.validator';

const router = Router();
const taskController = new TaskController();

// All task routes require authentication
router.use(authenticate);

router.post('/', validate(createTaskValidator), taskController.createTask.bind(taskController));
router.get('/', taskController.getTasks.bind(taskController));
router.get('/stats', taskController.getTaskStats.bind(taskController));
router.get('/:id', taskController.getTaskById.bind(taskController));
router.put('/:id', validate(updateTaskValidator), taskController.updateTask.bind(taskController));
router.delete('/:id', taskController.deleteTask.bind(taskController));

export default router;
