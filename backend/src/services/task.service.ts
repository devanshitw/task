import mongoose from 'mongoose';
import { Task, ITask, TaskStatus, TaskPriority } from '../models/Task';
import { NotFoundError, ValidationError, ForbiddenError } from '../utils/errors';
import { User } from '../models/User';
import { getSocketService } from '../socket';

export interface TaskFilters {
  status?: TaskStatus;
  priority?: TaskPriority;
  assignedTo?: string;
  createdBy?: string;
  dueDateFrom?: Date;
  dueDateTo?: Date;
}

export interface TaskCreateData {
  title: string;
  description: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  assignedTo?: string;
  dueDate?: Date;
}

export interface TaskUpdateData {
  title?: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  assignedTo?: string;
  dueDate?: Date;
}

export class TaskService {
  async createTask(userId: string, data: TaskCreateData): Promise<ITask> {
    if (data.assignedTo) {
      const assignedUser = await User.findById(data.assignedTo);
      if (!assignedUser) {
        throw new ValidationError('Assigned user not found');
      }
    }

    const task = await Task.create({
      ...data,
      createdBy: userId,
      assignedTo: data.assignedTo || null,
    });

    const populatedTask = await task.populate(['createdBy', 'assignedTo']);

    // Emit real-time event
    try {
      const socketService = getSocketService();
      socketService.emitTaskCreated(populatedTask);
    } catch (error) {
      // Socket service might not be initialized in tests
    }

    return populatedTask;
  }

  async getTasks(filters: TaskFilters = {}): Promise<ITask[]> {
    const query: any = {};

    if (filters.status) query.status = filters.status;
    if (filters.priority) query.priority = filters.priority;
    if (filters.assignedTo) query.assignedTo = filters.assignedTo;
    if (filters.createdBy) query.createdBy = filters.createdBy;

    if (filters.dueDateFrom || filters.dueDateTo) {
      query.dueDate = {};
      if (filters.dueDateFrom) query.dueDate.$gte = filters.dueDateFrom;
      if (filters.dueDateTo) query.dueDate.$lte = filters.dueDateTo;
    }

    const tasks = await Task.find(query)
      .populate('createdBy', 'name email')
      .populate('assignedTo', 'name email')
      .sort({ createdAt: -1 });

    return tasks;
  }

  async getTaskById(taskId: string): Promise<ITask> {
    if (!mongoose.Types.ObjectId.isValid(taskId)) {
      throw new ValidationError('Invalid task ID');
    }

    const task = await Task.findById(taskId)
      .populate('createdBy', 'name email')
      .populate('assignedTo', 'name email');

    if (!task) {
      throw new NotFoundError('Task not found');
    }

    return task;
  }

  async updateTask(taskId: string, userId: string, data: TaskUpdateData): Promise<ITask> {
    if (!mongoose.Types.ObjectId.isValid(taskId)) {
      throw new ValidationError('Invalid task ID');
    }

    const task = await Task.findById(taskId);
    if (!task) {
      throw new NotFoundError('Task not found');
    }

    // Only creator can update task
    if (task.createdBy.toString() !== userId) {
      throw new ForbiddenError('You can only update tasks you created');
    }

    if (data.assignedTo) {
      const assignedUser = await User.findById(data.assignedTo);
      if (!assignedUser) {
        throw new ValidationError('Assigned user not found');
      }
    }

    Object.assign(task, data);
    await task.save();

    const populatedTask = await task.populate(['createdBy', 'assignedTo']);

    // Emit real-time event
    try {
      const socketService = getSocketService();
      socketService.emitTaskUpdated(populatedTask);
    } catch (error) {
      // Socket service might not be initialized in tests
    }

    return populatedTask;
  }

  async deleteTask(taskId: string, userId: string): Promise<void> {
    if (!mongoose.Types.ObjectId.isValid(taskId)) {
      throw new ValidationError('Invalid task ID');
    }

    const task = await Task.findById(taskId);
    if (!task) {
      throw new NotFoundError('Task not found');
    }

    // Only creator can delete task
    if (task.createdBy.toString() !== userId) {
      throw new ForbiddenError('You can only delete tasks you created');
    }

    await task.deleteOne();

    // Emit real-time event
    try {
      const socketService = getSocketService();
      socketService.emitTaskDeleted(taskId);
    } catch (error) {
      // Socket service might not be initialized in tests
    }
  }

  async getTaskStats(userId: string): Promise<any> {
    const stats = await Task.aggregate([
      {
        $match: {
          $or: [{ createdBy: new mongoose.Types.ObjectId(userId) }, { assignedTo: new mongoose.Types.ObjectId(userId) }],
        },
      },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
        },
      },
    ]);

    return {
      total: stats.reduce((sum, stat) => sum + stat.count, 0),
      byStatus: stats.reduce((acc, stat) => {
        acc[stat._id] = stat.count;
        return acc;
      }, {} as Record<string, number>),
    };
  }
}
