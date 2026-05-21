# Task Management API Documentation

Base URL: `http://localhost:5000/api/v1`

## Authentication

All protected endpoints require a Bearer token in the Authorization header:
```
Authorization: Bearer <access_token>
```

## Endpoints

### Authentication

#### Register User
```http
POST /auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123",
  "name": "John Doe"
}

Response: 201 Created
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "accessToken": "eyJhbGc...",
    "refreshToken": "eyJhbGc...",
    "user": {
      "id": "65a1b2c3d4e5f6g7h8i9j0k1",
      "email": "user@example.com",
      "name": "John Doe"
    }
  }
}
```

#### Login
```http
POST /auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123"
}

Response: 200 OK
{
  "success": true,
  "message": "Login successful",
  "data": {
    "accessToken": "eyJhbGc...",
    "refreshToken": "eyJhbGc...",
    "user": {
      "id": "65a1b2c3d4e5f6g7h8i9j0k1",
      "email": "user@example.com",
      "name": "John Doe"
    }
  }
}
```

#### Refresh Token
```http
POST /auth/refresh
Content-Type: application/json

{
  "refreshToken": "eyJhbGc..."
}

Response: 200 OK
{
  "success": true,
  "message": "Token refreshed successfully",
  "data": {
    "accessToken": "eyJhbGc...",
    "refreshToken": "eyJhbGc..."
  }
}
```

#### Logout
```http
POST /auth/logout
Authorization: Bearer <access_token>
Content-Type: application/json

{
  "refreshToken": "eyJhbGc..."
}

Response: 200 OK
{
  "success": true,
  "message": "Logout successful"
}
```

#### Get Profile
```http
GET /auth/profile
Authorization: Bearer <access_token>

Response: 200 OK
{
  "success": true,
  "data": {
    "id": "65a1b2c3d4e5f6g7h8i9j0k1",
    "email": "user@example.com",
    "name": "John Doe"
  }
}
```

### Tasks

#### Create Task
```http
POST /tasks
Authorization: Bearer <access_token>
Content-Type: application/json

{
  "title": "Complete project documentation",
  "description": "Write comprehensive API documentation",
  "status": "todo",
  "priority": "high",
  "dueDate": "2024-02-01T00:00:00.000Z"
}

Response: 201 Created
{
  "success": true,
  "message": "Task created successfully",
  "data": {
    "_id": "65a1b2c3d4e5f6g7h8i9j0k1",
    "title": "Complete project documentation",
    "description": "Write comprehensive API documentation",
    "status": "todo",
    "priority": "high",
    "createdBy": {
      "_id": "65a1b2c3d4e5f6g7h8i9j0k1",
      "name": "John Doe",
      "email": "user@example.com"
    },
    "assignedTo": null,
    "dueDate": "2024-02-01T00:00:00.000Z",
    "createdAt": "2024-01-15T10:00:00.000Z",
    "updatedAt": "2024-01-15T10:00:00.000Z"
  }
}
```

#### Get All Tasks
```http
GET /tasks
Authorization: Bearer <access_token>

Query Parameters:
- status (optional): todo | in_progress | completed
- priority (optional): low | medium | high
- assignedTo (optional): userId
- createdBy (optional): userId
- dueDateFrom (optional): ISO date string
- dueDateTo (optional): ISO date string

Example: GET /tasks?status=todo&priority=high

Response: 200 OK
{
  "success": true,
  "data": [
    {
      "_id": "65a1b2c3d4e5f6g7h8i9j0k1",
      "title": "Complete project documentation",
      "description": "Write comprehensive API documentation",
      "status": "todo",
      "priority": "high",
      "createdBy": {
        "_id": "65a1b2c3d4e5f6g7h8i9j0k1",
        "name": "John Doe",
        "email": "user@example.com"
      },
      "assignedTo": null,
      "dueDate": "2024-02-01T00:00:00.000Z",
      "createdAt": "2024-01-15T10:00:00.000Z",
      "updatedAt": "2024-01-15T10:00:00.000Z"
    }
  ]
}
```

