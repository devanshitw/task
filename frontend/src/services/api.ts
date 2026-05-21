import axios, { AxiosInstance, InternalAxiosRequestConfig } from 'axios';
import { AuthResponse, Task, TaskFormData, TaskFilters, User } from '../types';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

class ApiService {
  private api: AxiosInstance;

  constructor() {
    this.api = axios.create({
      baseURL: API_BASE_URL,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    this.setupInterceptors();
  }

  private setupInterceptors(): void {
    // Request interceptor to add token
    this.api.interceptors.request.use(
      (config: InternalAxiosRequestConfig) => {
        const token = localStorage.getItem('accessToken');
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor for token refresh
    this.api.interceptors.response.use(
      (response) => response,
      async (error) => {
        const originalRequest = error.config;

        if (error.response?.status === 401 && !originalRequest._retry) {
          originalRequest._retry = true;

          try {
            const refreshToken = localStorage.getItem('refreshToken');
            if (!refreshToken) {
              throw new Error('No refresh token');
            }

            const { data } = await axios.post(`${API_BASE_URL}/auth/refresh`, { refreshToken });
            localStorage.setItem('accessToken', data.data.accessToken);

            originalRequest.headers.Authorization = `Bearer ${data.data.accessToken}`;
            return this.api(originalRequest);
          } catch (refreshError) {
            localStorage.clear();
            window.location.href = '/login';
            return Promise.reject(refreshError);
          }
        }

        return Promise.reject(error);
      }
    );
  }

  // Auth endpoints
  async register(email: string, password: string, name: string): Promise<AuthResponse> {
    const { data } = await this.api.post('/auth/register', { email, password, name });
    return data.data;
  }

  async login(email: string, password: string): Promise<AuthResponse> {
    const { data } = await this.api.post('/auth/login', { email, password });
    return data.data;
  }

  async logout(): Promise<void> {
    const refreshToken = localStorage.getItem('refreshToken');
    if (refreshToken) {
      await this.api.post('/auth/logout', { refreshToken });
    }
  }

  async getProfile(): Promise<User> {
    const { data } = await this.api.get('/auth/profile');
    return data.data;
  }

  // Task endpoints
  async getTasks(filters?: TaskFilters): Promise<Task[]> {
    const { data } = await this.api.get('/tasks', { params: filters });
    return data.data;
  }

  async getTaskById(id: string): Promise<Task> {
    const { data } = await this.api.get(`/tasks/${id}`);
    return data.data;
  }

  async createTask(taskData: TaskFormData): Promise<Task> {
    const { data } = await this.api.post('/tasks', taskData);
    return data.data;
  }

  async updateTask(id: string, taskData: Partial<TaskFormData>): Promise<Task> {
    const { data } = await this.api.put(`/tasks/${id}`, taskData);
    return data.data;
  }

  async deleteTask(id: string): Promise<void> {
    await this.api.delete(`/tasks/${id}`);
  }

  async getTaskStats(): Promise<any> {
    const { data } = await this.api.get('/tasks/stats');
    return data.data;
  }
}

export const apiService = new ApiService();
