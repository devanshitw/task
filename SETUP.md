# Setup Guide

Complete guide to set up and run the Task Management application locally.

## Prerequisites

Make sure you have the following installed:

- **Node.js** (v18 or higher) - [Download](https://nodejs.org/)
- **MongoDB** (v6 or higher) - [Download](https://www.mongodb.com/try/download/community)
  - Or use MongoDB Atlas (cloud): [Sign up](https://www.mongodb.com/cloud/atlas/register)
- **npm** or **yarn**
- **Git**

Verify installations:
```bash
node --version  # Should output v18.x.x or higher
npm --version   # Should output 9.x.x or higher
mongo --version # Should output v6.x.x or higher
```

## Step 1: Clone the Repository

```bash
git clone <repository-url>
cd trubot-assignment
```

## Step 2: Backend Setup

### 2.1 Install Dependencies

```bash
cd backend
npm install
```

### 2.2 Environment Configuration

Create a `.env` file in the `backend` directory:

```bash
cp .env.example .env
```

Edit `.env` with your configuration:

```env
# Server Configuration
PORT=5000
NODE_ENV=development

# MongoDB
# Option 1: Local MongoDB
MONGODB_URI=mongodb://localhost:27017/task-management

# Option 2: MongoDB Atlas (cloud)
# MONGODB_URI=mongodb+srv://<username>:<password>@cluster.mongodb.net/task-management?retryWrites=true&w=majority

# JWT Secrets (change these in production!)
JWT_ACCESS_SECRET=your-super-secret-access-key-change-this
JWT_REFRESH_SECRET=your-super-secret-refresh-key-change-this
JWT_ACCESS_EXPIRY=15m
JWT_REFRESH_EXPIRY=7d

# CORS
ALLOWED_ORIGINS=http://localhost:5173,http://localhost:3000

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

### 2.3 Start MongoDB (if using local MongoDB)

**macOS:**
```bash
brew services start mongodb-community
```

**Windows:**
```bash
net start MongoDB
```

**Linux:**
```bash
sudo systemctl start mongod
```

Verify MongoDB is running:
```bash
mongosh
# Should connect successfully
```

### 2.4 Start Backend Server

```bash
npm run dev
```

You should see:
```
✅ MongoDB connected successfully
✅ Socket.io initialized
🚀 Server is running on port 5000
📝 Environment: development
🔗 API: http://localhost:5000/api/v1
🔌 WebSocket: ws://localhost:5000
```

Test the API:
```bash
curl http://localhost:5000/api/v1/health
```

Expected response:
```json
{
  "success": true,
  "message": "Server is running",
  "timestamp": "2024-01-15T10:00:00.000Z"
}
```

## Step 3: Frontend Setup

Open a new terminal window:

### 3.1 Install Dependencies

```bash
cd frontend
npm install
```

### 3.2 Environment Configuration

Create a `.env` file in the `frontend` directory:

```bash
cp .env.example .env
```

Content (usually defaults work):
```env
VITE_API_URL=http://localhost:5000/api/v1
VITE_SOCKET_URL=http://localhost:5000
```

### 3.3 Start Frontend Development Server

```bash
npm run dev
```

You should see:
```
VITE v5.0.10  ready in 500 ms

➜  Local:   http://localhost:5173/
➜  Network: use --host to expose
➜  press h + enter to show help
```

## Step 4: Access the Application

Open your browser and navigate to:
```
http://localhost:5173
```

### Test Accounts

You'll need to register a new account, but here are test credentials you can use:

**Register:**
- Name: Test User
- Email: test@example.com
- Password: password123

**Login:**
- Email: test@example.com
- Password: password123

## Step 5: Verify Real-time Features

To test real-time updates:

1. Open the application in two different browser windows (or one incognito)
2. Log in with the same account (or different accounts)
3. Create a task in one window
4. You should see the task appear in the other window immediately

## Common Issues & Solutions

### Issue 1: MongoDB Connection Error

**Error:** `MongoServerError: connect ECONNREFUSED`

**Solution:**
- Ensure MongoDB is running: `mongosh`
- Check MongoDB URI in `.env`
- If using Atlas, check your IP whitelist

### Issue 2: Port Already in Use

**Error:** `EADDRINUSE: address already in use :::5000`

**Solution:**
```bash
# Find process using port 5000
lsof -i :5000

# Kill the process
kill -9 <PID>

# Or use a different port in .env
PORT=5001
```

### Issue 3: CORS Errors

**Error:** `Access to XMLHttpRequest blocked by CORS policy`

**Solution:**
- Ensure frontend URL is in `ALLOWED_ORIGINS` in backend `.env`
- Restart backend server after changing `.env`

### Issue 4: JWT Token Errors

**Error:** `Invalid token` or `Token expired`

**Solution:**
- Clear browser localStorage: `localStorage.clear()`
- Log out and log in again
- Check JWT secrets match in `.env`

### Issue 5: WebSocket Connection Failed

**Error:** `WebSocket connection failed`

**Solution:**
- Ensure backend server is running
- Check `VITE_SOCKET_URL` in frontend `.env`
- Check browser console for detailed error

## Development Tips

### Hot Reload

Both backend and frontend support hot reload:
- **Backend:** Nodemon watches for file changes
- **Frontend:** Vite HMR (Hot Module Replacement)

### Debugging

**Backend:**
```bash
# Start with debugger
npm run start:debug

# In VS Code, attach debugger (F5)
```

**Frontend:**
- Use React DevTools extension
- Check console for errors
- Use Redux DevTools if using Redux

### Database GUI

To view/manage MongoDB data, use:
- **MongoDB Compass** (GUI): [Download](https://www.mongodb.com/products/compass)
- **mongosh** (CLI): `mongosh mongodb://localhost:27017/task-management`

## Project Structure

```
trubot-assignment/
├── backend/
│   ├── src/
│   │   ├── config/        # Configuration files
│   │   ├── controllers/   # Route controllers
│   │   ├── middleware/    # Express middleware
│   │   ├── models/        # Mongoose models
│   │   ├── routes/        # API routes
│   │   ├── services/      # Business logic
│   │   ├── socket/        # Socket.io setup
│   │   ├── utils/         # Utility functions
│   │   ├── validators/    # Input validation
│   │   ├── app.ts         # Express app setup
│   │   └── server.ts      # Server entry point
│   ├── logs/              # Log files
│   ├── .env               # Environment variables
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── components/    # React components
│   │   ├── context/       # React context
│   │   ├── pages/         # Page components
│   │   ├── services/      # API & Socket services
│   │   ├── types/         # TypeScript types
│   │   ├── App.tsx        # Main app component
│   │   ├── main.tsx       # Entry point
│   │   └── index.css      # Global styles
│   ├── .env               # Environment variables
│   └── package.json
│
├── docs/                  # Documentation
│   ├── part1-technical-knowledge.md
│   ├── part2-system-design.md
│   ├── part3-security.md
│   └── part4-leadership.md
│
└── README.md
```

## Running Tests

### Backend Tests

```bash
cd backend
npm test                    # Run all tests
npm run test:watch          # Watch mode
npm run test:cov            # With coverage
```

### Frontend Tests

```bash
cd frontend
npm test                    # Run all tests
npm run test:watch          # Watch mode
```

## Building for Production

### Backend

```bash
cd backend
npm run build              # Compiles TypeScript to dist/
npm start                  # Run production server
```

### Frontend

```bash
cd frontend
npm run build              # Creates production build in dist/
npm run preview            # Preview production build
```

## Deployment

See [DEPLOYMENT.md](./DEPLOYMENT.md) for deployment instructions to various platforms:
- AWS (EC2, ECS, Lambda)
- Heroku
- Vercel (frontend)
- MongoDB Atlas

## Need Help?

- Check the [API Documentation](./backend/docs/API.md)
- Read the [Technical Documentation](./docs/)
- Open an issue on GitHub
- Contact: your-email@example.com

## Next Steps

After setup:
1. Explore the codebase
2. Try creating, updating, and deleting tasks
3. Test real-time updates with multiple windows
4. Review the API documentation
5. Read the technical answers in the `docs/` folder
