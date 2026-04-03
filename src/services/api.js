import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

// Create axios instance
const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Add token to requests
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('refreshToken');
      localStorage.removeItem('eduLeagueUser');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  login: (email, password) => api.post('/auth/login', { email, password }),
  register: (userData) => api.post('/auth/register', userData),
  googleLogin: (idToken) => api.post('/auth/google', { idToken }),
  getProfile: () => api.get('/auth/me'),
  updateProfile: (id, data) => api.put(`/users/${id}`, data)
};

// Problems API
export const problemsAPI = {
  getAll: (filters) => api.get('/problems', { params: filters }),
  getById: (id) => api.get(`/problems/${id}`),
  submit: (problemId, payload) => api.post('/submissions', { problemId, ...payload }),
  getSubmissions: (userId) => api.get(`/submissions/user/${userId}`)
};

export const submissionsAPI = {
  run: (problemId, code, language, extra = {}) => api.post('/submissions/run', { problemId, code, language, ...extra }),
  submit: (problemId, code, language, extra = {}) => api.post('/submissions', { problemId, code, language, ...extra }),
  getByUser: (userId) => api.get(`/submissions/user/${userId}`),
  getByProblem: (problemId) => api.get(`/submissions/problem/${problemId}`)
};

// Placements API
export const placementsAPI = {
  getAll: () => api.get('/placements'),
  getById: (id) => api.get(`/placements/${id}`)
};

export const roomsAPI = {
  getAll: () => api.get('/rooms'),
  create: (payload) => api.post('/rooms', payload),
  join: (id) => api.post(`/rooms/${id}/join`),
  getById: (id) => api.get(`/rooms/${id}`),
  sendMessage: (id, message) => api.post(`/rooms/${id}/messages`, { message }),
  updateCode: (id, payload) => api.put(`/rooms/${id}/code`, payload)
};

// Projects API
export const projectsAPI = {
  getAll: () => api.get('/projects'),
  getById: (id) => api.get(`/projects/${id}`),
  create: (data) => api.post('/projects', data),
  join: (id) => api.post(`/projects/${id}/join`),
  update: (id, data) => api.put(`/projects/${id}`, data),
  getWorkspace: (id) => api.get(`/projects/${id}/workspace`),
  sendMessage: (id, message) => api.post(`/projects/${id}/messages`, { message }),
  addTask: (id, payload) => api.post(`/projects/${id}/tasks`, payload),
  moveTask: (id, taskId, status) => api.put(`/projects/${id}/tasks/${taskId}`, { status })
};

// Quizzes API
export const quizzesAPI = {
  getAll: () => api.get('/quizzes'),
  getById: (id) => api.get(`/quizzes/${id}`),
  submit: (id, answers) => api.post(`/quizzes/${id}/submit`, { answers })
};

// Notifications API
export const notificationsAPI = {
  getAll: () => api.get('/notifications'),
  markAsRead: (id) => api.put(`/notifications/${id}/read`),
  markAllAsRead: () => api.put('/notifications/read-all'),
  deleteOne: (id) => api.delete(`/notifications/${id}`)
};

export const codingProfilesAPI = {
  fetchStats: (handles) => api.post('/coding-profiles/fetch', handles)
};

export const usersAPI = {
  getLeaderboard: (params = {}) => api.get('/users/leaderboard/all', { params }),
  getById: (id) => api.get(`/users/${id}`),
  updateById: (id, data) => api.put(`/users/${id}`, data)
};

export const forumsAPI = {
  getAll: (params = {}) => api.get('/forums', { params }),
  getById: (id) => api.get(`/forums/${id}`),
  createThread: (payload) => api.post('/forums', payload),
  createReply: (threadId, payload) => api.post(`/forums/${threadId}/replies`, payload)
};

export const interviewQuestionsAPI = {
  getAll: (params = {}) => api.get('/interview-questions', { params })
};

export default api;
