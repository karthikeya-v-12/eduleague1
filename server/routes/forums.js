const express = require('express');
const router = express.Router();
const ForumThread = require('../models/ForumThread');
const { protect, authorize } = require('../middleware/auth');

const allowedCategories = ['DSA', 'Web Development', 'Competitive Programming', 'Career', 'Projects', 'Interview Prep', 'General'];

const mapThreadSummary = (thread) => {
  const authorName = thread.author?.name || thread.author?.username || 'Anonymous';
  return {
    _id: thread._id,
    title: thread.title,
    category: thread.category,
    author: {
      _id: thread.author?._id,
      name: authorName,
      avatar: thread.author?.avatar || ''
    },
    isPinned: !!thread.isPinned,
    likes: thread.likes?.length || 0,
    replies: thread.replies?.length || 0,
    views: thread.viewCount || 0,
    lastActivityAt: thread.lastActivityAt || thread.updatedAt,
    createdAt: thread.createdAt
  };
};

router.get('/', async (req, res) => {
  try {
    const { category, search = '', sort = 'recent' } = req.query;
    const query = { isActive: true };

    if (category && category !== 'All' && allowedCategories.includes(category)) {
      query.category = category;
    }

    if (search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      query.$or = [{ title: regex }, { content: regex }];
    }

    const threads = await ForumThread.find(query)
      .populate('author', 'name username avatar')
      .sort({ isPinned: -1, lastActivityAt: -1, createdAt: -1 })
      .limit(200);

    let mapped = threads.map(mapThreadSummary);

    if (sort === 'popular') {
      mapped = mapped.sort((a, b) => (b.likes + b.views) - (a.likes + a.views));
    } else if (sort === 'replies') {
      mapped = mapped.sort((a, b) => b.replies - a.replies);
    } else {
      mapped = mapped.sort((a, b) => new Date(b.lastActivityAt) - new Date(a.lastActivityAt));
    }

    const weekAgo = Date.now() - (7 * 24 * 60 * 60 * 1000);
    const stats = {
      totalThreads: mapped.length,
      totalReplies: mapped.reduce((sum, t) => sum + t.replies, 0),
      activeThisWeek: mapped.filter((t) => new Date(t.lastActivityAt).getTime() >= weekAgo).length,
      uniqueAuthors: new Set(mapped.map((t) => String(t.author?._id || t.author?.name || 'anon'))).size
    };

    res.json({ success: true, threads: mapped, stats, categories: ['All', ...allowedCategories] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const thread = await ForumThread.findById(req.params.id)
      .populate('author', 'name username avatar')
      .populate('replies.author', 'name username avatar');

    if (!thread || !thread.isActive) {
      return res.status(404).json({ success: false, message: 'Thread not found' });
    }

    thread.viewCount += 1;
    await thread.save();

    res.json({
      success: true,
      thread: {
        ...mapThreadSummary(thread),
        content: thread.content,
        replies: (thread.replies || []).map((reply) => ({
          _id: reply._id,
          content: reply.content,
          likes: reply.likes?.length || 0,
          createdAt: reply.createdAt,
          author: {
            _id: reply.author?._id,
            name: reply.author?.name || reply.author?.username || 'Anonymous',
            avatar: reply.author?.avatar || ''
          }
        }))
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/', protect, async (req, res) => {
  try {
    const { title = '', content = '', category = 'General' } = req.body;

    if (!title.trim() || !content.trim()) {
      return res.status(400).json({ success: false, message: 'Title and content are required' });
    }

    if (!allowedCategories.includes(category)) {
      return res.status(400).json({ success: false, message: 'Invalid category' });
    }

    const thread = await ForumThread.create({
      title: title.trim(),
      content: content.trim(),
      category,
      author: req.user._id,
      lastActivityAt: new Date()
    });

    const populated = await ForumThread.findById(thread._id).populate('author', 'name username avatar');
    res.status(201).json({ success: true, thread: mapThreadSummary(populated) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/:id/replies', protect, async (req, res) => {
  try {
    const { content = '' } = req.body;
    if (!content.trim()) {
      return res.status(400).json({ success: false, message: 'Reply content is required' });
    }

    const thread = await ForumThread.findById(req.params.id);
    if (!thread || !thread.isActive) {
      return res.status(404).json({ success: false, message: 'Thread not found' });
    }

    thread.replies.push({
      content: content.trim(),
      author: req.user._id,
      likes: []
    });
    thread.lastActivityAt = new Date();
    await thread.save();

    const populated = await ForumThread.findById(thread._id)
      .populate('author', 'name username avatar')
      .populate('replies.author', 'name username avatar');

    res.status(201).json({
      success: true,
      thread: {
        ...mapThreadSummary(populated),
        content: populated.content,
        replies: (populated.replies || []).map((reply) => ({
          _id: reply._id,
          content: reply.content,
          likes: reply.likes?.length || 0,
          createdAt: reply.createdAt,
          author: {
            _id: reply.author?._id,
            name: reply.author?.name || reply.author?.username || 'Anonymous',
            avatar: reply.author?.avatar || ''
          }
        }))
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.delete('/:id', protect, authorize('teacher', 'admin'), async (req, res) => {
  try {
    const thread = await ForumThread.findById(req.params.id);
    if (!thread) {
      return res.status(404).json({ success: false, message: 'Thread not found' });
    }

    thread.isActive = false;
    await thread.save();

    res.json({ success: true, message: 'Thread removed' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
