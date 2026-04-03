import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ArrowLeft, Send, Users, Code2, MessageSquare } from 'lucide-react';
import Editor from '@monaco-editor/react';
import { roomsAPI } from '../../services/api';

const RoomDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { currentUser, darkMode, isAuthenticated } = useAuth();

  const [room, setRoom] = useState(null);
  const [loadingRoom, setLoadingRoom] = useState(true);
  const [roomError, setRoomError] = useState('');

  const [code, setCode] = useState('// Collaborative code editor\n\n');
  const [language, setLanguage] = useState('javascript');
  const [savingCode, setSavingCode] = useState(false);

  const [message, setMessage] = useState('');
  const [sendingMessage, setSendingMessage] = useState(false);
  const [messages, setMessages] = useState([]);

  const messagesEndRef = useRef(null);
  const codeDebounceRef = useRef(null);

  const loadRoom = useCallback(async ({ silent = false } = {}) => {
    if (!id) return;

    if (!silent) {
      setLoadingRoom(true);
    }

    try {
      const response = await roomsAPI.getById(id);
      const fetchedRoom = response.data?.room || null;
      setRoom(fetchedRoom);
      setRoomError('');

      if (fetchedRoom) {
        setCode(fetchedRoom.sharedCode || '// Collaborative code editor\n\n');
        setLanguage(fetchedRoom.language || 'javascript');
        const mappedMessages = (fetchedRoom.messages || []).map((msg, index) => ({
          id: msg._id || `${msg.userId?._id || msg.userId}-${msg.timestamp || index}`,
          userId: msg.userId?._id || msg.userId,
          userName: msg.userId?.name || 'Unknown',
          message: msg.message,
          timestamp: msg.timestamp || msg.createdAt || new Date().toISOString()
        }));
        setMessages(mappedMessages);
      }
    } catch (error) {
      setRoom(null);
      setRoomError(error?.response?.data?.message || 'Unable to load room details.');
    } finally {
      if (!silent) {
        setLoadingRoom(false);
      }
    }
  }, [id]);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    loadRoom();

    const intervalId = setInterval(() => {
      if (!document.hidden) {
        loadRoom({ silent: true });
      }
    }, 4000);

    const onFocus = () => loadRoom({ silent: true });
    window.addEventListener('focus', onFocus);

    return () => {
      clearInterval(intervalId);
      window.removeEventListener('focus', onFocus);
    };
  }, [isAuthenticated, navigate, loadRoom]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const participants = useMemo(() => {
    if (!Array.isArray(room?.participants)) return [];
    return room.participants.map((participant) => ({
      _id: participant?._id || participant,
      name: participant?.name || 'Unknown'
    }));
  }, [room?.participants]);

  const persistCode = useCallback(async (nextCode, nextLanguage) => {
    if (!id) return;
    setSavingCode(true);
    try {
      await roomsAPI.updateCode(id, { code: nextCode, language: nextLanguage });
    } catch (_) {
      // Keep editor responsive even if sync fails temporarily.
    } finally {
      setSavingCode(false);
    }
  }, [id]);

  const handleCodeChange = (value) => {
    const nextCode = value || '';
    setCode(nextCode);

    if (codeDebounceRef.current) {
      clearTimeout(codeDebounceRef.current);
    }

    codeDebounceRef.current = setTimeout(() => {
      persistCode(nextCode, language);
    }, 700);
  };

  const handleLanguageChange = (nextLanguage) => {
    setLanguage(nextLanguage);
    persistCode(code, nextLanguage);
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!message.trim() || !id) return;

    setSendingMessage(true);
    try {
      const response = await roomsAPI.sendMessage(id, message.trim());
      const refreshedRoom = response.data?.room;
      if (refreshedRoom) {
        setRoom(refreshedRoom);
        const mappedMessages = (refreshedRoom.messages || []).map((msg, index) => ({
          id: msg._id || `${msg.userId?._id || msg.userId}-${msg.timestamp || index}`,
          userId: msg.userId?._id || msg.userId,
          userName: msg.userId?.name || 'Unknown',
          message: msg.message,
          timestamp: msg.timestamp || msg.createdAt || new Date().toISOString()
        }));
        setMessages(mappedMessages);
      }
      setMessage('');
    } catch (error) {
      alert(error?.response?.data?.message || 'Unable to send message right now.');
    } finally {
      setSendingMessage(false);
    }
  };

  if (loadingRoom) {
    return <div className="text-center py-12">Loading room...</div>;
  }

  if (!room) {
    return (
      <div className="space-y-4">
        <p className="text-red-600">{roomError || 'Room not found'}</p>
        <button onClick={() => navigate('/coding-practice/rooms')} className="btn-secondary">Back to Rooms</button>
      </div>
    );
  }

  return (
    <div className="space-y-6 fade-in">
      <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-xl shadow-lg p-6`}>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => navigate('/coding-practice/rooms')}
              className={`p-2 rounded-lg ${darkMode ? 'hover:bg-gray-700' : 'hover:bg-gray-100'}`}
            >
              <ArrowLeft size={24} />
            </button>
            <div>
              <h1 className="text-2xl font-bold">{room.name}</h1>
              <p className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                {room.type} • Room Code: <span className="font-mono font-bold">{room.code}</span>
              </p>
              {roomError && <p className="text-xs text-amber-600 mt-1">{roomError}</p>}
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <Users size={20} />
            <span className="font-semibold">{participants.length} online</span>
          </div>
        </div>

        <div className="flex items-center space-x-2 overflow-x-auto">
          {participants.map((participant) => (
            <div
              key={participant._id}
              className={`flex items-center space-x-2 px-3 py-2 rounded-lg ${darkMode ? 'bg-gray-700' : 'bg-gray-100'}`}
            >
              <div className="w-8 h-8 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 flex items-center justify-center text-white font-bold text-sm">
                {participant.name?.charAt(0) || '?'}
              </div>
              <span className="text-sm font-medium">{participant.name}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-xl shadow-lg overflow-hidden`}>
            <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <Code2 size={20} />
                <select
                  value={language}
                  onChange={(e) => handleLanguageChange(e.target.value)}
                  className={`px-3 py-2 rounded-lg border ${darkMode ? 'bg-gray-700 border-gray-600' : 'border-gray-300'}`}
                >
                  <option value="javascript">JavaScript</option>
                  <option value="python">Python</option>
                  <option value="java">Java</option>
                  <option value="cpp">C++</option>
                </select>
              </div>

              <span className="text-xs text-gray-500">{savingCode ? 'Syncing code...' : 'Code synced'}</span>
            </div>

            <div className="h-96">
              <Editor
                height="100%"
                language={language}
                value={code}
                onChange={handleCodeChange}
                theme={darkMode ? 'vs-dark' : 'light'}
                options={{
                  minimap: { enabled: false },
                  fontSize: 14,
                  lineNumbers: 'on',
                  scrollBeyondLastLine: false,
                  automaticLayout: true
                }}
              />
            </div>
          </div>
        </div>

        <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-xl shadow-lg flex flex-col`}>
          <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex items-center space-x-2">
            <MessageSquare size={20} />
            <h2 className="font-bold">Room Chat</h2>
          </div>

          <div className="flex-1 p-4 overflow-y-auto space-y-3" style={{ maxHeight: '400px' }}>
            {messages.length === 0 ? (
              <div className="text-center text-gray-500 py-8">
                <MessageSquare size={48} className="mx-auto mb-2 opacity-50" />
                <p>No messages yet. Start the conversation!</p>
              </div>
            ) : (
              messages.map((msg) => {
                const isCurrentUser = String(msg.userId || '') === String(currentUser?._id || '');
                return (
                  <div key={msg.id} className={`flex ${isCurrentUser ? 'justify-end' : 'justify-start'}`}>
                    <div
                      className={`max-w-xs px-4 py-2 rounded-lg ${
                        isCurrentUser ? 'bg-purple-600 text-white' : darkMode ? 'bg-gray-700' : 'bg-gray-100'
                      }`}
                    >
                      {!isCurrentUser && (
                        <p className="text-xs font-semibold mb-1 opacity-75">{msg.userName}</p>
                      )}
                      <p className="text-sm">{msg.message}</p>
                      <p className="text-xs opacity-75 mt-1">{new Date(msg.timestamp).toLocaleTimeString()}</p>
                    </div>
                  </div>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          <form onSubmit={handleSendMessage} className="p-4 border-t border-gray-200 dark:border-gray-700">
            <div className="flex space-x-2">
              <input
                type="text"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Type a message..."
                className={`flex-1 px-4 py-2 border rounded-lg ${darkMode ? 'bg-gray-700 border-gray-600' : 'border-gray-300'}`}
              />
              <button
                type="submit"
                disabled={!message.trim() || sendingMessage}
                className="btn-primary disabled:opacity-50 flex items-center space-x-2"
              >
                <Send size={20} />
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default RoomDetail;
