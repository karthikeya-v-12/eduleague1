# 🗄️ MongoDB Setup Guide

## ⚠️ CRITICAL: Your app won't work without MongoDB!

Currently your backend is crashing because MongoDB isn't connected.

---

## 🚀 Quick Fix (Choose One)

### Option 1: MongoDB Atlas (Cloud - Recommended) ⭐

**Step 1: Get Your Connection String**

1. Go to https://cloud.mongodb.com/
2. Log in to your account
3. Click "Connect" on your cluster
4. Choose "Connect your application"
5. Copy the connection string (looks like):
   ```
   mongodb+srv://username:password@cluster.mongodb.net/eduleague
   ```

**Step 2: Update server/.env**

Edit `server/.env` and replace the MONGODB_URI line:

```env
MONGODB_URI=mongodb+srv://your-username:your-new-password@cluster.mongodb.net/eduleague?retryWrites=true&w=majority
```

**Important:**
- Replace `your-username` with your MongoDB username
- Replace `your-new-password` with your NEW password (after rotation)
- Keep `eduleague` as the database name

**Step 3: Whitelist Your IP**

In MongoDB Atlas:
1. Go to "Network Access"
2. Click "Add IP Address"
3. For testing, click "Allow Access from Anywhere" (0.0.0.0/0)
4. For production, add your specific IP

**Step 4: Restart Backend**

In the backend terminal, type:
```
rs
```

Or press Ctrl+C and run:
```bash
cd server
npm run dev
```

---

### Option 2: Local MongoDB

**Step 1: Install MongoDB**

**Windows:**
1. Download from: https://www.mongodb.com/try/download/community
2. Run installer (choose "Complete" installation)
3. Install as Windows Service
4. MongoDB Compass will be installed automatically

**Mac:**
```bash
brew tap mongodb/brew
brew install mongodb-community
brew services start mongodb-community
```

**Linux:**
```bash
# Ubuntu/Debian
sudo apt-get install mongodb

# Start service
sudo systemctl start mongodb
sudo systemctl enable mongodb
```

**Step 2: Verify MongoDB is Running**

```bash
# Check if MongoDB is running
mongosh
# or
mongo

# Should connect without errors
```

**Step 3: Keep Current Configuration**

Your `server/.env` already has:
```env
MONGODB_URI=mongodb://localhost:27017/eduleague
```

This will work once MongoDB is running locally.

**Step 4: Restart Backend**

Type `rs` in backend terminal or restart it.

---

## ✅ Verify Connection

After configuring MongoDB, you should see:

```
✅ MongoDB connected successfully
```

in your backend terminal.

---

## 🧪 Test Database Connection

**Option 1: Using Browser**

Go to: http://localhost:5000/api/health

Should show:
```json
{
  "status": "OK",
  "checks": {
    "database": "connected"
  }
}
```

**Option 2: Using MongoDB Compass**

1. Open MongoDB Compass
2. Connect to your database
3. You should see `eduleague` database
4. Collections: users, problems, submissions, etc.

---

## 🔧 Troubleshooting

### Error: "Authentication failed"
- Check username and password are correct
- Make sure you're using the NEW password (after rotation)
- Verify the connection string format

### Error: "Network timeout"
- Check your internet connection
- Verify IP is whitelisted in MongoDB Atlas
- Try allowing all IPs (0.0.0.0/0) for testing

### Error: "ECONNREFUSED"
- Local MongoDB isn't running
- Start MongoDB service
- Or switch to MongoDB Atlas

### Backend keeps crashing
- MongoDB connection is required
- Server will crash without valid MongoDB connection
- Fix MongoDB first, then restart backend

---

## 📝 Current Status

**Your Issue:**
```
❌ MongoDB connection error: connect ECONNREFUSED
[nodemon] app crashed - waiting for file changes before starting...
```

**What This Means:**
- Backend can't connect to MongoDB
- Server crashes immediately
- No features will work (login, problems, etc.)

**Solution:**
1. Configure MongoDB (Atlas or Local)
2. Update `server/.env` with connection string
3. Restart backend with `rs`
4. Verify "✅ MongoDB connected successfully"

---

## 🎯 Quick Setup (MongoDB Atlas)

**1. Get Connection String:**
```
mongodb+srv://username:password@cluster.mongodb.net/eduleague
```

**2. Edit server/.env:**
```env
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/eduleague?retryWrites=true&w=majority
```

**3. Whitelist IP in Atlas:**
- Network Access → Add IP → Allow All (0.0.0.0/0)

**4. Restart Backend:**
```
rs
```

**5. Verify:**
- Look for "✅ MongoDB connected successfully"
- Test login at http://localhost:3000

---

## 🔐 Security Note

**For Development:**
- Using localhost MongoDB is fine
- Or use MongoDB Atlas with IP whitelist

**For Production:**
- Always use MongoDB Atlas
- Use strong passwords
- Whitelist specific IPs only
- Enable authentication
- Use SSL/TLS connections

---

## 📚 Resources

- MongoDB Atlas: https://cloud.mongodb.com/
- MongoDB Docs: https://docs.mongodb.com/
- Connection String Format: https://docs.mongodb.com/manual/reference/connection-string/
- MongoDB Compass: https://www.mongodb.com/products/compass

---

## ✅ Success Checklist

After MongoDB is connected:

- [ ] Backend shows "✅ MongoDB connected successfully"
- [ ] No crash errors in backend terminal
- [ ] Health check shows database: "connected"
- [ ] Can register new user
- [ ] Can login with demo accounts
- [ ] Can view problems
- [ ] Can submit code
- [ ] XP is awarded
- [ ] Leaderboard works

---

**Once MongoDB is connected, ALL features will work!** 🚀

---

**Last Updated:** March 27, 2026  
**Status:** ⚠️ Waiting for MongoDB configuration
