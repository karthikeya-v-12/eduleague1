# 🎓 EduLeague - Learning Management Platform

A comprehensive full-stack learning platform for B.Tech students with coding practice, real-time collaboration, and gamification.

---

## 🚀 Quick Start

### Prerequisites
- Node.js 16+ and npm
- MongoDB (local or Atlas)

### Installation

**Windows:**
```bash
install-fixes.bat
```

**Linux/Mac:**
```bash
chmod +x install-fixes.sh
./install-fixes.sh
```

**Manual:**
```bash
# Install backend dependencies
cd server
npm install

# Install frontend dependencies
cd ..
npm install

# Configure environment
cp server/.env.example server/.env
# Edit server/.env with your settings
```

### Configuration

**⚠️ SECURITY WARNING:** Never commit `.env` files to Git! They contain sensitive credentials.

Edit `server/.env`:
```env
# Required
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/eduleague
# Or MongoDB Atlas: mongodb+srv://username:password@cluster.mongodb.net/eduleague
JWT_SECRET=your_32_char_secret_key_here
JWT_REFRESH_SECRET=your_32_char_refresh_key_here
FRONTEND_URL=http://localhost:3000

# Optional
ENABLE_CODE_EXECUTION=false
ENABLE_EMAIL_NOTIFICATIONS=false
GOOGLE_CLIENT_ID=your_google_client_id
```

**Generate strong secrets:**
```bash
# Linux/Mac
openssl rand -base64 32

# Windows PowerShell
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

**If you've exposed credentials:** Read `SECURITY_NOTICE.md` for steps to rotate and secure them.

### Run

**Terminal 1 - Backend:**
```bash
cd server
npm run dev
```

**Terminal 2 - Frontend:**
```bash
npm start
```

Open http://localhost:3000

---

## 🎯 Features

### 8 Main Sections

1. **Dashboard** - Personalized learning paths, skill assessment, coding streak
2. **Coding Practice** - 50+ problems with Monaco editor, real-time validation
3. **Collaborative Rooms** - Real-time code sharing with Socket.io
4. **Learn Skills** - 5 learning tracks (DSA, CP, SQL, Frontend, Backend)
5. **Peer Learning** - Student mentorship marketplace
6. **Resume Builder** - ATS-friendly templates with PDF export
7. **Projects Hub** - Team collaboration and project showcase
8. **Interview Prep** - Company-wise questions and mock interviews

### Additional Features
- **Gamification** - XP points, badges, streaks, leaderboards
- **Teacher Portal** - Student analytics and progress tracking
- **Real-time Notifications** - Socket.io powered
- **Dark Mode** - Full theme support
- **Responsive Design** - Mobile-friendly

---

## 🔐 Demo Accounts

**Students:**
- Email: `vasi@institution.edu` | Password: `password123`
- Email: `sahith@institution.edu` | Password: `password123`

**Teachers:**
- Email: `rajesh.kumar@institution.edu` | Password: `teacher123`

---

## 🛠️ Tech Stack

### Frontend
- React 18.2.0
- React Router DOM 6.20.0
- Monaco Editor (Code Editor)
- Recharts (Analytics)
- Lucide React (Icons)
- Tailwind CSS

### Backend
- Node.js + Express 4.21.2
- MongoDB + Mongoose 8.19.2
- Socket.io 4.6.0 (Real-time)
- JWT Authentication
- VM2 (Secure code execution)

### Security
- Helmet (Security headers)
- express-mongo-sanitize (NoSQL injection protection)
- xss-clean (XSS protection)
- express-rate-limit (Rate limiting)
- bcryptjs (Password hashing)

---

## 📁 Project Structure

```
eduleague/
├── public/              # Static assets
├── src/                 # React frontend
│   ├── components/      # UI components
│   ├── context/         # React Context
│   ├── services/        # API services
│   ├── utils/           # Utilities
│   └── data/            # Mock data
├── server/              # Node.js backend
│   ├── config/          # Configuration
│   ├── middleware/      # Custom middleware
│   ├── models/          # MongoDB models
│   ├── routes/          # API routes
│   ├── socket/          # Socket.io handlers
│   ├── utils/           # Helper functions
│   └── uploads/         # File uploads
├── .env.example         # Frontend env template
├── server/.env.example  # Backend env template
└── package.json         # Dependencies
```

---

## 🔒 Security Features

✅ **Code Execution Security**
- VM2 sandbox for JavaScript
- Code pattern validation
- 5-second timeout protection
- Input sanitization

✅ **Authentication & Authorization**
- JWT tokens (24h access, 30d refresh)
- Password requirements (min 8 chars, complexity)
- Rate limiting (5 auth attempts per 15 min)
- Socket.io JWT authentication

✅ **Data Protection**
- NoSQL injection prevention
- XSS attack prevention
- CORS whitelist
- Security headers (CSP, HSTS)
- Request size limits (10MB)

✅ **Infrastructure**
- Database indexes for performance
- Health check monitoring
- Error tracking ready (Sentry)
- Graceful shutdown handling

---

## 🧪 Testing

### Test Code Validation

**Correct Code (Should Pass ✅):**
```javascript
function sum(a, b) {
  return a + b;
}
console.log(sum(2, 3)); // Output: 5
```

**Incorrect Code (Should Fail ❌):**
```javascript
function sum(a, b) {
  return a - b; // Wrong operation
}
console.log(sum(2, 3)); // Output: -1 (Expected: 5)
```

**Dangerous Code (Should Block 🚫):**
```javascript
const fs = require('fs'); // Security violation
```

---

## 📚 API Documentation

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/refresh` - Refresh token
- `GET /api/auth/me` - Get current user

