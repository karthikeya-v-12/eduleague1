const Room = require('../models/Room');
const Project = require('../models/Project');
const User = require('../models/User');
const jwt = require('jsonwebtoken');

module.exports = (io) => {
  // Store active connections
  const activeUsers = new Map();

  io.on('connection', (socket) => {
    console.log(`✅ User connected: ${socket.id}`);

    // User authentication
    socket.on('authenticate', async ({ token }) => {
      try {
        if (!token) {
          socket.emit('error', { message: 'Authentication token is required' });
          return;
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.id);
        if (user) {
          activeUsers.set(socket.id, { userId: user.id, userName: user.name });
          socket.userId = user.id;
          socket.userName = user.name;
          console.log(`👤 User authenticated: ${user.name}`);
        }
      } catch (error) {
        console.error('Authentication error:', error);
        socket.emit('error', { message: 'Authentication failed' });
      }
    });

    // Join coding room
    socket.on('join-room', async ({ roomId }) => {
      try {
        if (!socket.userId) {
          socket.emit('error', { message: 'Authenticate before joining room' });
          return;
        }

        const room = await Room.findById(roomId).populate('participants', 'name');
        if (!room) {
          socket.emit('error', { message: 'Room not found' });
          return;
        }

        // Add user to room participants if not already there
        if (!room.participants.some(p => p._id.toString() === socket.userId.toString())) {
          room.participants.push(socket.userId);
          await room.save();
        }

        // Join socket room
        socket.join(roomId);
        socket.currentRoom = roomId;

        // Notify others in the room
        const user = await User.findById(socket.userId);
        socket.to(roomId).emit('user-joined', {
          userId: socket.userId,
          userName: user.name,
          timestamp: new Date()
        });

        // Send room data to user
        socket.emit('room-joined', {
          room,
          participants: room.participants
        });

        console.log(`👥 User ${user.name} joined room ${room.name}`);
      } catch (error) {
        console.error('Join room error:', error);
        socket.emit('error', { message: 'Failed to join room' });
      }
    });

    // Join project collaboration room
    socket.on('join-project', async ({ projectId }) => {
      try {
        if (!socket.userId) {
          socket.emit('error', { message: 'Authenticate before joining project' });
          return;
        }

        const project = await Project.findById(projectId);
        if (!project) {
          socket.emit('error', { message: 'Project not found' });
          return;
        }

        const isMember =
          project.creatorId?.toString() === socket.userId.toString() ||
          (project.members || []).some((memberId) => memberId.toString() === socket.userId.toString());

        if (!isMember) {
          socket.emit('error', { message: 'Join this project first' });
          return;
        }

        const roomName = `project:${projectId}`;
        socket.join(roomName);
        socket.currentProjectRoom = roomName;
      } catch (error) {
        console.error('Join project error:', error);
        socket.emit('error', { message: 'Failed to join project room' });
      }
    });

    socket.on('leave-project', ({ projectId }) => {
      try {
        const roomName = `project:${projectId}`;
        socket.leave(roomName);
        if (socket.currentProjectRoom === roomName) {
          socket.currentProjectRoom = null;
        }
      } catch (error) {
        console.error('Leave project error:', error);
      }
    });

    // Leave room
    socket.on('leave-room', async ({ roomId }) => {
      try {
        socket.leave(roomId);

        const user = await User.findById(socket.userId);
        socket.to(roomId).emit('user-left', {
          userId: socket.userId,
          userName: user.name,
          timestamp: new Date()
        });

        console.log(`👋 User ${user.name} left room`);
      } catch (error) {
        console.error('Leave room error:', error);
      }
    });

    // Send message in room
    socket.on('send-message', async ({ roomId, message }) => {
      try {
        if (!socket.userId) {
          socket.emit('error', { message: 'Authenticate before sending messages' });
          return;
        }

        const room = await Room.findById(roomId);
        const user = await User.findById(socket.userId);

        if (!room || !user) {
          socket.emit('error', { message: 'Room or user not found' });
          return;
        }

        // Save message to database
        room.messages.push({
          userId: socket.userId,
          message,
          type: 'text',
          timestamp: new Date()
        });
        await room.save();

        // Broadcast message to room
        io.to(roomId).emit('new-message', {
          userId: socket.userId,
          userName: user.name,
          message,
          timestamp: new Date()
        });

        console.log(`💬 Message in room ${room.name}: ${message}`);
      } catch (error) {
        console.error('Send message error:', error);
        socket.emit('error', { message: 'Failed to send message' });
      }
    });

    // Code update in room
    socket.on('code-update', async ({ roomId, code, language }) => {
      try {
        const room = await Room.findById(roomId);
        if (!room) {
          socket.emit('error', { message: 'Room not found' });
          return;
        }

        // Update shared code
        room.sharedCode = code;
        room.language = language;
        await room.save();

        // Broadcast to others in room (not sender)
        socket.to(roomId).emit('code-updated', {
          code,
          language,
          updatedBy: socket.userName,
          timestamp: new Date()
        });
      } catch (error) {
        console.error('Code update error:', error);
      }
    });

    // Cursor position update (for collaborative editing)
    socket.on('cursor-move', ({ roomId, position }) => {
      socket.to(roomId).emit('cursor-moved', {
        userId: socket.userId,
        userName: socket.userName,
        position
      });
    });

    // Typing indicator
    socket.on('typing-start', ({ roomId }) => {
      socket.to(roomId).emit('user-typing', {
        userId: socket.userId,
        userName: socket.userName
      });
    });

    socket.on('typing-stop', ({ roomId }) => {
      socket.to(roomId).emit('user-stopped-typing', {
        userId: socket.userId
      });
    });

    // Send notification
    socket.on('send-notification', async ({ userId, notification }) => {
      try {
        // Find user's socket
        const userSockets = Array.from(activeUsers.entries())
          .filter(([_, data]) => data.userId === userId)
          .map(([socketId]) => socketId);

        // Send notification to all user's connections
        userSockets.forEach(socketId => {
          io.to(socketId).emit('notification', notification);
        });
      } catch (error) {
        console.error('Send notification error:', error);
      }
    });

    // Broadcast system message
    socket.on('system-message', ({ roomId, message }) => {
      io.to(roomId).emit('system-message', {
        message,
        timestamp: new Date()
      });
    });

    // Handle disconnection
    socket.on('disconnect', async () => {
      console.log(`❌ User disconnected: ${socket.id}`);

      // Notify room if user was in one
      if (socket.currentRoom && socket.userId) {
        try {
          const user = await User.findById(socket.userId);
          socket.to(socket.currentRoom).emit('user-left', {
            userId: socket.userId,
            userName: user?.name || 'Unknown',
            timestamp: new Date()
          });
        } catch (error) {
          console.error('Disconnect notification error:', error);
        }
      }

      activeUsers.delete(socket.id);
    });

    // Error handling
    socket.on('error', (error) => {
      console.error('Socket error:', error);
    });
  });

  // Broadcast to all connected users
  const broadcastToAll = (event, data) => {
    io.emit(event, data);
  };

  // Broadcast to specific room
  const broadcastToRoom = (roomId, event, data) => {
    io.to(roomId).emit(event, data);
  };

  return { broadcastToAll, broadcastToRoom };
};
