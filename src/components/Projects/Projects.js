import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Plus, Users, Github } from 'lucide-react';
import { io } from 'socket.io-client';
import { projectsAPI } from '../../services/api';

const isMongoObjectId = (value) => typeof value === 'string' && /^[a-fA-F0-9]{24}$/.test(value);

const defaultTaskBoard = () => ({
  todo: [
    { id: `todo-${Date.now()}-1`, title: 'Define milestones', assignee: 'Team', progress: 0 },
    { id: `todo-${Date.now()}-2`, title: 'Break down first sprint tasks', assignee: 'Team', progress: 0 }
  ],
  inProgress: [
    { id: `inprogress-${Date.now()}-1`, title: 'Set up repository structure', assignee: 'Team', progress: 50 }
  ],
  done: [
    { id: `done-${Date.now()}-1`, title: 'Project kickoff', assignee: 'Team', progress: 100 }
  ]
});

const mapTasksToBoard = (tasks = []) => {
  const board = { todo: [], inProgress: [], done: [] };
  tasks.forEach((task) => {
    const status = task.status || 'todo';
    const normalized = {
      id: task._id || task.id,
      title: task.title,
      assignee: task.assignee || 'Unassigned',
      progress: Number(task.progress || 0)
    };
    if (board[status]) {
      board[status].push(normalized);
    } else {
      board.todo.push(normalized);
    }
  });
  return board;
};

const buildSocketServerUrl = () => {
  const apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
  return apiUrl.replace(/\/api\/?$/, '');
};

const mergeMessagesById = (existing = [], incoming = []) => {
  const map = new Map();
  [...existing, ...incoming].forEach((msg) => {
    if (!msg?.id) return;
    map.set(msg.id, msg);
  });
  return Array.from(map.values()).sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
};

const mapChatMessages = (messages = []) => messages
  .filter(Boolean)
  .map((msg, index) => {
    const createdAt = msg.createdAt || new Date().toISOString();
    const fallbackId = `chat-${msg.userName || msg.user || 'unknown'}-${createdAt}-${index}`;
    return {
      id: msg._id || msg.id || fallbackId,
      user: msg.userName || msg.user || 'Unknown',
      message: msg.message,
      createdAt
    };
  });

