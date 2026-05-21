# Deployment Guide

## Option 1: Railway.app (Recommended - Free & Easy)

### Prerequisites
- GitHub repository (✅ Already done!)
- Railway account: https://railway.app

### Steps:

#### 1. Sign up for Railway
```
Visit: https://railway.app
Click: "Start a New Project"
Login with GitHub
```

#### 2. Deploy Backend

1. Click **"New Project"** → **"Deploy from GitHub repo"**
2. Select your repository: `devanshitw/task`
3. Railway will detect the monorepo structure
4. Click **"Add variables"** and add:
   ```
   NODE_ENV=production
   JWT_ACCESS_SECRET=your-super-secret-key-change-this-123456
   JWT_REFRESH_SECRET=your-super-secret-refresh-key-change-this-123456
   JWT_ACCESS_EXPIRY=15m
   JWT_REFRESH_EXPIRY=7d
   PORT=5000
   ```

5. Click **"Settings"** → **"Root Directory"** → Set to `backend`
6. Click **"Settings"** → **"Start Command"** → Set to `npm start`
7. Click **"Settings"** → **"Build Command"** → Set to `npm install && npm run build`

#### 3. Add MongoDB

1. In Railway dashboard, click **"New"** → **"Database"** → **"Add MongoDB"**
2. Once created, click on MongoDB service
3. Copy the **"Connection URL"** (looks like `mongodb://mongo:xxx@...`)
4. Go back to your backend service
5. Add environment variable:
   ```
   MONGODB_URI=<paste-the-connection-url-here>
   ```

#### 4. Deploy Frontend

1. Click **"New"** → **"GitHub Repo"** → Select same repo
2. Click **"Settings"** → **"Root Directory"** → Set to `frontend`
3. Add environment variables:
   ```
   VITE_API_URL=<your-backend-url>/api/v1
   VITE_SOCKET_URL=<your-backend-url>
   ```
   (Get backend URL from backend service settings)

4. Railway will automatically build and deploy

#### 5. Update Backend CORS

1. Go to backend service → Variables
2. Update `ALLOWED_ORIGINS`:
   ```
   ALLOWED_ORIGINS=<your-frontend-url>
   ```

#### 6. Get Your Live URLs

- Backend: `https://your-app-name.up.railway.app`
- Frontend: `https://your-frontend-name.up.railway.app`

**Total time: ~10 minutes**

---

## Option 2: Render.com (Free Tier Available)

### Steps:

#### 1. Create Render Account
Visit: https://render.com → Sign up with GitHub

#### 2. Deploy Backend

1. Click **"New +"** → **"Web Service"**
2. Connect your GitHub repo: `devanshitw/task`
3. Configure:
   ```
   Name: task-backend
   Root Directory: backend
   Environment: Node
   Build Command: npm install && npm run build
   Start Command: npm start
   ```

4. Add environment variables (click "Advanced"):
   ```
   NODE_ENV=production
   PORT=5000
   JWT_ACCESS_SECRET=your-secret-key
   JWT_REFRESH_SECRET=your-refresh-secret
   JWT_ACCESS_EXPIRY=15m
   JWT_REFRESH_EXPIRY=7d
   MONGODB_URI=<from-step-3>
   ALLOWED_ORIGINS=<will-add-after-frontend>
   ```

#### 3. Create MongoDB (Free)

Option A - MongoDB Atlas (Recommended):
1. Visit https://www.mongodb.com/cloud/atlas/register
2. Create free M0 cluster
3. Create database user
4. Whitelist all IPs: `0.0.0.0/0`
5. Get connection string
6. Update backend `MONGODB_URI`

Option B - Render MongoDB:
1. Click **"New +"** → **"MongoDB"**
2. Copy connection string
3. Add to backend env vars

#### 4. Deploy Frontend

1. Click **"New +"** → **"Static Site"**
2. Connect same repo
3. Configure:
   ```
   Name: task-frontend
   Root Directory: frontend
   Build Command: npm install && npm run build
   Publish Directory: dist
   ```

