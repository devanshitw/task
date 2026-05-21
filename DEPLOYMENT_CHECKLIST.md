# Deployment Checklist

## ✅ Pre-Deployment

- [x] Code pushed to GitHub
- [x] All environment variables documented
- [x] README.md updated

## 🚀 Deployment Steps

### Backend (Render)

- [ ] MongoDB Atlas cluster created
- [ ] MongoDB connection string obtained
- [ ] Render account created
- [ ] Web service created on Render
- [ ] Environment variables added:
  - [ ] NODE_ENV=production
  - [ ] PORT=10000
  - [ ] MONGODB_URI
  - [ ] JWT_ACCESS_SECRET
  - [ ] JWT_REFRESH_SECRET
  - [ ] JWT_ACCESS_EXPIRY=15m
  - [ ] JWT_REFRESH_EXPIRY=7d
  - [ ] ALLOWED_ORIGINS
- [ ] Backend deployed successfully
- [ ] Backend URL copied: `https://_____________________.onrender.com`

### Frontend (Vercel)

- [ ] Vercel account created
- [ ] Project imported from GitHub
- [ ] Root directory set to `frontend`
- [ ] Environment variables added:
  - [ ] VITE_API_URL=https://your-backend.onrender.com/api/v1
  - [ ] VITE_SOCKET_URL=https://your-backend.onrender.com
- [ ] Frontend deployed successfully
- [ ] Frontend URL copied: `https://_____________________.vercel.app`

### Post-Deployment

- [ ] Updated ALLOWED_ORIGINS in backend with frontend URL
- [ ] Backend redeployed
- [ ] Tested backend health endpoint
- [ ] Tested frontend loads
- [ ] Tested user registration
- [ ] Tested user login
- [ ] Tested task creation
- [ ] Tested real-time updates (2 browser tabs)
- [ ] Updated README.md with live URLs
- [ ] Committed and pushed README changes

## 📝 Your Deployment URLs

Fill these in after deployment:

```
Frontend: https://_____________________.vercel.app
Backend:  https://_____________________.onrender.com
MongoDB:  mongodb+srv://taskadmin:****@task-management.xxxxx.mongodb.net
```

## 🧪 Testing Commands

### Test Backend Health
```bash
curl https://your-backend.onrender.com/api/v1/health
```

### Test Backend (from frontend)
Open browser console on your frontend and run:
```javascript
fetch('https://your-backend.onrender.com/api/v1/health')
  .then(r => r.json())
  .then(console.log)
```

## 🐛 Troubleshooting

### Backend not responding
1. Check Render logs
2. Verify MongoDB connection string
3. Check all environment variables are set
4. Verify IP whitelist includes 0.0.0.0/0

### Frontend can't connect to backend
1. Check VITE_API_URL in Vercel environment variables
2. Verify CORS is configured in backend
3. Check backend is running (visit health endpoint)
4. Clear browser cache

### Real-time not working
1. Check VITE_SOCKET_URL
2. Verify backend is accessible
3. Check browser console for WebSocket errors
4. Verify JWT token is being sent

## 📧 Update Submission Email

Once deployed, send this email:

```
Subject: Full Stack Developer Assignment - Devanshi Shah - DEPLOYED

Hello TruBot AI Team,

I've completed the Full Stack Developer (MERN Stack) assignment with live deployment!

🔗 Live Demo: https://your-app.vercel.app
📡 API: https://your-backend.onrender.com/api/v1
📁 GitHub: https://github.com/devanshitw/task

You can:
✅ Register and create an account
✅ Create, edit, and delete tasks
✅ See real-time updates (open two tabs)
✅ Filter tasks by status and priority

Technical Stack:
• Frontend: React + TypeScript (Vercel)
• Backend: Node.js + Express + TypeScript (Render)
• Database: MongoDB Atlas
• Real-time: Socket.io

Documentation:
• Setup Guide: SETUP.md
• API Reference: backend/docs/API.md
• Technical Answers: docs/ folder (Parts 1-4)

Note: Backend may take 30-60 seconds to wake up on first request (Render free tier).

Time invested: ~20 hours

Looking forward to discussing the implementation!

Best regards,
Devanshi Shah
```
