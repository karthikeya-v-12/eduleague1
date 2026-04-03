const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const Room = require('../models/Room');

// GET /api/rooms - Get all active rooms
router.get('/', async (req, res) => {
  try {
    const rooms = await Room.find({ isActive: true })
      .populate('creatorId', 'name')
      .populate('participants', 'name');
    res.json({ success: true, rooms });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/rooms - Create room
router.post('/', protect, async (req, res) => {
  try {
    const room = await Room.create({
      ...req.body,
      creatorId: req.user.id,
      participants: [req.user.id]
    });
    res.status(201).json({ success: true, room });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/rooms/:id/join - Join room
router.post('/:id/join', protect, async (req, res) => {
  try {
    const room = await Room.findById(req.params.id);
    if (!room) {
      return res.status(404).json({ success: false, message: 'Room not found' });
    }

    const alreadyParticipant = (room.participants || []).some(
      (participantId) => String(participantId) === String(req.user.id)
    );

    if (!alreadyParticipant) {
      room.participants.push(req.user.id);
      await room.save();
    }

    const populatedRoom = await Room.findById(room._id)
      .populate('creatorId', 'name')
      .populate('participants', 'name');

    res.json({ success: true, room: populatedRoom });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/rooms/:id - Get room details
router.get('/:id', protect, async (req, res) => {
  try {
    const room = await Room.findById(req.params.id)
      .populate('creatorId', 'name')
      .populate('participants', 'name')
      .populate('messages.userId', 'name');

    if (!room || !room.isActive) {
      return res.status(404).json({ success: false, message: 'Room not found' });
    }

    const isParticipant = (room.participants || []).some(
      (participant) => String(participant?._id || participant) === String(req.user.id)
    );

    if (!isParticipant) {
      return res.status(403).json({ success: false, message: 'Join the room first to access details' });
    }

    res.json({ success: true, room });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/rooms/:id/messages - Send room chat message
router.post('/:id/messages', protect, async (req, res) => {
  try {
    const { message = '' } = req.body;
    if (!message.trim()) {
      return res.status(400).json({ success: false, message: 'Message is required' });
    }

    const room = await Room.findById(req.params.id);
    if (!room || !room.isActive) {
      return res.status(404).json({ success: false, message: 'Room not found' });
    }

    const isParticipant = (room.participants || []).some(
      (participantId) => String(participantId) === String(req.user.id)
    );

    if (!isParticipant) {
      return res.status(403).json({ success: false, message: 'Join the room first to send messages' });
    }

    room.messages.push({
      userId: req.user.id,
      message: message.trim(),
      type: 'text',
      timestamp: new Date()
    });

    await room.save();

    const refreshed = await Room.findById(room._id)
      .populate('creatorId', 'name')
      .populate('participants', 'name')
      .populate('messages.userId', 'name');

    res.status(201).json({ success: true, room: refreshed });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// PUT /api/rooms/:id/code - Update shared code state
router.put('/:id/code', protect, async (req, res) => {
  try {
    const { code = '', language = 'javascript' } = req.body;
    const room = await Room.findById(req.params.id);

    if (!room || !room.isActive) {
      return res.status(404).json({ success: false, message: 'Room not found' });
    }

    const isParticipant = (room.participants || []).some(
      (participantId) => String(participantId) === String(req.user.id)
    );

    if (!isParticipant) {
      return res.status(403).json({ success: false, message: 'Join the room first to edit code' });
    }

    room.sharedCode = String(code);
    room.language = String(language || 'javascript');
    await room.save();

    res.json({ success: true, room });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
