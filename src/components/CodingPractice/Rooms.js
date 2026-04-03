import React, { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Plus, Users, Code, Clock, LogIn, X } from 'lucide-react';
import { roomsAPI, problemsAPI } from '../../services/api';

const Rooms = () => {
  const navigate = useNavigate();
  const { currentUser, darkMode, isAuthenticated } = useAuth();
  const [rooms, setRooms] = useState([]);
  const [loadingRooms, setLoadingRooms] = useState(true);
  const [roomsError, setRoomsError] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [newRoom, setNewRoom] = useState({
    name: '',
    type: 'Study Group',
    problemId: ''
  });
  const [problemOptions, setProblemOptions] = useState([]);
  const [joinCode, setJoinCode] = useState('');

  const loadRooms = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoadingRooms(true);
    try {
      const response = await roomsAPI.getAll();
      setRooms(response.data?.rooms || []);
      setRoomsError('');
    } catch (error) {
      setRooms([]);
      setRoomsError(error?.response?.data?.message || 'Unable to load live rooms right now.');
    } finally {
      if (!silent) setLoadingRooms(false);
    }
  }, []);

  useEffect(() => {
    loadRooms();

    const intervalId = setInterval(() => {
      if (!document.hidden) {
        loadRooms({ silent: true });
      }
    }, 7000);

    const onFocus = () => loadRooms({ silent: true });
    window.addEventListener('focus', onFocus);

    return () => {
      clearInterval(intervalId);
      window.removeEventListener('focus', onFocus);
    };
  }, [loadRooms]);

  useEffect(() => {
    const loadProblemOptions = async () => {
      try {
        const response = await problemsAPI.getAll();
        setProblemOptions(response.data?.problems || []);
      } catch (_) {
        setProblemOptions([]);
      }
    };

    loadProblemOptions();
  }, []);

  const participantCount = (room) => (Array.isArray(room?.participants) ? room.participants.length : 0);

  const isJoinedByCurrentUser = (room) => {
    const userId = currentUser?._id;
    if (!userId) return false;

    return (room?.participants || []).some((member) => {
      const memberId = typeof member === 'string' ? member : member?._id;
      return String(memberId || '') === String(userId);
    });
  };

  const creatorName = (room) => {
    if (!room?.creatorId) return 'Unknown';
    return typeof room.creatorId === 'string' ? 'Unknown' : room.creatorId.name || 'Unknown';
  };

  const handleCreateRoom = async () => {
    if (!isAuthenticated) {
      alert('Please login to create rooms.');
      return;
    }
    if (!newRoom.name.trim()) return;

    try {
      await roomsAPI.create({
        name: newRoom.name.trim(),
        type: newRoom.type,
        ...(newRoom.problemId ? { problemId: newRoom.problemId } : {})
      });
      setShowCreateModal(false);
      setNewRoom({ name: '', type: 'Study Group', problemId: '' });
      await loadRooms({ silent: true });
    } catch (error) {
      alert(error?.response?.data?.message || 'Unable to create room right now.');
    }
  };

  const handleJoinRoom = async () => {
    if (!isAuthenticated) {
      alert('Please login to join rooms.');
      return;
    }

    const room = rooms.find((r) => String(r.code || '').toUpperCase() === joinCode.toUpperCase());
    if (!room) {
      alert('Invalid room code.');
      return;
    }

    try {
      await roomsAPI.join(room._id);
      setShowJoinModal(false);
      setJoinCode('');
      await loadRooms({ silent: true });
    } catch (error) {
      alert(error?.response?.data?.message || 'Unable to join room right now.');
    }
  };

  const activeRooms = rooms.filter((r) => r.isActive);
  const myRooms = activeRooms.filter((room) => isJoinedByCurrentUser(room));

  return (
    <div className="space-y-6 fade-in">
      {/* Header */}
      <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-xl shadow-lg p-6`}>
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold mb-2">Coding Rooms</h1>
            <p className={`${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
              Collaborate with peers in real-time
            </p>
          </div>
          <div className="flex space-x-3">
            <button
              onClick={() => setShowJoinModal(true)}
              className="btn-secondary flex items-center space-x-2"
            >
              <LogIn size={20} />
              <span>Join Room</span>
            </button>
            <button
              onClick={() => setShowCreateModal(true)}
              className="btn-primary flex items-center space-x-2"
            >
              <Plus size={20} />
              <span>Create Room</span>
            </button>
          </div>
        </div>
        {roomsError && <p className="text-sm text-amber-600 mt-3">{roomsError}</p>}
      </div>

      {loadingRooms && (
        <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-xl shadow p-6 text-sm text-gray-500`}>
          Loading rooms...
        </div>
      )}

      {/* My Rooms */}
      {myRooms.length > 0 && (
        <div>
          <h2 className="text-xl font-bold mb-4">My Rooms</h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {myRooms.map(room => {
              return (
                <div
                  key={room._id}
                  className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-xl shadow-lg p-6 card-hover`}
                >
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="font-bold text-lg mb-1">{room.name}</h3>
                      <p className="text-sm text-gray-500">{room.type}</p>
                    </div>
                    <span className="px-3 py-1 bg-green-100 text-green-800 text-xs font-semibold rounded-full">
                      Active
                    </span>
                  </div>

                  <div className="space-y-3 mb-4">
                    <div className="flex items-center space-x-2 text-sm">
                      <Users size={16} className="text-gray-500" />
                      <span>{participantCount(room)} participants</span>
                    </div>
                    <div className="flex items-center space-x-2 text-sm">
                      <Code size={16} className="text-gray-500" />
                      <span>Problem: {room.problemId}</span>
                    </div>
                    <div className="flex items-center space-x-2 text-sm">
                      <Clock size={16} className="text-gray-500" />
                      <span>Created by {creatorName(room)}</span>
                    </div>
                  </div>

                  <div className={`p-3 rounded-lg ${darkMode ? 'bg-gray-700' : 'bg-gray-50'} mb-4`}>
                    <p className="text-xs text-gray-500 mb-1">Room Code</p>
                    <p className="text-lg font-bold tracking-wider">{room.code}</p>
                  </div>

                  <button className="w-full btn-primary" onClick={() => navigate(`/coding-practice/rooms/${room._id}`)}>
                    Enter Room
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* All Active Rooms */}
      <div>
        <h2 className="text-xl font-bold mb-4">All Active Rooms</h2>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {activeRooms.map(room => {
            const isJoined = isJoinedByCurrentUser(room);
            
            return (
              <div
                key={room._id}
                className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-xl shadow-lg p-6 card-hover`}
              >
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="font-bold text-lg mb-1">{room.name}</h3>
                    <p className="text-sm text-gray-500">{room.type}</p>
                  </div>
                  {isJoined && (
                    <span className="px-3 py-1 bg-blue-100 text-blue-800 text-xs font-semibold rounded-full">
                      Joined
                    </span>
                  )}
                </div>

                <div className="space-y-3 mb-4">
                  <div className="flex items-center space-x-2 text-sm">
                    <Users size={16} className="text-gray-500" />
                    <span>{participantCount(room)} participants</span>
                  </div>
                  <div className="flex items-center space-x-2 text-sm">
                    <Code size={16} className="text-gray-500" />
                    <span>Problem: {room.problemId}</span>
                  </div>
                  <div className="flex items-center space-x-2 text-sm">
                    <Clock size={16} className="text-gray-500" />
                    <span>Created by {creatorName(room)}</span>
                  </div>
                </div>

                <button
                  className={`w-full ${isJoined ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => {
                    if (!isJoined) {
                      roomsAPI.join(room._id)
                        .then(() => loadRooms({ silent: true }))
                        .catch((error) => alert(error?.response?.data?.message || 'Unable to join room right now.'));
                      return;
                    }

                    navigate(`/coding-practice/rooms/${room._id}`);
                  }}
                >
                  {isJoined ? 'Enter Room' : 'Join Room'}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Create Room Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-xl shadow-2xl max-w-md w-full p-6`}>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold">Create Room</h2>
              <button
                onClick={() => setShowCreateModal(false)}
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Room Name</label>
                <input
                  type="text"
                  value={newRoom.name}
                  onChange={(e) => setNewRoom({ ...newRoom, name: e.target.value })}
                  className={`w-full px-4 py-2 border rounded-lg ${
                    darkMode ? 'bg-gray-700 border-gray-600' : 'border-gray-300'
                  }`}
                  placeholder="Enter room name"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Room Type</label>
                <select
                  value={newRoom.type}
                  onChange={(e) => setNewRoom({ ...newRoom, type: e.target.value })}
                  className={`w-full px-4 py-2 border rounded-lg ${
                    darkMode ? 'bg-gray-700 border-gray-600' : 'border-gray-300'
                  }`}
                >
                  <option>Study Group</option>
                  <option>Contest Practice</option>
                  <option>Peer Programming</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Problem</label>
                <select
                  value={newRoom.problemId}
                  onChange={(e) => setNewRoom({ ...newRoom, problemId: e.target.value })}
                  className={`w-full px-4 py-2 border rounded-lg ${
                    darkMode ? 'bg-gray-700 border-gray-600' : 'border-gray-300'
                  }`}
                >
                  <option value="">No specific problem</option>
                  {problemOptions.map((problem) => (
                    <option key={problem._id} value={problem._id}>{problem.title}</option>
                  ))}
                </select>
              </div>

              <button
                onClick={handleCreateRoom}
                disabled={!newRoom.name}
                className="w-full btn-primary disabled:opacity-50"
              >
                Create Room
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Join Room Modal */}
      {showJoinModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-xl shadow-2xl max-w-md w-full p-6`}>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold">Join Room</h2>
              <button
                onClick={() => setShowJoinModal(false)}
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Room Code</label>
                <input
                  type="text"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  className={`w-full px-4 py-2 border rounded-lg text-center text-2xl font-bold tracking-wider ${
                    darkMode ? 'bg-gray-700 border-gray-600' : 'border-gray-300'
                  }`}
                  placeholder="XXXXXX"
                  maxLength={6}
                />
              </div>

              <button
                onClick={handleJoinRoom}
                disabled={joinCode.length !== 6}
                className="w-full btn-primary disabled:opacity-50"
              >
                Join Room
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Rooms;
