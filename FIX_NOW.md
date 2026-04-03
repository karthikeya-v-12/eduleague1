# 🚨 FIX NOW - Get Your App Working

## The Problem

Your app looks good but **NOTHING WORKS** because MongoDB isn't connected.

Backend is crashing with:
```
❌ MongoDB connection error: connect ECONNREFUSED
[nodemon] app crashed - waiting for file changes before starting...
```

---

## The Solution (2 Minutes)

### Step 1: Get MongoDB Connection String

**If you have MongoDB Atlas:**
1. Go to https://cloud.mongodb.com/
2. Click "Connect" on your cluster
3. Choose "Connect your application"
4. Copy the connection string

**If you don't have MongoDB Atlas:**
1. Go to https://cloud.mongodb.com/
2. Sign up (free)
3. Create a free cluster (takes 3-5 minutes)
4. Get connection string

### Step 2: Update server/.env

Open `server/.env` and find this line:
```env
MONGODB_URI=mongodb://localhost:27017/eduleague
```

Replace it with your MongoDB Atlas connection string:
```env
MONGODB_URI=mongodb+srv://your-username:your-password@cluster.mongodb.net/eduleague?retryWrites=true&w=majority
```

**Important:** Use your NEW password (after rotation)!

### Step 3: Whitelist Your IP

In MongoDB Atlas:
1. Go to "Network Access"
2. Click "Add IP Address"  
3. Click "Allow Access from Anywhere" (for testing)
4. Click "Confirm"

### Step 4: Restart Backend

In your backend terminal (where you see the error), type:
```
rs
```

And press Enter.

### Step 5: Verify

You should now see:
```
✅ MongoDB connected successfully
```

---

## ✅ Test It Works

1. **Open:** http://localhost:3000
2. **Login:** 
   - Email: `vasi@institution.edu`
   - Password: `password123`
3. **Try:**
   - View problems
   - Submit code
   - Check leaderboard
   - Everything should work now!

---

## 🆘 Still Not Working?

### Error: "Authentication failed"
- Check your username and password
- Make sure you're using the NEW password (after rotation)

### Error: "Network timeout"  
- Check internet connection
- Verify IP is whitelisted in MongoDB Atlas

### Backend still crashing?
- Double-check the connection string format
- Make sure there are no extra spaces
- Verify the password doesn't have special characters that need encoding

### Need Help?
Read `MONGODB_SETUP.md` for detailed instructions.

---

## 🎯 Quick Reference

**MongoDB Atlas Dashboard:**
https://cloud.mongodb.com/

**Connection String Format:**
```
mongodb+srv://username:password@cluster.mongodb.net/eduleague?retryWrites=true&w=majority
```

**File to Edit:**
`server/.env`

**Restart Command:**
Type `rs` in backend terminal

**Success Message:**
`✅ MongoDB connected successfully`

---

**Once MongoDB is connected, your app will be fully functional!** 🚀