4. Add environment variables:
   ```
   VITE_API_URL=https://task-backend.onrender.com/api/v1
   VITE_SOCKET_URL=https://task-backend.onrender.com
   ```

#### 5. Update Backend CORS

Add frontend URL to backend's `ALLOWED_ORIGINS`

**Your app is live!**

---

## Option 3: Vercel (Frontend) + Railway (Backend)

### Frontend on Vercel

1. Visit https://vercel.com
2. Click **"Add New"** → **"Project"**
3. Import from GitHub: `devanshitw/task`
4. Configure:
   ```
   Root Directory: frontend
   Build Command: npm run build
   Output Directory: dist
   ```

5. Add Environment Variables:
   ```
   VITE_API_URL=<railway-backend-url>/api/v1
   VITE_SOCKET_URL=<railway-backend-url>
   ```

6. Deploy

### Backend on Railway
Follow Railway steps above

---

## Option 4: Local Demo with ngrok (Quick & Dirty)

If you need a demo RIGHT NOW without deployment:

### Steps:

#### 1. Install ngrok
```bash
# macOS
brew install ngrok

# Or download from https://ngrok.com/download
```

#### 2. Start Your Backend
```bash
cd backend
npm run dev
# Running on http://localhost:5000
```

#### 3. Expose Backend with ngrok
```bash
# New terminal
ngrok http 5000
```

Copy the https URL (e.g., `https://abc123.ngrok.io`)

#### 4. Update Frontend .env
```bash
# frontend/.env
VITE_API_URL=https://abc123.ngrok.io/api/v1
VITE_SOCKET_URL=https://abc123.ngrok.io
```

#### 5. Start Frontend
```bash
cd frontend
npm run dev
```

#### 6. Expose Frontend with ngrok
```bash
# New terminal
ngrok http 5173
```

#### 7. Update Backend CORS
Add ngrok frontend URL to backend `ALLOWED_ORIGINS` in `.env`

**Share the frontend ngrok URL!**

⚠️ **Note:** ngrok URLs expire when you close the tunnel. Good for quick demos only.

---

## Option 5: Record a Video Demo

If live deployment isn't required:

### Tools:
- **Loom** (https://loom.com) - Free, easy, great quality
- **OBS Studio** - Free, professional
- **QuickTime** (Mac) - Built-in screen recording

### What to Show:
1. **Architecture Overview** (30 sec)
   - Show project structure
   - Explain tech stack

2. **Backend Demo** (2 min)
   - Show code structure
   - API endpoints in Postman/Thunder Client
   - MongoDB collections

3. **Frontend Demo** (3 min)
   - User registration
   - Login
   - Create tasks
   - Update/delete tasks
   - Show filters

4. **Real-time Features** (2 min)
   - Open two browser windows
   - Create task in one
   - Show instant update in other

5. **Code Quality** (1 min)
   - Show TypeScript types
   - Clean architecture
   - Error handling

**Upload to:** YouTube (unlisted), Loom, or Google Drive

---

## Recommended Approach for Interview

### Best Option: Railway Deployment
**Pros:**
- ✅ Free
- ✅ Easy setup (~10 min)
- ✅ Includes MongoDB
- ✅ Auto-deploys from GitHub
- ✅ Persistent URLs
- ✅ Professional

**Share:**
```
Live Demo: https://your-app.up.railway.app
GitHub: https://github.com/devanshitw/task
Video Demo: [if you make one]
```

### Backup Option: Video Demo
Record with Loom and share:
```
Live Demo: [Video link]
GitHub: https://github.com/devanshitw/task
Note: Available for live walkthrough if needed
```

---

## Quick Railway Deployment Script

Want me to help you deploy to Railway right now? Here's what we'll do:

1. You sign up for Railway (1 min)
2. I'll guide you through connecting GitHub (2 min)
3. We'll add MongoDB (1 min)
4. Deploy backend (3 min)
5. Deploy frontend (3 min)

**Total: ~10 minutes to live demo**

Let me know which option you'd like to proceed with!
