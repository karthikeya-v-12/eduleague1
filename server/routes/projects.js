const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const Project = require('../models/Project');

const toIdString = (value) => {
  if (!value) return '';
  if (typeof value === 'string') return value;
  if (value._id) return String(value._id);
  return String(value);
};

const isMemberOrCreator = (project, userId) => {
  if (!project || !userId) return false;
  const currentUserId = toIdString(userId);
  if (toIdString(project.creatorId) === currentUserId) return true;
  return (project.members || []).some((memberId) => toIdString(memberId) === currentUserId);
};

// @route   GET /api/projects
// @desc    Get all projects
// @access  Public
router.get('/', async (req, res) => {
  try {
    const { category, status } = req.query;

    const query = {};
    if (category) query.category = category;
    if (status) query.status = status;

    const filteredProjects = await Project.find(query)
      .populate('creatorId', 'name')
      .populate('members', 'name')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: filteredProjects.length,
      projects: filteredProjects
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// @route   GET /api/projects/:id
// @desc    Get project by ID
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const project = await Project.findById(req.params.id)
      .populate('creatorId', 'name')
      .populate('members', 'name');
    
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      });
    }

    res.json({
      success: true,
      project
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// @route   POST /api/projects
// @desc    Create new project
// @access  Private
router.post('/', protect, async (req, res) => {
  try {
    const { title, description, category, requiredSkills, teamSize } = req.body;

    const newProject = await Project.create({
      title,
      description,
      category,
      requiredSkills: requiredSkills || [],
      teamSize: teamSize || 5,
      members: [req.user.id],
      creatorId: req.user.id,
      status: 'Looking for members'
    });

    const populatedProject = await Project.findById(newProject._id)
      .populate('creatorId', 'name')
      .populate('members', 'name');

    res.status(201).json({
      success: true,
      message: 'Project created successfully',
      project: populatedProject
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// @route   PUT /api/projects/:id
// @desc    Update project
// @access  Private
router.put('/:id', protect, async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      });
    }

    // Check if user is creator
    if (project.creatorId.toString() !== req.user.id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this project'
      });
    }

    Object.assign(project, req.body);
    await project.save();

    res.json({
      success: true,
      message: 'Project updated successfully',
      project
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// @route   POST /api/projects/:id/join
// @desc    Join project
// @access  Private
router.post('/:id/join', protect, async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      });
    }

    if (project.members.some((memberId) => memberId.toString() === req.user.id.toString())) {
      return res.status(400).json({
        success: false,
        message: 'Already a member of this project'
      });
    }

    if (project.members.length >= project.teamSize) {
      return res.status(400).json({
        success: false,
        message: 'Project team is full'
      });
    }

    project.members.push(req.user.id);
    await project.save();

    const populatedProject = await Project.findById(project._id)
      .populate('creatorId', 'name')
      .populate('members', 'name');

    res.json({
      success: true,
      message: 'Joined project successfully',
      project: populatedProject
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// @route   GET /api/projects/:id/workspace
// @desc    Get shared project workspace data (chat + tasks)
// @access  Private (project members)
router.get('/:id/workspace', protect, async (req, res) => {
  try {
    const project = await Project.findById(req.params.id)
      .populate('creatorId', 'name')
      .populate('members', 'name')
      .populate('chatMessages.userId', 'name');

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      });
    }

    if (!isMemberOrCreator(project, req.user.id)) {
      return res.status(403).json({
        success: false,
        message: 'Join this project to access its workspace'
      });
    }

    res.json({
      success: true,
      chatMessages: project.chatMessages || [],
      tasks: project.tasks || []
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// @route   POST /api/projects/:id/messages
// @desc    Add project chat message
// @access  Private (project members)
router.post('/:id/messages', protect, async (req, res) => {
  try {
    const messageText = String(req.body.message || '').trim();
    if (!messageText) {
      return res.status(400).json({
        success: false,
        message: 'Message is required'
      });
    }

    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      });
    }

    if (!isMemberOrCreator(project, req.user.id)) {
      return res.status(403).json({
        success: false,
        message: 'Join this project to send messages'
      });
    }

    const newMessage = {
      userId: req.user.id,
      userName: req.user.name,
      message: messageText,
      createdAt: new Date()
    };

    project.chatMessages.push(newMessage);
    await project.save();

    const message = project.chatMessages[project.chatMessages.length - 1];
    const io = req.app.get('io');
    if (io) {
      io.to(`project:${project._id.toString()}`).emit('project-message', {
        projectId: project._id.toString(),
        chatMessage: message
      });
    }

    res.status(201).json({
      success: true,
      message: 'Message sent',
      chatMessage: message,
      chatMessages: project.chatMessages
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// @route   POST /api/projects/:id/tasks
// @desc    Add project task
// @access  Private (project members)
router.post('/:id/tasks', protect, async (req, res) => {
  try {
    const title = String(req.body.title || '').trim();
    const assignee = String(req.body.assignee || 'Unassigned').trim() || 'Unassigned';

    if (!title) {
      return res.status(400).json({
        success: false,
        message: 'Task title is required'
      });
    }

    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      });
    }

    if (!isMemberOrCreator(project, req.user.id)) {
      return res.status(403).json({
        success: false,
        message: 'Join this project to create tasks'
      });
    }

    project.tasks.push({
      title,
      assignee,
      status: 'todo',
      progress: 0,
      createdBy: req.user.id,
      createdAt: new Date(),
      updatedAt: new Date()
    });

    await project.save();

    res.status(201).json({
      success: true,
      message: 'Task created',
      tasks: project.tasks
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// @route   PUT /api/projects/:id/tasks/:taskId
// @desc    Move/update task status
// @access  Private (project members)
router.put('/:id/tasks/:taskId', protect, async (req, res) => {
  try {
    const status = String(req.body.status || '').trim();
    const allowedStatus = ['todo', 'inProgress', 'done'];

    if (!allowedStatus.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid task status'
      });
    }

    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      });
    }

    if (!isMemberOrCreator(project, req.user.id)) {
      return res.status(403).json({
        success: false,
        message: 'Join this project to update tasks'
      });
    }

    const task = project.tasks.id(req.params.taskId);
    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found'
      });
    }

    task.status = status;
    task.progress = status === 'done' ? 100 : status === 'inProgress' ? Math.max(task.progress || 0, 30) : 0;
    task.updatedAt = new Date();
    await project.save();

    res.json({
      success: true,
      message: 'Task updated',
      tasks: project.tasks
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// @route   DELETE /api/projects/:id
// @desc    Delete project
// @access  Private
router.delete('/:id', protect, async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      });
    }

    // Check if user is creator
    if (project.creatorId.toString() !== req.user.id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this project'
      });
    }

    await Project.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: 'Project deleted successfully'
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
