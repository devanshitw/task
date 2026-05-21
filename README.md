# TruBot AI - Full Stack Developer Assignment

## Task Management System with Real-time Updates

A full-stack MERN application featuring user authentication, task CRUD operations, real-time updates via WebSockets, and responsive UI.

## 🔗 Live Demo

**🌐 Live Application:** [Add your Vercel URL here after deployment]

**📡 API Endpoint:** [Add your Render URL here after deployment]

**Test Instructions:**
1. Click the live application link
2. Register a new account
3. Create, edit, and delete tasks
4. Open another browser tab to see real-time updates!

**Note:** Backend on Render free tier may take 30-60 seconds to wake up on first request.

## 🚀 Tech Stack

- **Backend**: Node.js, Express.js, TypeScript, MongoDB, Socket.io, JWT
- **Frontend**: React, TypeScript, Socket.io-client, Axios, React Router
- **Database**: MongoDB with Mongoose
- **Real-time**: Socket.io for live task updates
- **Authentication**: JWT (Access + Refresh tokens)

## 📁 Project Structure

```
trubot-assignment/
├── backend/           # Express + TypeScript API server
├── frontend/          # React + TypeScript client
├── docs/             # Written answers for Parts 1-4
└── README.md         # This file
```

## 🏗️ Architecture Highlights

- **Clean Architecture**: Separation of concerns (routes, controllers, services, models)
- **Security**: Password hashing, input validation, JWT auth, rate limiting
- **Real-time**: WebSocket connections for instant task updates across clients
- **Type Safety**: Full TypeScript implementation
- **RESTful API**: Standard HTTP methods with proper status codes

## 📝 Assignment Coverage

- ✅ Part 1: Technical Knowledge Assessment (See `/docs/part1-technical-knowledge.md`)
- ✅ Part 2: System Design & Architecture (See `/docs/part2-system-design.md`)
- ✅ Part 3: Security & Best Practices (See `/docs/part3-security.md`)
- ✅ Part 4: Leadership & Code Quality (See `/docs/part4-leadership.md`)
- ✅ Part 5: Practical Implementation (This codebase)

## ✨ Features

### Backend
- ✅ User authentication (JWT with refresh tokens)
- ✅ Task CRUD operations with validation
- ✅ Real-time updates via Socket.io
- ✅ Task filtering (status, priority, assignee, date)
- ✅ Authorization (users can only edit their own tasks)
- ✅ Rate limiting and security headers
- ✅ Comprehensive error handling
- ✅ MongoDB with optimized indexes

### Frontend
- ✅ User registration and login
- ✅ Responsive dashboard
- ✅ Create/Edit/Delete tasks
- ✅ Real-time task synchronization
- ✅ Task filtering interface
- ✅ Toast notifications
- ✅ Protected routes
- ✅ Modern, clean UI

## 🚦 Quick Start

**Note:** `.env` files are already configured with default values. Just install and run!

### 1. Start MongoDB
```bash
# macOS
brew services start mongodb-community

# Linux
sudo systemctl start mongod

# Or use MongoDB Atlas (cloud) - update MONGODB_URI in backend/.env
```

### 2. Start Backend
```bash
cd backend
npm install
npm run dev
# Server runs on http://localhost:5000
```

### 3. Start Frontend (new terminal)
```bash
cd frontend
npm install
npm run dev
# App runs on http://localhost:5173
```

### 4. Open Browser
Navigate to **http://localhost:5173** and create an account!

**For detailed setup instructions, see [SETUP.md](./SETUP.md)**

## 📚 Documentation

- **[API Documentation](./backend/docs/API.md)** - Complete API endpoint reference
- **[Setup Guide](./SETUP.md)** - Detailed setup instructions with troubleshooting
- **[Submission Summary](./SUBMISSION.md)** - Complete assignment overview
- **[Part 1: Technical Knowledge](./docs/part1-technical-knowledge.md)** - MongoDB, Express, React, Full Stack
- **[Part 2: System Design](./docs/part2-system-design.md)** - Microservices, Scalability
- **[Part 3: Security](./docs/part3-security.md)** - Authentication, Best Practices
- **[Part 4: Leadership](./docs/part4-leadership.md)** - Code Review, Team Standards

## 🎯 Bonus Features

- ✅ **TypeScript**: Full type safety on both backend and frontend
- ✅ **Docker**: Production-ready containerization with Docker Compose
- ✅ **Security**: JWT refresh tokens, bcrypt, rate limiting, input validation
- ✅ **Clean Architecture**: Service layer, separation of concerns
- ✅ **Code Quality**: ESLint, Prettier configurations
- ✅ **Documentation**: Comprehensive API docs and setup guides

## 🧪 Testing

```bash
# Backend tests
cd backend && npm test

# Frontend tests
cd frontend && npm test
```

## 🐳 Docker Deployment

```bash
# Set environment variables
export JWT_ACCESS_SECRET=your-secret-here
export JWT_REFRESH_SECRET=your-secret-here

# Start all services (MongoDB, Backend, Frontend)
docker-compose up --build

# Access at http://localhost:5173
```

## 👤 Author

**Devanshi Shah**

---

**Time Tracking**
- Backend Development: ~8 hours
- Frontend Development: ~6 hours
- Documentation: ~3 hours
- Testing & Polish: ~3 hours
- **Total**: ~20 hours
