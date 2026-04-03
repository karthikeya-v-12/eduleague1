import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { MessageSquare, ThumbsUp, MessageCircle, Plus, Search, TrendingUp, Clock } from 'lucide-react';
import { forumsAPI } from '../../services/api';

const defaultCategories = ['All', 'DSA', 'Web Development', 'Competitive Programming', 'Career', 'Projects', 'Interview Prep', 'General'];

const fallbackThreads = [
  {
    _id: 'local-1',
    title: 'Welcome to forums',
    category: 'General',
    author: { name: 'System' },
    likes: 0,
    replies: 0,
    views: 0,
    content: 'Forums API is not reachable. You can still browse this fallback card while backend starts.',
    lastActivityAt: new Date().toISOString(),
    createdAt: new Date().toISOString(),
    isPinned: true
  }
];

const formatRelativeTime = (dateString) => {
  if (!dateString) return 'just now';
  const diffMs = Date.now() - new Date(dateString).getTime();
  if (Number.isNaN(diffMs) || diffMs < 0) return 'just now';

  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;

  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} hour${hours > 1 ? 's' : ''} ago`;

  const days = Math.floor(hours / 24);
  return `${days} day${days > 1 ? 's' : ''} ago`;
};

const Forums = () => {
  const { currentUser, darkMode } = useAuth();
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('recent');
  const [showNewThreadModal, setShowNewThreadModal] = useState(false);
  const [showThreadDetail, setShowThreadDetail] = useState(null);
  const [newThread, setNewThread] = useState({ title: '', category: 'DSA', content: '' });
  const [newReply, setNewReply] = useState('');

  const [threads, setThreads] = useState([]);
  const [stats, setStats] = useState(null);
  const [categories, setCategories] = useState(defaultCategories);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const loadThreads = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await forumsAPI.getAll({
        category: selectedCategory,
        search: searchTerm,
        sort: sortBy
      });

      const data = response.data || {};
      setThreads(Array.isArray(data.threads) ? data.threads : []);
      setStats(data.stats || null);
      setCategories(Array.isArray(data.categories) && data.categories.length ? data.categories : defaultCategories);
    } catch (_) {
      setThreads(fallbackThreads);
      setStats({ totalThreads: 1, uniqueAuthors: 1, totalReplies: 0, activeThisWeek: 1 });
      setCategories(defaultCategories);
      setError('Forums backend is not reachable. Showing fallback view.');
    } finally {
      setLoading(false);
    }
  }, [selectedCategory, searchTerm, sortBy]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadThreads();
    }, 250);
    return () => clearTimeout(timer);
  }, [loadThreads]);

  useEffect(() => {
    const intervalId = setInterval(() => {
      if (!document.hidden) {
        loadThreads();
      }
    }, 5000);

    const onFocus = () => loadThreads();
    window.addEventListener('focus', onFocus);

    return () => {
      clearInterval(intervalId);
      window.removeEventListener('focus', onFocus);
    };
  }, [loadThreads]);

  const filteredThreads = useMemo(() => threads, [threads]);

  const handleCreateThread = async () => {
    if (!newThread.title.trim() || !newThread.content.trim()) return;

    if (!currentUser) {
      alert('Please login to create a thread.');
      return;
    }

    setBusy(true);
    try {
      await forumsAPI.createThread({
        title: newThread.title,
        category: newThread.category,
        content: newThread.content
      });
      setShowNewThreadModal(false);
      setNewThread({ title: '', category: 'DSA', content: '' });
      await loadThreads();
    } catch (e) {
      alert(e.response?.data?.message || 'Failed to create thread');
    } finally {
      setBusy(false);
    }
  };

  const fetchThreadDetail = useCallback(async (threadId, fallbackThread = null) => {
    try {
      const response = await forumsAPI.getById(threadId);
      const thread = response.data?.thread || fallbackThread;
      if (thread) {
        setShowThreadDetail(thread);
      }
    } catch (_) {
      if (fallbackThread) {
        setShowThreadDetail({
          ...fallbackThread,
          content: fallbackThread.content || 'Unable to load full thread content right now.',
          replies: []
        });
      }
    }
  }, []);

  const openThread = async (thread) => {
    setShowThreadDetail(thread);
    await fetchThreadDetail(thread._id, thread);
  };

  useEffect(() => {
    if (!showThreadDetail?._id) return;

    const intervalId = setInterval(() => {
      if (!document.hidden) {
        fetchThreadDetail(showThreadDetail._id, showThreadDetail);
      }
    }, 4000);

    return () => clearInterval(intervalId);
  }, [showThreadDetail, fetchThreadDetail]);

  const handleReply = async () => {
    if (!showThreadDetail?._id || !newReply.trim()) return;

    if (!currentUser) {
      alert('Please login to reply.');
      return;
    }

    setBusy(true);
    try {
      const response = await forumsAPI.createReply(showThreadDetail._id, { content: newReply });
      setShowThreadDetail(response.data?.thread || showThreadDetail);
      setNewReply('');
      await loadThreads();
    } catch (e) {
      alert(e.response?.data?.message || 'Failed to post reply');
    } finally {
      setBusy(false);
    }
  };

  const totalThreads = stats?.totalThreads ?? filteredThreads.length;
  const totalReplies = stats?.totalReplies ?? filteredThreads.reduce((sum, t) => sum + Number(t.replies || 0), 0);
  const activeUsers = stats?.uniqueAuthors ?? new Set(filteredThreads.map((t) => t.author?.name || 'anon')).size;
  const thisWeek = stats?.activeThisWeek ?? filteredThreads.length;

  return (
    <div className="space-y-6 fade-in">
      <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-xl shadow-lg p-6`}>
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold mb-2">Discussion Forums</h1>
            <p className={`${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
              Connect, discuss, and learn with the community
            </p>
            {error && <p className="text-sm text-amber-600 mt-1">{error}</p>}
          </div>
          <button
            onClick={() => setShowNewThreadModal(true)}
            className="btn-primary flex items-center space-x-2"
          >
            <Plus size={20} />
            <span>New Thread</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Threads', value: totalThreads, icon: MessageSquare },
          { label: 'Active Users', value: activeUsers, icon: TrendingUp },
          { label: 'Total Replies', value: totalReplies, icon: MessageCircle },
          { label: 'This Week', value: thisWeek, icon: Clock }
        ].map((stat, i) => {
          const Icon = stat.icon;
          return (
            <div key={i} className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-lg shadow p-4`}>
              <Icon className="text-purple-600 mb-2" size={24} />
              <p className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'} mb-1`}>
                {stat.label}
              </p>
              <p className="text-2xl font-bold">{stat.value}</p>
            </div>
          );
        })}
      </div>

      <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-xl shadow-lg p-6`}>
        <div className="grid md:grid-cols-3 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Search threads..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className={`w-full pl-10 pr-4 py-2 border rounded-lg ${
                darkMode ? 'bg-gray-700 border-gray-600' : 'border-gray-300'
              }`}
            />
          </div>

          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className={`px-4 py-2 border rounded-lg ${
              darkMode ? 'bg-gray-700 border-gray-600' : 'border-gray-300'
            }`}
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className={`px-4 py-2 border rounded-lg ${
              darkMode ? 'bg-gray-700 border-gray-600' : 'border-gray-300'
            }`}
          >
            <option value="recent">Most Recent</option>
            <option value="popular">Most Popular</option>
            <option value="replies">Most Replies</option>
          </select>
        </div>
      </div>

      <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-xl shadow-lg overflow-hidden`}>
        {loading ? (
          <div className="p-8 text-center text-gray-500">Loading threads...</div>
        ) : filteredThreads.length === 0 ? (
          <div className="p-8 text-center text-gray-500">No threads yet. Start the first discussion.</div>
        ) : (
          <div className="divide-y divide-gray-200 dark:divide-gray-700">
            {filteredThreads.map((thread) => (
              <div
                key={thread._id}
                onClick={() => openThread(thread)}
                className={`p-6 hover:bg-gray-50 dark:hover:bg-gray-700 transition cursor-pointer ${
                  thread.isPinned ? 'bg-purple-50 dark:bg-purple-900 dark:bg-opacity-20' : ''
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-2">
                      {thread.isPinned && (
                        <span className="px-2 py-1 bg-purple-600 text-white text-xs rounded-full">Pinned</span>
                      )}
                      <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full">{thread.category}</span>
                    </div>

                    <h3 className="text-lg font-bold mb-2 hover:text-purple-600">{thread.title}</h3>

                    <div className="flex items-center space-x-4 text-sm text-gray-500">
                      <span>by <span className="font-semibold">{thread.author?.name || 'Anonymous'}</span></span>
                      <span>•</span>
                      <span>{formatRelativeTime(thread.lastActivityAt)}</span>
                    </div>
                  </div>

                  <div className="flex items-center space-x-6 ml-4">
                    <div className="text-center">
                      <div className="flex items-center space-x-1 text-gray-600 dark:text-gray-400">
                        <ThumbsUp size={16} />
                        <span className="font-semibold">{thread.likes || 0}</span>
                      </div>
                      <p className="text-xs text-gray-500">likes</p>
                    </div>

                    <div className="text-center">
                      <div className="flex items-center space-x-1 text-gray-600 dark:text-gray-400">
                        <MessageCircle size={16} />
                        <span className="font-semibold">{thread.replies || 0}</span>
                      </div>
                      <p className="text-xs text-gray-500">replies</p>
                    </div>

                    <div className="text-center">
                      <p className="font-semibold text-gray-600 dark:text-gray-400">{thread.views || 0}</p>
                      <p className="text-xs text-gray-500">views</p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showNewThreadModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-xl shadow-2xl max-w-2xl w-full p-6`}>
            <h2 className="text-2xl font-bold mb-4">Create New Thread</h2>
            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-sm font-medium mb-2">Title</label>
                <input
                  type="text"
                  value={newThread.title}
                  onChange={(e) => setNewThread({ ...newThread, title: e.target.value })}
                  placeholder="What is your question or topic?"
                  className={`w-full px-4 py-2 border rounded-lg ${darkMode ? 'bg-gray-700 border-gray-600' : 'border-gray-300'}`}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Category</label>
                <select
                  value={newThread.category}
                  onChange={(e) => setNewThread({ ...newThread, category: e.target.value })}
                  className={`w-full px-4 py-2 border rounded-lg ${darkMode ? 'bg-gray-700 border-gray-600' : 'border-gray-300'}`}
                >
                  {categories.filter((c) => c !== 'All').map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Content</label>
                <textarea
                  value={newThread.content}
                  onChange={(e) => setNewThread({ ...newThread, content: e.target.value })}
                  rows="6"
                  placeholder="Start the discussion..."
                  className={`w-full px-4 py-2 border rounded-lg ${darkMode ? 'bg-gray-700 border-gray-600' : 'border-gray-300'}`}
                />
              </div>
            </div>
            <div className="flex space-x-3">
              <button onClick={handleCreateThread} disabled={busy} className="flex-1 btn-primary">
                {busy ? 'Posting...' : 'Post Thread'}
              </button>
              <button onClick={() => setShowNewThreadModal(false)} className="flex-1 btn-secondary">Cancel</button>
            </div>
          </div>
        </div>
      )}

      {showThreadDetail && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto p-6`}>
            <div className="mb-4">
              <div className="flex items-center space-x-2 mb-3">
                <span className="px-3 py-1 bg-blue-100 text-blue-800 text-xs rounded-full">{showThreadDetail.category}</span>
              </div>
              <h2 className="text-2xl font-bold mb-2">{showThreadDetail.title}</h2>
              <div className="flex items-center space-x-4 text-sm text-gray-500">
                <span>by <span className="font-semibold">{showThreadDetail.author?.name || 'Anonymous'}</span></span>
                <span>•</span>
                <span>{formatRelativeTime(showThreadDetail.lastActivityAt || showThreadDetail.createdAt)}</span>
              </div>
            </div>

            <div className={`p-4 rounded-lg ${darkMode ? 'bg-gray-700' : 'bg-gray-50'} mb-6`}>
              <p>{showThreadDetail.content || 'No content available.'}</p>
            </div>

            <div className="mb-6">
              <h3 className="font-bold text-lg mb-3">{(showThreadDetail.replies || []).length} Replies</h3>
              <div className="space-y-3">
                {(showThreadDetail.replies || []).map((reply) => (
                  <div key={reply._id} className={`p-4 rounded-lg ${darkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
                    <div className="flex items-center space-x-2 mb-2">
                      <span className="font-semibold">{reply.author?.name || 'Anonymous'}</span>
                      <span className="text-xs text-gray-500">• {formatRelativeTime(reply.createdAt)}</span>
                    </div>
                    <p className="text-sm">{reply.content}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="mb-4">
              <textarea
                rows="3"
                value={newReply}
                onChange={(e) => setNewReply(e.target.value)}
                placeholder="Write your reply..."
                className={`w-full px-4 py-2 border rounded-lg ${darkMode ? 'bg-gray-700 border-gray-600' : 'border-gray-300'}`}
              />
            </div>

            <div className="flex space-x-3">
              <button onClick={handleReply} disabled={busy} className="flex-1 btn-primary">
                {busy ? 'Posting...' : 'Post Reply'}
              </button>
              <button onClick={() => setShowThreadDetail(null)} className="flex-1 btn-secondary">Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Forums;