#### Get Task by ID
```http
GET /tasks/:id
Authorization: Bearer <access_token>

Response: 200 OK
{
  "success": true,
  "data": {
    "_id": "65a1b2c3d4e5f6g7h8i9j0k1",
    "title": "Complete project documentation",
    "description": "Write comprehensive API documentation",
    "status": "todo",
    "priority": "high",
    "createdBy": {
      "_id": "65a1b2c3d4e5f6g7h8i9j0k1",
      "name": "John Doe",
      "email": "user@example.com"
    },
    "assignedTo": null,
    "dueDate": "2024-02-01T00:00:00.000Z",
    "createdAt": "2024-01-15T10:00:00.000Z",
    "updatedAt": "2024-01-15T10:00:00.000Z"
  }
}
```

#### Update Task
```http
PUT /tasks/:id
Authorization: Bearer <access_token>
Content-Type: application/json

{
  "status": "in_progress",
  "priority": "medium"
}

Note: Only the task creator can update the task

Response: 200 OK
{
  "success": true,
  "message": "Task updated successfully",
  "data": {
    "_id": "65a1b2c3d4e5f6g7h8i9j0k1",
    "title": "Complete project documentation",
    "description": "Write comprehensive API documentation",
    "status": "in_progress",
    "priority": "medium",
    "createdBy": {
      "_id": "65a1b2c3d4e5f6g7h8i9j0k1",
      "name": "John Doe",
      "email": "user@example.com"
    },
    "assignedTo": null,
    "dueDate": "2024-02-01T00:00:00.000Z",
    "createdAt": "2024-01-15T10:00:00.000Z",
    "updatedAt": "2024-01-15T11:30:00.000Z"
  }
}
```

#### Delete Task
```http
DELETE /tasks/:id
Authorization: Bearer <access_token>

Note: Only the task creator can delete the task

Response: 200 OK
{
  "success": true,
  "message": "Task deleted successfully"
}
```

#### Get Task Statistics
```http
GET /tasks/stats
Authorization: Bearer <access_token>

Response: 200 OK
{
  "success": true,
  "data": {
    "total": 15,
    "byStatus": {
      "todo": 5,
      "in_progress": 7,
      "completed": 3
    }
  }
}
```

## WebSocket Events

Connect to: `ws://localhost:5000`

### Authentication
```javascript
const socket = io('http://localhost:5000', {
  auth: {
    token: '<access_token>'
  }
});
```

### Events

#### task:created
Emitted when a new task is created by any user

```javascript
socket.on('task:created', (task) => {
  console.log('New task created:', task);
});
```

#### task:updated
Emitted when a task is updated

```javascript
socket.on('task:updated', (task) => {
  console.log('Task updated:', task);
});
```

#### task:deleted
Emitted when a task is deleted

```javascript
socket.on('task:deleted', (data) => {
  console.log('Task deleted:', data.taskId);
});
```

## Error Responses

### 400 Bad Request
```json
{
  "success": false,
  "message": "Validation error",
  "errors": "Title must be at least 3 characters"
}
```

### 401 Unauthorized
```json
{
  "success": false,
  "message": "Invalid token"
}
```

### 403 Forbidden
```json
{
  "success": false,
  "message": "You can only update tasks you created"
}
```

### 404 Not Found
```json
{
  "success": false,
  "message": "Task not found"
}
```

### 409 Conflict
```json
{
  "success": false,
  "message": "Email already registered"
}
```

### 429 Too Many Requests
```json
{
  "success": false,
  "message": "Too many requests, please try again later"
}
```

### 500 Internal Server Error
```json
{
  "success": false,
  "message": "Internal server error"
}
```

## Rate Limits

- General API: 100 requests per 15 minutes per IP
- Authentication endpoints: 5 requests per 15 minutes per IP

## Data Models

### User
```typescript
{
  _id: ObjectId,
  email: string,
  password: string,  // hashed
  name: string,
  createdAt: Date,
  updatedAt: Date
}
```

### Task
```typescript
{
  _id: ObjectId,
  title: string,       // 3-100 characters
  description: string, // max 500 characters
  status: 'todo' | 'in_progress' | 'completed',
  priority: 'low' | 'medium' | 'high',
  createdBy: ObjectId,  // ref: User
  assignedTo: ObjectId | null,  // ref: User
  dueDate: Date | null,
  createdAt: Date,
  updatedAt: Date
}
```

### RefreshToken
```typescript
{
  _id: ObjectId,
  userId: ObjectId,
  token: string,
  expiresAt: Date,
  createdAt: Date
}
```
