const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const Notification = require('../models/Notification');

// @route   GET /api/notifications
// @desc    Get user notifications
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    const { unreadOnly } = req.query;

    const query = { userId: req.user.id };
    if (unreadOnly === 'true') query.read = false;

    const userNotifications = await Notification.find(query).sort({ createdAt: -1 });

    res.json({
      success: true,
      count: userNotifications.length,
      unreadCount: await Notification.countDocuments({ userId: req.user.id, read: false }),
      notifications: userNotifications
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// @route   POST /api/notifications
// @desc    Create notification
// @access  Private
router.post('/', protect, async (req, res) => {
  try {
    const { userId, type, title, message } = req.body;
    const targetUserId = userId || req.user.id;

    const isOwnTarget = targetUserId.toString() === req.user.id.toString();
    const isPrivileged = ['admin', 'teacher'].includes(req.user.role);

    if (!isOwnTarget && !isPrivileged) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to create notifications for other users'
      });
    }

    const newNotification = await Notification.create({
      userId: targetUserId,
      type: type || 'info',
      title,
      message,
      read: false
    });

    res.status(201).json({
      success: true,
      message: 'Notification created',
      notification: newNotification
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// @route   PUT /api/notifications/:id/read
// @desc    Mark notification as read
// @access  Private
router.put('/:id/read', protect, async (req, res) => {
  try {
    const notification = await Notification.findById(req.params.id);
    
    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found'
      });
    }

    // Check if notification belongs to user
    if (notification.userId.toString() !== req.user.id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized'
      });
    }

    notification.read = true;
    notification.readAt = new Date();
    await notification.save();

    res.json({
      success: true,
      message: 'Notification marked as read',
      notification
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// @route   PUT /api/notifications/read-all
// @desc    Mark all notifications as read
// @access  Private
router.put('/read-all', protect, async (req, res) => {
  try {
    const result = await Notification.updateMany(
      { userId: req.user.id, read: false },
      { $set: { read: true, readAt: new Date() } }
    );

    res.json({
      success: true,
      message: `Marked ${result.modifiedCount} notifications as read`
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// @route   DELETE /api/notifications/:id
// @desc    Delete notification
// @access  Private
router.delete('/:id', protect, async (req, res) => {
  try {
    const notification = await Notification.findById(req.params.id);

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found'
      });
    }

    // Check if notification belongs to user
    if (notification.userId.toString() !== req.user.id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized'
      });
    }

    await Notification.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: 'Notification deleted'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// @route   DELETE /api/notifications
// @desc    Delete all user notifications
// @access  Private
router.delete('/', protect, async (req, res) => {
  try {
    const result = await Notification.deleteMany({ userId: req.user.id });

    res.json({
      success: true,
      message: `Deleted ${result.deletedCount} notifications`
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

module.exports = router;
