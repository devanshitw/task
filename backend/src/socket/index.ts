import { Server as HTTPServer } from 'http';
import { Server, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { config } from '../config/env';
import { logger } from '../utils/logger';

interface AuthSocket extends Socket {
  userId?: string;
}

export class SocketService {
  private io: Server;
  private userSockets: Map<string, Set<string>> = new Map();

  constructor(httpServer: HTTPServer) {
    this.io = new Server(httpServer, {
      cors: {
        origin: config.cors.allowedOrigins,
        credentials: true,
      },
    });

    this.setupMiddleware();
    this.setupEventHandlers();
  }

  private setupMiddleware(): void {
    this.io.use((socket: AuthSocket, next) => {
      try {
        const token = socket.handshake.auth.token;

        if (!token) {
          return next(new Error('Authentication error'));
        }

        const decoded = jwt.verify(token, config.jwt.accessSecret) as { userId: string };
        socket.userId = decoded.userId;

        next();
      } catch (error) {
        logger.error('Socket authentication error:', error);
        next(new Error('Authentication error'));
      }
    });
  }

  private setupEventHandlers(): void {
    this.io.on('connection', (socket: AuthSocket) => {
      const userId = socket.userId!;
      logger.info(`User connected: ${userId} (Socket: ${socket.id})`);

      // Track user's socket connections
      if (!this.userSockets.has(userId)) {
        this.userSockets.set(userId, new Set());
      }
      this.userSockets.get(userId)!.add(socket.id);

      socket.on('disconnect', () => {
        logger.info(`User disconnected: ${userId} (Socket: ${socket.id})`);

        const userSocketSet = this.userSockets.get(userId);
        if (userSocketSet) {
          userSocketSet.delete(socket.id);
          if (userSocketSet.size === 0) {
            this.userSockets.delete(userId);
          }
        }
      });

      socket.on('error', (error) => {
        logger.error('Socket error:', error);
      });
    });
  }

  // Emit task events
  public emitTaskCreated(task: any): void {
    this.io.emit('task:created', task);
    logger.debug('Emitted task:created event');
  }

  public emitTaskUpdated(task: any): void {
    this.io.emit('task:updated', task);
    logger.debug('Emitted task:updated event');
  }

  public emitTaskDeleted(taskId: string): void {
    this.io.emit('task:deleted', { taskId });
    logger.debug('Emitted task:deleted event');
  }

  // Emit to specific user
  public emitToUser(userId: string, event: string, data: any): void {
    const userSocketIds = this.userSockets.get(userId);
    if (userSocketIds) {
      userSocketIds.forEach((socketId) => {
        this.io.to(socketId).emit(event, data);
      });
    }
  }

  public getIO(): Server {
    return this.io;
  }

  public getConnectedUsersCount(): number {
    return this.userSockets.size;
  }
}

let socketService: SocketService;

export const initializeSocketService = (httpServer: HTTPServer): SocketService => {
  socketService = new SocketService(httpServer);
  return socketService;
};

export const getSocketService = (): SocketService => {
  if (!socketService) {
    throw new Error('Socket service not initialized');
  }
  return socketService;
};
