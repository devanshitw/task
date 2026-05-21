import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Task, TaskStatus, TaskPriority, TaskFilters } from '../types';
import { apiService } from '../services/api';
import { socketService } from '../services/socket';
import TaskModal from '../components/TaskModal';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

const Dashboard: React.FC = () => {
  const { user, logout } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [filters, setFilters] = useState<TaskFilters>({});

  useEffect(() => {
    loadTasks();
    setupSocketListeners();

    return () => {
      socketService.off('task:created', handleTaskCreated);
      socketService.off('task:updated', handleTaskUpdated);
      socketService.off('task:deleted', handleTaskDeleted);
    };
  }, [filters]);

  const loadTasks = async () => {
    try {
      const data = await apiService.getTasks(filters);
      setTasks(data);
    } catch (error: any) {
      toast.error('Failed to load tasks');
    } finally {
      setLoading(false);
    }
  };

  const setupSocketListeners = () => {
    socketService.on('task:created', handleTaskCreated);
    socketService.on('task:updated', handleTaskUpdated);
    socketService.on('task:deleted', handleTaskDeleted);
  };

  const handleTaskCreated = (newTask: Task) => {
    setTasks((prev) => [newTask, ...prev]);
    toast.success('New task created');
  };

  const handleTaskUpdated = (updatedTask: Task) => {
    setTasks((prev) => prev.map((task) => (task._id === updatedTask._id ? updatedTask : task)));
  };

  const handleTaskDeleted = (taskId: string) => {
    setTasks((prev) => prev.filter((task) => task._id !== taskId));
    toast.success('Task deleted');
  };

  const handleDeleteTask = async (taskId: string) => {
    if (!window.confirm('Are you sure you want to delete this task?')) {
      return;
    }

    try {
      await apiService.deleteTask(taskId);
      // Socket event will update the UI
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to delete task');
    }
  };

  const handleEditTask = (task: Task) => {
    setSelectedTask(task);
    setIsModalOpen(true);
  };

  const handleCreateTask = () => {
    setSelectedTask(null);
    setIsModalOpen(true);
  };

  const handleModalClose = () => {
    setIsModalOpen(false);
    setSelectedTask(null);
  };

  const handleFilterChange = (key: keyof TaskFilters, value: string) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value || undefined,
    }));
  };

  const getStatusBadge = (status: TaskStatus) => {
    return <span className={`badge badge-status ${status}`}>{status.replace('_', ' ')}</span>;
  };

  const getPriorityBadge = (priority: TaskPriority) => {
    return <span className={`badge badge-priority ${priority}`}>{priority}</span>;
  };

  if (loading) {
    return (
      <div className="dashboard">
        <div className="loading">Loading tasks...</div>
      </div>
    );
  }

  return (
    <div className="dashboard">
      <nav className="navbar">
        <h1>Task Management</h1>
        <div className="navbar-right">
          <div className="user-info">
            <div className="user-avatar">{user?.name.charAt(0).toUpperCase()}</div>
            <span>{user?.name}</span>
          </div>
          <button className="btn btn-secondary" onClick={logout}>
            Logout
          </button>
        </div>
      </nav>

      <div className="main-content">
        <div className="page-header">
          <h2>My Tasks</h2>
          <button className="btn btn-primary" onClick={handleCreateTask}>
            + New Task
          </button>
        </div>

        <div className="task-filters">
          <div className="filter-group">
            <label>Status</label>
            <select value={filters.status || ''} onChange={(e) => handleFilterChange('status', e.target.value)}>
              <option value="">All Statuses</option>
              <option value={TaskStatus.TODO}>To Do</option>
              <option value={TaskStatus.IN_PROGRESS}>In Progress</option>
              <option value={TaskStatus.COMPLETED}>Completed</option>
            </select>
          </div>

          <div className="filter-group">
            <label>Priority</label>
            <select value={filters.priority || ''} onChange={(e) => handleFilterChange('priority', e.target.value)}>
              <option value="">All Priorities</option>
              <option value={TaskPriority.LOW}>Low</option>
              <option value={TaskPriority.MEDIUM}>Medium</option>
              <option value={TaskPriority.HIGH}>High</option>
            </select>
          </div>
        </div>

        {tasks.length === 0 ? (
          <div className="empty-state">
            <h3>No tasks found</h3>
            <p>Create your first task to get started</p>
            <button className="btn btn-primary" onClick={handleCreateTask}>
              Create Task
            </button>
          </div>
        ) : (
          <div className="task-grid">
            {tasks.map((task) => (
              <div key={task._id} className="task-card">
                <div className="task-header">
                  <div>
                    <h3 className="task-title">{task.title}</h3>
                    <p className="task-description">{task.description}</p>
                  </div>
                </div>

                <div className="task-meta">
                  {getStatusBadge(task.status)}
                  {getPriorityBadge(task.priority)}
                </div>

                {task.dueDate && (
                  <div style={{ fontSize: '12px', color: 'var(--gray-600)', marginBottom: '12px' }}>
                    Due: {format(new Date(task.dueDate), 'MMM dd, yyyy')}
                  </div>
                )}

                <div className="task-footer">
                  <div className="task-assignee">
                    Created by {task.createdBy.name}
                    <br />
                    {format(new Date(task.createdAt), 'MMM dd, yyyy')}
                  </div>
                  <div className="task-actions">
                    {task.createdBy.id === user?.id && (
                      <>
                        <button className="btn-icon" onClick={() => handleEditTask(task)} title="Edit">
                          ✏️
                        </button>
                        <button className="btn-icon" onClick={() => handleDeleteTask(task._id)} title="Delete">
                          🗑️
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {isModalOpen && <TaskModal task={selectedTask} onClose={handleModalClose} onSuccess={loadTasks} />}
    </div>
  );
};

export default Dashboard;