### Problems
- `GET /api/problems` - Get all problems
- `GET /api/problems/:id` - Get problem by ID
- `POST /api/problems` - Create problem (teacher only)

### Submissions
- `POST /api/submissions/run` - Run code (no save)
- `POST /api/submissions` - Submit solution
- `GET /api/submissions/user/:userId` - Get user submissions

### Users
- `GET /api/users` - Get all users
- `GET /api/users/:id` - Get user by ID
- `PUT /api/users/:id` - Update user
- `GET /api/users/leaderboard/all` - Get leaderboard

### Other Routes
- Projects, Mentorships, Placements, Quizzes, Notifications, Rooms

---

## 🚀 Deployment

### Recommended Stack

**Frontend:** Vercel or Netlify  
**Backend:** Render.com or Railway  
**Database:** MongoDB Atlas  
**CDN:** Cloudflare

### Environment Setup

1. Set `NODE_ENV=production`
2. Use strong JWT secrets (32+ characters)
3. Configure MongoDB Atlas connection
4. Set proper CORS origins
5. Enable HTTPS only
6. Configure monitoring (Sentry, Google Analytics)

### Pre-Deployment Checklist

- [ ] Run `npm audit` and fix vulnerabilities
- [ ] Update all dependencies
- [ ] Run tests
- [ ] Build frontend: `npm run build`
- [ ] Test production build locally
- [ ] Configure environment variables
- [ ] Set up database backups
- [ ] Configure monitoring and alerts
- [ ] Test all features in staging

See `PRODUCTION_CHECKLIST.md` for complete deployment guide.

---

## 📖 Documentation

- **START_HERE.md** - Quick start guide
- **SECURITY_NOTICE.md** - 🔒 Credential security (READ THIS!)
- **QUICK_FIX_GUIDE.md** - 5-minute setup guide
- **FIXES_APPLIED.md** - Detailed changelog
- **FIXES_SUMMARY.md** - Quick overview
- **PRODUCTION_AUDIT_REPORT.md** - Security audit
- **PRODUCTION_CHECKLIST.md** - Deployment checklist
- **CLEANUP_SUMMARY.md** - Project cleanup info

---

## 🐛 Troubleshooting

### Server won't start
- Check all required env variables are set
- Verify MongoDB connection string
- Ensure ports 3000 and 5000 are available

### Code execution not working
- For JavaScript: Works locally with VM2 (no setup needed)
- For other languages: Set `ENABLE_CODE_EXECUTION=true` and configure Judge0 API

### MongoDB connection error
- Check MONGODB_URI format
- Verify network access in MongoDB Atlas
- Ensure IP whitelist is configured

### Frontend can't connect to backend
- Verify FRONTEND_URL in server/.env
- Check CORS configuration
- Ensure backend is running on port 5000

---

## 🤝 Contributing

1. Fork the repository
2. Create feature branch: `git checkout -b feature-name`
3. Commit changes: `git commit -m 'Add feature'`
4. Push to branch: `git push origin feature-name`
5. Submit pull request

---

## 📄 License

MIT License - see LICENSE file for details

---

## 🎓 Credits

Built for educational purposes to help B.Tech students learn and practice coding.

**Technologies:** React, Node.js, MongoDB, Socket.io, Monaco Editor

---

## 📞 Support

For issues and questions:
1. Check documentation files
2. Review troubleshooting section
3. Check GitHub issues
4. Create new issue with details

---

**Version:** 1.1.0  
**Last Updated:** March 27, 2026  
**Status:** ✅ Production Ready (with testing)

🚀 **Happy Learning!**