const Projects = () => {
  const { currentUser, darkMode, isAuthenticated } = useAuth();
  const [filter, setFilter] = useState('All');
  const [joinedProjects, setJoinedProjects] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [showMyProjects, setShowMyProjects] = useState(false);
  const [selectedProject, setSelectedProject] = useState(null);
  const [showCollabModal, setShowCollabModal] = useState(false);
  const [showChatModal, setShowChatModal] = useState(false);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [projectChats, setProjectChats] = useState({});
  const [projectTasks, setProjectTasks] = useState({});
  const [repoLinkInput, setRepoLinkInput] = useState('');
  const [repoSaving, setRepoSaving] = useState(false);
  const [newProject, setNewProject] = useState({
    title: '',
    description: '',
    category: 'Web Development',
    requiredSkills: '',
    teamSize: 4,
    githubLink: ''
  });
  const [chatMessage, setChatMessage] = useState('');
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskAssignee, setNewTaskAssignee] = useState('');
  const [workspaceLoading, setWorkspaceLoading] = useState(false);
  const [workspaceError, setWorkspaceError] = useState('');
  const workspaceSyncRef = useRef(null);
  const socketRef = useRef(null);
  const selectedProjectIdRef = useRef(null);

  const categories = ['All', 'Web Development', 'AI/ML', 'IoT', 'Mobile Apps', 'Blockchain'];

  const normalizeProject = (project) => ({
    ...project,
    requiredSkills: Array.isArray(project?.requiredSkills) ? project.requiredSkills : [],
    members: Array.isArray(project?.members) ? project.members : []
  });

  const normalizeGitHubUrl = (rawUrl) => {
    const trimmed = String(rawUrl || '').trim();
    if (!trimmed) return '';
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    return `https://${trimmed}`;
  };

  const loadProjects = useCallback(async ({ silent = false } = {}) => {
    if (!silent) {
      setLoadingProjects(true);
    }
    try {
      const response = await projectsAPI.getAll();
      const fetchedProjects = response.data?.projects || [];
      setProjects(fetchedProjects.map(normalizeProject));
    } catch (error) {
      setProjects([]);
    } finally {
      if (!silent) {
        setLoadingProjects(false);
      }
    }
  }, []);

  useEffect(() => {
    loadProjects();

    const intervalId = setInterval(() => {
      if (!document.hidden) {
        loadProjects({ silent: true });
      }
    }, 7000);

    const onFocus = () => loadProjects({ silent: true });
    window.addEventListener('focus', onFocus);

    return () => {
      clearInterval(intervalId);
      window.removeEventListener('focus', onFocus);
    };

  }, [loadProjects]);

  useEffect(() => {
    if (!currentUser?._id) {
      setJoinedProjects([]);
      return;
    }

    const backendJoined = projects
      .filter((project) => (project.members || []).some((member) => {
        const memberId = typeof member === 'string' ? member : member?._id;
        return String(memberId || '') === String(currentUser._id || '');
      }))
      .map((project) => project._id);

    setJoinedProjects(backendJoined);
  }, [projects, currentUser?._id]);

  useEffect(() => {
    if (!isAuthenticated || !currentUser?._id) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      return;
    }

    const token = localStorage.getItem('token');
    if (!token) return;

    const socket = io(buildSocketServerUrl(), {
      transports: ['websocket']
    });

    socket.on('connect', () => {
      socket.emit('authenticate', { token });
      if (selectedProjectIdRef.current && isMongoObjectId(selectedProjectIdRef.current)) {
        socket.emit('join-project', { projectId: selectedProjectIdRef.current });
      }
    });

    socket.on('project-message', ({ projectId, chatMessage }) => {
      const mapped = mapChatMessages([chatMessage]);
      if (!mapped.length) return;
      setProjectChats((prev) => ({
        ...prev,
        [projectId]: mergeMessagesById(prev[projectId] || [], mapped)
      }));
    });

    socketRef.current = socket;

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [isAuthenticated, currentUser?._id]);

  useEffect(() => {
    if (!socketRef.current || !selectedProject?._id || !isMongoObjectId(selectedProject._id)) return;

    const projectId = selectedProject._id;
    selectedProjectIdRef.current = projectId;
    socketRef.current.emit('join-project', { projectId });

    return () => {
      if (socketRef.current) {
        socketRef.current.emit('leave-project', { projectId });
      }
      if (selectedProjectIdRef.current === projectId) {
        selectedProjectIdRef.current = null;
      }
    };
  }, [selectedProject?._id]);

  useEffect(() => {
    const workspaceVisible = showCollabModal || showChatModal || showTaskModal;
    if (!workspaceVisible || !selectedProject?._id || !isMongoObjectId(selectedProject._id)) {
      if (workspaceSyncRef.current) {
        clearInterval(workspaceSyncRef.current);
        workspaceSyncRef.current = null;
      }
      return;
    }

    workspaceSyncRef.current = setInterval(() => {
      projectsAPI.getWorkspace(selectedProject._id)
        .then((response) => {
          const workspace = response.data || {};
          setProjectChats((prev) => ({
            ...prev,
            [selectedProject._id]: mapChatMessages(workspace.chatMessages || [])
          }));
          setProjectTasks((prev) => ({
            ...prev,
            [selectedProject._id]: mapTasksToBoard(workspace.tasks || [])
          }));
        })
        .catch(() => {});
      }, 2000);

    return () => {
      if (workspaceSyncRef.current) {
        clearInterval(workspaceSyncRef.current);
        workspaceSyncRef.current = null;
      }
    };
  }, [showCollabModal, showChatModal, showTaskModal, selectedProject?._id]);

  useEffect(() => {
    if (!selectedProject?._id) return;
    const refreshed = projects.find((project) => project._id === selectedProject._id);
    if (refreshed) {
      setSelectedProject(refreshed);
    }
  }, [projects, selectedProject?._id]);

  const getMemberCount = (project) => project?.members?.length || 0;

  const isUserInProject = (project) => {
    const userId = currentUser?._id;
    if (!userId) return joinedProjects.includes(project._id);

    const fromBackendMembership = (project.members || []).some((member) => {
      const memberId = typeof member === 'string' ? member : member?._id;
      return String(memberId || '') === String(userId || '');
    });

    return fromBackendMembership || joinedProjects.includes(project._id);
  };

  const handleJoinTeam = async (project) => {
    if (isUserInProject(project)) {
      alert('You have already joined this project!');
      return;
    }

    if (getMemberCount(project) >= project.teamSize) {
      alert('This project team is full!');
      return;
    }

    if (!isAuthenticated) {
      alert('Please login to join project teams.');
      return;
    }

    try {
      if (!isMongoObjectId(project._id)) {
        alert('This project is not database-backed. Create or join a live project to enable persistence and sync.');
        return;
      }

      const response = await projectsAPI.join(project._id);
      const updatedProject = response.data?.project;

      if (updatedProject) {
        setProjects((prev) => prev.map((p) => (p._id === project._id ? normalizeProject(updatedProject) : p)));
      }

      setJoinedProjects((prev) => (prev.includes(project._id) ? prev : [...prev, project._id]));
      alert(`Successfully joined "${project.title}"!\n\nYou can now collaborate with the team.`);
    } catch (error) {
      alert(error?.response?.data?.message || error.message || 'Unable to join project right now.');
    }
  };

  const ensureWorkspaceSeedData = (project) => {
    const projectId = project?._id;
    if (!projectId) return;
    if (isMongoObjectId(projectId)) return;

    setProjectChats((prev) => {
      if (prev[projectId]) return prev;
      return {
        ...prev,
        [projectId]: [
          {
            id: `chat-${Date.now()}-1`,
            user: 'System',
            message: `Welcome to ${project.title} workspace. Use chat and task board to coordinate work.`,
            createdAt: new Date().toISOString()
          }
        ]
      };
    });

    setProjectTasks((prev) => {
      if (prev[projectId]) return prev;
      return {
        ...prev,
        [projectId]: defaultTaskBoard()
      };
    });
  };

  const loadWorkspaceData = async (projectId) => {
    if (!projectId) return;
    if (!isMongoObjectId(projectId)) {
      ensureWorkspaceSeedData({ _id: projectId, title: selectedProject?.title || 'Project' });
      setWorkspaceError('');
      return;
    }

    try {
      setWorkspaceLoading(true);
      setWorkspaceError('');
      const response = await projectsAPI.getWorkspace(projectId);
      const workspace = response.data || {};
      setProjectChats((prev) => ({
        ...prev,
        [projectId]: mapChatMessages(workspace.chatMessages || [])
      }));
      setProjectTasks((prev) => ({
        ...prev,
        [projectId]: mapTasksToBoard(workspace.tasks || [])
      }));
    } catch (error) {
      setWorkspaceError(error?.response?.data?.message || 'Unable to sync workspace right now.');
    } finally {
      setWorkspaceLoading(false);
    }
  };

  useEffect(() => {
    if (!showChatModal || !selectedProject?._id) return;
    loadWorkspaceData(selectedProject._id);
    // loadWorkspaceData is intentionally not a dependency to avoid resetting this effect each render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showChatModal, selectedProject?._id]);

  const openWorkspace = async (project) => {
    ensureWorkspaceSeedData(project);
    setSelectedProject(project);
    setRepoLinkInput(project?.githubLink || '');
    setShowCollabModal(true);
    await loadWorkspaceData(project._id);
  };

  const getProjectChatMessages = (projectId) => projectChats[projectId] || [];
  const getProjectTaskBoard = (projectId) => projectTasks[projectId] || defaultTaskBoard();

  const sendChatMessage = async () => {
    if (!selectedProject?._id || !chatMessage.trim()) return;
    const projectId = selectedProject._id;
    const content = chatMessage.trim();

    if (!isMongoObjectId(projectId)) {
      alert('Live sync is available only for database-backed projects.');
      return;
    }

    try {
      const response = await projectsAPI.sendMessage(projectId, content);
      setChatMessage('');
      const nextMessages = response.data?.chatMessages;
      if (Array.isArray(nextMessages)) {
        setProjectChats((prev) => ({
          ...prev,
          [projectId]: mapChatMessages(nextMessages)
        }));
      } else {
        await loadWorkspaceData(projectId);
      }
    } catch (error) {
      alert(error?.response?.data?.message || 'Unable to send message.');
    }
  };

  const moveTask = (projectId, taskId, fromColumn, toColumn) => {
    if (isMongoObjectId(projectId)) {
      projectsAPI.moveTask(projectId, taskId, toColumn)
        .then((response) => {
          const tasks = response.data?.tasks || [];
          setProjectTasks((prev) => ({
            ...prev,
            [projectId]: mapTasksToBoard(tasks)
          }));
        })
        .catch((error) => {
          alert(error?.response?.data?.message || 'Unable to move task.');
        });
      return;
    }

    setProjectTasks((prev) => {
      const board = prev[projectId] || defaultTaskBoard();
      const sourceList = board[fromColumn] || [];
      const task = sourceList.find((item) => item.id === taskId);
      if (!task) return prev;

      const updatedTask = {
        ...task,
        progress: toColumn === 'done' ? 100 : toColumn === 'inProgress' ? Math.max(task.progress || 0, 30) : 0
      };

      return {
        ...prev,
        [projectId]: {
          ...board,
          [fromColumn]: sourceList.filter((item) => item.id !== taskId),
          [toColumn]: [...(board[toColumn] || []), updatedTask]
        }
      };
    });
  };

  const addTaskToBoard = () => {
    if (!selectedProject?._id || !newTaskTitle.trim()) return;
    const projectId = selectedProject._id;

    if (isMongoObjectId(projectId)) {
      projectsAPI.addTask(projectId, {
        title: newTaskTitle.trim(),
        assignee: newTaskAssignee.trim() || 'Unassigned'
      }).then((response) => {
        const tasks = response.data?.tasks || [];
        setProjectTasks((prev) => ({
          ...prev,
          [projectId]: mapTasksToBoard(tasks)
        }));
        setNewTaskTitle('');
        setNewTaskAssignee('');
      }).catch((error) => {
        alert(error?.response?.data?.message || 'Unable to add task.');
      });
      return;
    }

    const task = {
      id: `task-${Date.now()}`,
      title: newTaskTitle.trim(),
      assignee: newTaskAssignee.trim() || 'Unassigned',
      progress: 0
    };

    setProjectTasks((prev) => {
      const board = prev[projectId] || defaultTaskBoard();
      return {
        ...prev,
        [projectId]: {
          ...board,
          todo: [...board.todo, task]
        }
      };
    });
    setNewTaskTitle('');
    setNewTaskAssignee('');
  };

  const openGitHubRepo = (url) => {
    const normalized = normalizeGitHubUrl(url);
    if (!normalized) {
      alert('GitHub repository not set yet. Add a repository URL below and save it.');
      return;
    }
    window.open(normalized, '_blank');
  };

  const handleSaveGitHubRepo = async () => {
    if (!selectedProject?._id) return;

    const normalizedLink = normalizeGitHubUrl(repoLinkInput);
    if (repoLinkInput.trim()) {
      try {
        const parsed = new URL(normalizedLink);
        if (!parsed.hostname.toLowerCase().includes('github.com')) {
          alert('Please enter a GitHub repository URL (github.com).');
          return;
        }
      } catch (_error) {
        alert('Please enter a valid GitHub repository URL.');
        return;
      }
    }

    const updateLocalProjectLink = (link) => {
      setProjects((prev) => prev.map((p) => (p._id === selectedProject._id ? { ...p, githubLink: link } : p)));
      setSelectedProject((prev) => (prev ? { ...prev, githubLink: link } : prev));
      setRepoLinkInput(link);
    };

    try {
      setRepoSaving(true);

      if (isMongoObjectId(selectedProject._id)) {
        const response = await projectsAPI.update(selectedProject._id, { githubLink: normalizedLink || '' });
        const updatedProject = normalizeProject(response.data?.project || { ...selectedProject, githubLink: normalizedLink || '' });
        setProjects((prev) => prev.map((p) => (p._id === selectedProject._id ? updatedProject : p)));
        setSelectedProject(updatedProject);
        setRepoLinkInput(updatedProject.githubLink || '');
      } else {
        updateLocalProjectLink(normalizedLink || '');
      }

      alert('GitHub repository link saved successfully.');
    } catch (error) {
      const message = error?.response?.data?.message || '';
      if (message.toLowerCase().includes('not authorized')) {
        alert('Only the project creator can update the GitHub repository link.');
      } else {
        alert(message || 'Unable to save repository link right now.');
      }
    } finally {
      setRepoSaving(false);
    }
  };

  const handleCreateProject = async () => {
    const title = newProject.title.trim();
    const description = newProject.description.trim();
    const skills = newProject.requiredSkills
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (!isAuthenticated) {
      alert('Please login to post a project.');
      return;
    }

    if (!title || !description || skills.length === 0) {
      alert('Please add title, description, and at least one required skill.');
      return;
    }

    try {
      const response = await projectsAPI.create({
        title,
        description,
        category: newProject.category,
        requiredSkills: skills,
        teamSize: Number(newProject.teamSize) || 4,
        githubLink: newProject.githubLink.trim() || undefined
      });

      const createdProject = normalizeProject(response.data?.project);
      setProjects((prev) => [createdProject, ...prev]);
      setJoinedProjects((prev) => (prev.includes(createdProject._id) ? prev : [...prev, createdProject._id]));
      setShowCreateModal(false);
      setNewProject({
        title: '',
        description: '',
        category: 'Web Development',
        requiredSkills: '',
        teamSize: 4,
        githubLink: ''
      });
      alert('Project posted successfully!');
    } catch (error) {
      const status = error?.response?.status;
      if (status === 401) {
        alert('Session expired or account not found. Please login again to create a project.');
        return;
      }
      alert(error?.response?.data?.message || 'Unable to create project right now.');
    }
  };

  const myProjects = projects.filter((p) => isUserInProject(p));
  
  const filteredProjects = showMyProjects 
    ? myProjects
    : (filter === 'All' ? projects : projects.filter(p => p.category === filter));

  return (
    <div className="space-y-6 fade-in">
      <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-xl shadow-lg p-6`}>
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold mb-2">
              {showMyProjects ? 'My Projects' : 'Project Collaboration Hub'}
            </h1>
            <p className={`${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
              Find teammates and build amazing projects
            </p>
          </div>
          <button className="btn-primary flex items-center space-x-2" onClick={() => setShowCreateModal(true)}>
            <Plus size={20} />
            <span>Post Project</span>
          </button>
        </div>
      </div>

      {/* Toggle between All Projects and My Projects */}
      <div className="flex items-center space-x-4 mb-4">
        <button
          onClick={() => setShowMyProjects(false)}
          className={`px-6 py-2 rounded-lg font-semibold transition ${
            !showMyProjects
              ? 'bg-purple-600 text-white'
              : darkMode ? 'bg-gray-700 hover:bg-gray-600' : 'bg-gray-200 hover:bg-gray-300'
          }`}
        >
          All Projects ({projects.length})
        </button>
        <button
          onClick={() => setShowMyProjects(true)}
          className={`px-6 py-2 rounded-lg font-semibold transition ${
            showMyProjects
              ? 'bg-purple-600 text-white'
              : darkMode ? 'bg-gray-700 hover:bg-gray-600' : 'bg-gray-200 hover:bg-gray-300'
          }`}
        >
          My Projects ({myProjects.length})
        </button>
      </div>

      {!showMyProjects && (
        <div className="flex space-x-2 overflow-x-auto pb-2">
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setFilter(cat)}
              className={`px-4 py-2 rounded-lg whitespace-nowrap transition ${
                filter === cat
                  ? 'bg-purple-600 text-white'
                  : darkMode ? 'bg-gray-700 hover:bg-gray-600' : 'bg-gray-200 hover:bg-gray-300'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-6">
        {loadingProjects && (
          <div className="md:col-span-2 text-center text-sm text-gray-500 py-8">
            Loading projects...
          </div>
        )}
        {!loadingProjects && filteredProjects.length === 0 && (
          <div className="md:col-span-2 text-center text-sm text-gray-500 py-8">
            No projects found.
          </div>
        )}
        {filteredProjects.map(project => (
          <div key={project._id} className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-xl shadow-lg p-6`}>
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="text-xl font-bold mb-2">{project.title}</h3>
                <span className="px-3 py-1 bg-blue-100 text-blue-800 text-xs rounded-full">
                  {project.category}
                </span>
              </div>
              <span className={`px-3 py-1 text-xs rounded-full ${
                project.status === 'Looking for members' 
                  ? 'bg-green-100 text-green-800' 
                  : 'bg-yellow-100 text-yellow-800'
              }`}>
                {project.status}
              </span>
            </div>

            <p className={`text-sm ${darkMode ? 'text-gray-300' : 'text-gray-600'} mb-4`}>
              {project.description}
            </p>

            <div className="mb-4">
              <p className="text-sm font-semibold mb-2">Required Skills:</p>
              <div className="flex flex-wrap gap-2">
                {project.requiredSkills.map((skill, i) => (
                  <span key={i} className={`px-2 py-1 text-xs rounded ${darkMode ? 'bg-gray-700' : 'bg-gray-200'}`}>
                    {skill}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2 text-sm">
                <Users size={16} />
                <span>{getMemberCount(project)}/{project.teamSize} members</span>
              </div>
              <div className="flex space-x-2">
                {project.githubLink && (
                  <button 
                    onClick={() => openGitHubRepo(project.githubLink)}
                    className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
                  >
                    <Github size={20} />
                  </button>
                )}
                {isUserInProject(project) ? (
                  <button 
                    onClick={() => openWorkspace(project)}
                    className="btn-primary text-sm"
                  >
                    Open Workspace
                  </button>
                ) : (
                  <button 
                    onClick={() => handleJoinTeam(project)}
                    className="btn-primary text-sm"
                  >
                    Join Team
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-xl shadow-2xl max-w-2xl w-full`}>
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-2xl font-bold">Post New Project</h2>
                <button onClick={() => setShowCreateModal(false)} className="text-2xl text-gray-500">×</button>
              </div>

              <div className="space-y-3">
                <input
                  type="text"
                  value={newProject.title}
                  onChange={(e) => setNewProject((prev) => ({ ...prev, title: e.target.value }))}
                  placeholder="Project title"
                  className={`w-full px-4 py-2 border rounded-lg ${darkMode ? 'bg-gray-700 border-gray-600' : 'border-gray-300'}`}
                />
                <textarea
                  value={newProject.description}
                  onChange={(e) => setNewProject((prev) => ({ ...prev, description: e.target.value }))}
                  placeholder="Project description"
                  rows={4}
                  className={`w-full px-4 py-2 border rounded-lg ${darkMode ? 'bg-gray-700 border-gray-600' : 'border-gray-300'}`}
                />
                <div className="grid grid-cols-2 gap-3">
                  <select
                    value={newProject.category}
                    onChange={(e) => setNewProject((prev) => ({ ...prev, category: e.target.value }))}
                    className={`px-4 py-2 border rounded-lg ${darkMode ? 'bg-gray-700 border-gray-600' : 'border-gray-300'}`}
                  >
                    {categories.filter((c) => c !== 'All').map((category) => (
                      <option key={category} value={category}>{category}</option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={2}
                    max={12}
                    value={newProject.teamSize}
                    onChange={(e) => setNewProject((prev) => ({ ...prev, teamSize: e.target.value }))}
                    placeholder="Team size"
                    className={`px-4 py-2 border rounded-lg ${darkMode ? 'bg-gray-700 border-gray-600' : 'border-gray-300'}`}
                  />
                </div>
                <input
                  type="text"
                  value={newProject.requiredSkills}
                  onChange={(e) => setNewProject((prev) => ({ ...prev, requiredSkills: e.target.value }))}
                  placeholder="Required skills (comma separated)"
                  className={`w-full px-4 py-2 border rounded-lg ${darkMode ? 'bg-gray-700 border-gray-600' : 'border-gray-300'}`}
                />
                <input
                  type="url"
                  value={newProject.githubLink}
                  onChange={(e) => setNewProject((prev) => ({ ...prev, githubLink: e.target.value }))}
                  placeholder="GitHub repository URL (optional)"
                  className={`w-full px-4 py-2 border rounded-lg ${darkMode ? 'bg-gray-700 border-gray-600' : 'border-gray-300'}`}
                />
              </div>

              <div className="mt-6 flex space-x-3">
                <button onClick={handleCreateProject} className="flex-1 btn-primary">Create Project</button>
                <button onClick={() => setShowCreateModal(false)} className="flex-1 btn-secondary">Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Collaboration Workspace Modal */}
      {showCollabModal && selectedProject && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto`}>
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-2xl font-bold">{selectedProject.title}</h2>
                  <p className="text-sm text-gray-500">{selectedProject.category}</p>
                </div>
                <button 
                  onClick={() => setShowCollabModal(false)}
                  className="text-gray-500 hover:text-gray-700 text-2xl"
                >
                  ×
                </button>
              </div>

              {/* Team Members */}
              <div className="mb-6">
                <h3 className="font-bold text-lg mb-3">Team Members ({getMemberCount(selectedProject)}/{selectedProject.teamSize})</h3>
                <div className="flex flex-wrap gap-2">
                  {selectedProject.members.map((memberId, i) => {
                    const user = typeof memberId === 'string'
                      ? { name: `Member ${i + 1}`, branch: '' }
                      : (memberId || { name: `Member ${i + 1}`, branch: '' });
                    return (
                      <div key={i} className="flex items-center space-x-2 bg-purple-100 dark:bg-purple-900 px-3 py-2 rounded-lg">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 flex items-center justify-center text-white text-sm font-bold">
                          {user.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <span className="text-sm font-medium">{user.name}</span>
                          {user.branch ? <span className="text-xs text-gray-500 ml-1">({user.branch})</span> : null}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {workspaceLoading && (
                <div className="mb-4 text-sm text-gray-500">Syncing workspace data...</div>
              )}

              {/* Quick Actions */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
                <button 
                  onClick={() => setShowChatModal(true)}
                  className="p-4 border-2 border-purple-600 rounded-lg hover:bg-purple-50 dark:hover:bg-purple-900 transition"
                >
                  <div className="text-2xl mb-2">💬</div>
                  <div className="text-sm font-semibold">Team Chat</div>
                </button>
                <button 
                  onClick={() => setShowTaskModal(true)}
                  className="p-4 border-2 border-blue-600 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900 transition"
                >
                  <div className="text-2xl mb-2">📋</div>
                  <div className="text-sm font-semibold">Task Board</div>
                </button>
                <button 
                  onClick={() => {
                    openGitHubRepo(selectedProject.githubLink);
                  }}
                  className="p-4 border-2 border-green-600 rounded-lg hover:bg-green-50 dark:hover:bg-green-900 transition"
                >
                  <div className="text-2xl mb-2">📁</div>
                  <div className="text-sm font-semibold">GitHub Repo</div>
                </button>
                <button 
                  onClick={() => alert(`Starting video call for ${selectedProject.title}...\n\n📹 Video call link:\nhttps://meet.example.com/${selectedProject._id}\n\nShare this link with your team!`)}
                  className="p-4 border-2 border-orange-600 rounded-lg hover:bg-orange-50 dark:hover:bg-orange-900 transition"
                >
                  <div className="text-2xl mb-2">📹</div>
                  <div className="text-sm font-semibold">Video Call</div>
                </button>
              </div>

              <div className={`mb-6 p-4 rounded-lg ${darkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
                <h3 className="font-bold text-lg mb-2">GitHub Repository</h3>
                <p className="text-sm text-gray-500 mb-3">Set or update the shared repository link for this project workspace.</p>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
                  <input
                    type="url"
                    value={repoLinkInput}
                    onChange={(e) => setRepoLinkInput(e.target.value)}
                    placeholder="https://github.com/owner/repo"
                    className={`md:col-span-3 px-4 py-2 border rounded-lg ${darkMode ? 'bg-gray-800 border-gray-600' : 'bg-white border-gray-300'}`}
                  />
                  <button onClick={handleSaveGitHubRepo} disabled={repoSaving} className="btn-primary">
                    {repoSaving ? 'Saving...' : 'Save Link'}
                  </button>
                </div>
              </div>

              {/* Recent Activity */}
              <div className="mb-6">
                <h3 className="font-bold text-lg mb-3">Recent Activity</h3>
                <div className="space-y-3">
                  <div className={`p-3 rounded-lg ${darkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
                    <div className="flex items-start space-x-3">
                      <div className="text-2xl">✅</div>
                      <div className="flex-1">
                        <p className="text-sm font-medium">Task completed: Setup project structure</p>
                        <p className="text-xs text-gray-500">2 hours ago</p>
                      </div>
                    </div>
                  </div>
                  <div className={`p-3 rounded-lg ${darkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
                    <div className="flex items-start space-x-3">
                      <div className="text-2xl">💬</div>
                      <div className="flex-1">
                        <p className="text-sm font-medium">New message in team chat</p>
                        <p className="text-xs text-gray-500">5 hours ago</p>
                      </div>
                    </div>
                  </div>
                  <div className={`p-3 rounded-lg ${darkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
                    <div className="flex items-start space-x-3">
                      <div className="text-2xl">🔄</div>
                      <div className="flex-1">
                        <p className="text-sm font-medium">Code pushed to GitHub</p>
                        <p className="text-xs text-gray-500">1 day ago</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Project Resources */}
              <div>
                <h3 className="font-bold text-lg mb-3">Project Resources</h3>
                <div className="grid grid-cols-2 gap-3">
                  <div className={`p-4 rounded-lg ${darkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
                    <div className="text-xl mb-2">📄</div>
                    <p className="text-sm font-semibold">Documentation</p>
                    <p className="text-xs text-gray-500">README.md, Wiki</p>
                  </div>
                  <div className={`p-4 rounded-lg ${darkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
                    <div className="text-xl mb-2">🎨</div>
                    <p className="text-sm font-semibold">Design Files</p>
                    <p className="text-xs text-gray-500">Figma, Mockups</p>
                  </div>
                </div>
              </div>

              <div className="mt-6 flex space-x-3">
                <button 
                  onClick={() => setShowChatModal(true)}
                  className="flex-1 btn-primary"
                >
                  Start Collaborating
                </button>
                <button 
                  onClick={() => setShowCollabModal(false)}
                  className="flex-1 btn-secondary"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Team Chat Modal */}
      {showChatModal && selectedProject && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-xl shadow-2xl max-w-2xl w-full h-[600px] flex flex-col`}>
            <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
              <h2 className="text-xl font-bold">💬 Team Chat - {selectedProject.title}</h2>
              <button 
                onClick={() => setShowChatModal(false)}
                className="text-gray-500 hover:text-gray-700 text-2xl"
              >
                ×
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {workspaceError && (
                <div className="text-sm text-amber-600">{workspaceError}</div>
              )}
              {getProjectChatMessages(selectedProject._id).map((msg) => (
                <div key={msg.id} className={`flex ${msg.user === currentUser?.name ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[70%] ${msg.user === currentUser?.name ? 'bg-purple-600 text-white' : darkMode ? 'bg-gray-700' : 'bg-gray-100'} rounded-lg p-3`}>
                    <p className="text-xs font-semibold mb-1">{msg.user}</p>
                    <p className="text-sm">{msg.message}</p>
                    <p className="text-xs opacity-70 mt-1">{new Date(msg.createdAt).toLocaleString()}</p>
                  </div>
                </div>
              ))}
            </div>
            
            <div className="p-4 border-t border-gray-200 dark:border-gray-700">
              <div className="flex space-x-2">
                <input
                  type="text"
                  value={chatMessage}
                  onChange={(e) => setChatMessage(e.target.value)}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter') {
                      sendChatMessage();
                    }
                  }}
                  placeholder="Type your message..."
                  className={`flex-1 px-4 py-2 border rounded-lg ${darkMode ? 'bg-gray-700 border-gray-600' : 'border-gray-300'}`}
                />
                <button
                  onClick={sendChatMessage}
                  className="btn-primary px-6"
                >
                  Send
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Task Board Modal */}
      {showTaskModal && selectedProject && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto`}>
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold">📋 Task Board - {selectedProject.title}</h2>
                <button 
                  onClick={() => setShowTaskModal(false)}
                  className="text-gray-500 hover:text-gray-700 text-2xl"
                >
                  ×
                </button>
              </div>

              <div className="grid md:grid-cols-3 gap-4">
                {(() => {
                  const board = getProjectTaskBoard(selectedProject._id);
                  return (
                    <>
                      <div>
                        <h3 className="font-bold text-lg mb-3 text-red-600">📝 To Do</h3>
                        <div className="space-y-2">
                          {board.todo.map((task) => (
                            <div key={task.id} className={`p-3 rounded-lg ${darkMode ? 'bg-gray-700' : 'bg-gray-50'} border-l-4 border-red-500`}>
                              <p className="font-medium text-sm">{task.title}</p>
                              <p className="text-xs text-gray-500 mt-1">Assigned to: {task.assignee}</p>
                              <button onClick={() => moveTask(selectedProject._id, task.id, 'todo', 'inProgress')} className="text-xs text-blue-600 mt-2">
                                Move to In Progress
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div>
                        <h3 className="font-bold text-lg mb-3 text-yellow-600">⏳ In Progress</h3>
                        <div className="space-y-2">
                          {board.inProgress.map((task) => (
                            <div key={task.id} className={`p-3 rounded-lg ${darkMode ? 'bg-gray-700' : 'bg-gray-50'} border-l-4 border-yellow-500`}>
                              <p className="font-medium text-sm">{task.title}</p>
                              <p className="text-xs text-gray-500 mt-1">Assigned to: {task.assignee}</p>
                              <div className="mt-2 bg-gray-200 dark:bg-gray-600 rounded-full h-2">
                                <div className="bg-yellow-500 h-2 rounded-full" style={{ width: `${task.progress || 40}%` }}></div>
                              </div>
                              <button onClick={() => moveTask(selectedProject._id, task.id, 'inProgress', 'done')} className="text-xs text-green-600 mt-2">
                                Mark Done
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div>
                        <h3 className="font-bold text-lg mb-3 text-green-600">✅ Done</h3>
                        <div className="space-y-2">
                          {board.done.map((task) => (
                            <div key={task.id} className={`p-3 rounded-lg ${darkMode ? 'bg-gray-700' : 'bg-gray-50'} border-l-4 border-green-500`}>
                              <p className="font-medium text-sm">{task.title}</p>
                              <p className="text-xs text-gray-500 mt-1">Completed by: {task.assignee}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    </>
                  );
                })()}
              </div>

              <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-3">
                <input
                  type="text"
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  placeholder="Task title"
                  className={`px-4 py-2 border rounded-lg ${darkMode ? 'bg-gray-700 border-gray-600' : 'border-gray-300'}`}
                />
                <input
                  type="text"
                  value={newTaskAssignee}
                  onChange={(e) => setNewTaskAssignee(e.target.value)}
                  placeholder="Assignee"
                  className={`px-4 py-2 border rounded-lg ${darkMode ? 'bg-gray-700 border-gray-600' : 'border-gray-300'}`}
                />
                <button onClick={addTaskToBoard} className="btn-primary w-full">
                  + Add New Task
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Projects;
