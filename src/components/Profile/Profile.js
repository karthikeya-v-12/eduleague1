import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { badges as allBadges } from '../../data/mockData';
import { Award, Code, Flame, Trophy, Github, ExternalLink } from 'lucide-react';
import { codingProfilesAPI } from '../../services/api';
import { usersAPI } from '../../services/api';

const Profile = () => {
  const { currentUser, darkMode, updateUser } = useAuth();
  const [handles, setHandles] = useState({
    leetcode: '',
    codechef: '',
    codeforces: ''
  });
  const [fetchingProfiles, setFetchingProfiles] = useState(false);
  const [fetchMessage, setFetchMessage] = useState('');
  const [fetchError, setFetchError] = useState('');
  const [academicDetails, setAcademicDetails] = useState({
    college: '',
    branch: '',
    year: '',
    cgpa: ''
  });
  const [savingAcademic, setSavingAcademic] = useState(false);
  const [academicMessage, setAcademicMessage] = useState('');
  const [academicError, setAcademicError] = useState('');

  const userBadges = allBadges.filter(b => currentUser?.badges?.includes(b.id));

  useEffect(() => {
    setHandles({
      leetcode: currentUser?.codingProfiles?.leetcode?.username || '',
      codechef: currentUser?.codingProfiles?.codechef?.username || '',
      codeforces: currentUser?.codingProfiles?.codeforces?.username || ''
    });

    setAcademicDetails({
      college: currentUser?.college || '',
      branch: currentUser?.branch || '',
      year: currentUser?.year ? String(currentUser.year) : '',
      cgpa: currentUser?.cgpa !== undefined && currentUser?.cgpa !== null ? String(currentUser.cgpa) : ''
    });
  }, [currentUser]);

  const saveAcademicDetails = async () => {
    if (!currentUser?._id) return;

    setAcademicError('');
    setAcademicMessage('');

    const yearValue = academicDetails.year ? Number(academicDetails.year) : null;
    const cgpaValue = academicDetails.cgpa ? Number(academicDetails.cgpa) : null;

    if (yearValue !== null && (!Number.isFinite(yearValue) || yearValue < 1 || yearValue > 4)) {
      setAcademicError('Year must be between 1 and 4.');
      return;
    }

    if (cgpaValue !== null && (!Number.isFinite(cgpaValue) || cgpaValue < 0 || cgpaValue > 10)) {
      setAcademicError('CGPA must be between 0 and 10.');
      return;
    }

    setSavingAcademic(true);
    try {
      const payload = {
        college: academicDetails.college.trim(),
        branch: academicDetails.branch || undefined,
        year: yearValue,
        cgpa: cgpaValue
      };

      const response = await usersAPI.updateById(currentUser._id, payload);
      const updatedUser = response.data?.user;
      if (updatedUser) {
        updateUser(updatedUser);
      }
      setAcademicMessage('Academic details updated successfully.');
    } catch (error) {
      setAcademicError(error.response?.data?.message || 'Failed to update academic details.');
    } finally {
      setSavingAcademic(false);
    }
  };

  // Generate heatmap data (simplified)
  const generateHeatmap = () => {
    const days = [];
    for (let i = 0; i < 365; i++) {
      days.push({
        date: new Date(Date.now() - i * 24 * 60 * 60 * 1000),
        count: Math.floor(Math.random() * 5)
      });
    }
    return days.reverse();
  };

  const heatmapData = generateHeatmap();

  const codingProfiles = currentUser?.codingProfiles || {};
  const profileCards = [
    {
      platform: 'LeetCode',
      data: codingProfiles.leetcode,
      accent: 'from-orange-500 to-amber-400',
      bg: darkMode ? 'bg-gray-700' : 'bg-orange-50',
      url: codingProfiles.leetcode?.username ? `https://leetcode.com/u/${codingProfiles.leetcode.username}/` : null,
      maxRating: 4000
    },
    {
      platform: 'CodeChef',
      data: codingProfiles.codechef,
      accent: 'from-yellow-700 to-amber-500',
      bg: darkMode ? 'bg-gray-700' : 'bg-amber-50',
      url: codingProfiles.codechef?.username ? `https://www.codechef.com/users/${codingProfiles.codechef.username}` : null,
      maxRating: 3000
    },
    {
      platform: 'Codeforces',
      data: codingProfiles.codeforces,
      accent: 'from-blue-600 to-indigo-500',
      bg: darkMode ? 'bg-gray-700' : 'bg-blue-50',
      url: codingProfiles.codeforces?.username ? `https://codeforces.com/profile/${codingProfiles.codeforces.username}` : null,
      maxRating: 3500
    },
    {
      platform: 'GitHub',
      data: codingProfiles.github,
      accent: 'from-slate-700 to-slate-500',
      bg: darkMode ? 'bg-gray-700' : 'bg-slate-50',
      url: codingProfiles.github?.username ? `https://github.com/${codingProfiles.github.username}` : null,
      maxRating: null
    }
  ];

  const connectedCount = profileCards.filter((p) => p.data?.username).length;
  const totalSolved = Number(codingProfiles.leetcode?.problemsSolved || 0);
  const ratings = profileCards
    .map((p) => Number(p.data?.rating))
    .filter((value) => Number.isFinite(value) && value > 0);
  const averageRating = ratings.length
    ? Math.round(ratings.reduce((sum, value) => sum + value, 0) / ratings.length)
    : null;

  const progressPercent = (value, max) => {
    if (!max || !Number.isFinite(Number(value))) return 0;
    const normalized = Math.max(0, Math.min(Number(value), max));
    return Math.round((normalized / max) * 100);
  };

  const handleHandleInput = (platform, value) => {
    setHandles((prev) => ({ ...prev, [platform]: value }));
  };

  const fetchCodingStats = async () => {
    setFetchError('');
    setFetchMessage('');

    const payload = {
      leetcode: handles.leetcode.trim(),
      codechef: handles.codechef.trim(),
      codeforces: handles.codeforces.trim()
    };

    if (!payload.leetcode && !payload.codechef && !payload.codeforces) {
      setFetchError('Enter at least one handle to fetch stats.');
      return;
    }

    setFetchingProfiles(true);

    try {
      const response = await codingProfilesAPI.fetchStats(payload);
      const profiles = response.data?.profiles || {};

      const mergedProfiles = {
        ...(currentUser?.codingProfiles || {}),
        ...(profiles.leetcode && !profiles.leetcode.error ? { leetcode: profiles.leetcode } : {}),
        ...(profiles.codechef && !profiles.codechef.error ? { codechef: profiles.codechef } : {}),
        ...(profiles.codeforces && !profiles.codeforces.error ? { codeforces: profiles.codeforces } : {})
      };

      updateUser({ codingProfiles: mergedProfiles });

      const platformErrors = [];
      if (profiles.leetcode?.error) platformErrors.push(`LeetCode: ${profiles.leetcode.error}`);
      if (profiles.codechef?.error) platformErrors.push(`CodeChef: ${profiles.codechef.error}`);
      if (profiles.codeforces?.error) platformErrors.push(`Codeforces: ${profiles.codeforces.error}`);

      if (platformErrors.length) {
        setFetchError(platformErrors.join(' | '));
        setFetchMessage('Fetched available stats. Some platforms could not be updated.');
      } else {
        setFetchMessage('Coding profile stats updated successfully.');
      }
    } catch (error) {
      setFetchError(error.response?.data?.message || 'Failed to fetch coding profile stats.');
    } finally {
      setFetchingProfiles(false);
    }
  };

  return (
    <div className="space-y-6 fade-in">
      {/* Profile Header */}
      <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-xl shadow-lg p-6`}>
        <div className="flex flex-col md:flex-row items-center md:items-start space-y-4 md:space-y-0 md:space-x-6">
          <div className="w-24 h-24 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 flex items-center justify-center text-white text-4xl font-bold">
            {currentUser?.name?.charAt(0)}
          </div>
          <div className="flex-1 text-center md:text-left">
            <h1 className="text-3xl font-bold mb-2">{currentUser?.name}</h1>
            <p className={`${darkMode ? 'text-gray-400' : 'text-gray-600'} mb-2`}>
              {currentUser?.year} Year {currentUser?.branch} • {currentUser?.email}
            </p>
            <div className="flex flex-wrap justify-center md:justify-start gap-2">
              {currentUser?.skills?.map((skill, i) => (
                <span key={i} className="px-3 py-1 bg-purple-100 text-purple-800 rounded-full text-sm">
                  {skill}
                </span>
              ))}
            </div>
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold gradient-text mb-1">{currentUser?.xp}</div>
            <p className="text-sm text-gray-500">Total XP</p>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Problems Solved', value: currentUser?.completedProblems?.length || 0, icon: Code },
          { label: 'Current Streak', value: `${currentUser?.streak || 0} days`, icon: Flame },
          { label: 'Badges Earned', value: userBadges.length, icon: Award },
          { label: 'Rank', value: '#12', icon: Trophy }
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

      {/* Academic Details */}
      <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-xl shadow-lg p-6`}>
        <h2 className="text-xl font-bold mb-4">Academic Details</h2>
        <div className="grid md:grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium mb-2">College</label>
            <input
              type="text"
              value={academicDetails.college}
              onChange={(e) => setAcademicDetails((prev) => ({ ...prev, college: e.target.value }))}
              placeholder="Enter college name"
              className={`w-full px-3 py-2 border rounded-lg ${darkMode ? 'bg-gray-700 border-gray-600' : 'border-gray-300'}`}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">Branch</label>
            <select
              value={academicDetails.branch}
              onChange={(e) => setAcademicDetails((prev) => ({ ...prev, branch: e.target.value }))}
              className={`w-full px-3 py-2 border rounded-lg ${darkMode ? 'bg-gray-700 border-gray-600' : 'border-gray-300'}`}
            >
              <option value="">Select branch</option>
              <option value="CSE">CSE</option>
              <option value="IT">IT</option>
              <option value="ECE">ECE</option>
              <option value="EEE">EEE</option>
              <option value="MECH">MECH</option>
              <option value="CIVIL">CIVIL</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">Year</label>
            <select
              value={academicDetails.year}
              onChange={(e) => setAcademicDetails((prev) => ({ ...prev, year: e.target.value }))}
              className={`w-full px-3 py-2 border rounded-lg ${darkMode ? 'bg-gray-700 border-gray-600' : 'border-gray-300'}`}
            >
              <option value="">Select year</option>
              <option value="1">1</option>
              <option value="2">2</option>
              <option value="3">3</option>
              <option value="4">4</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">CGPA</label>
            <input
              type="number"
              step="0.01"
              min="0"
              max="10"
              value={academicDetails.cgpa}
              onChange={(e) => setAcademicDetails((prev) => ({ ...prev, cgpa: e.target.value }))}
              placeholder="0 - 10"
              className={`w-full px-3 py-2 border rounded-lg ${darkMode ? 'bg-gray-700 border-gray-600' : 'border-gray-300'}`}
            />
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={saveAcademicDetails}
            disabled={savingAcademic}
            className="btn-primary px-4 py-2 disabled:opacity-50"
          >
            {savingAcademic ? 'Saving...' : 'Save Academic Details'}
          </button>
          {academicMessage && <p className="text-sm text-green-600">{academicMessage}</p>}
          {academicError && <p className="text-sm text-red-600">{academicError}</p>}
        </div>
      </div>

      {/* Coding Profiles */}
      <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-xl shadow-lg p-6`}>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <h2 className="text-xl font-bold">Coding Profiles</h2>
          <div className="flex gap-2">
            <span className={`px-3 py-1 rounded-full text-xs font-semibold ${darkMode ? 'bg-gray-700 text-gray-200' : 'bg-gray-100 text-gray-700'}`}>
              Connected: {connectedCount}/4
            </span>
            <span className={`px-3 py-1 rounded-full text-xs font-semibold ${darkMode ? 'bg-purple-900/50 text-purple-200' : 'bg-purple-100 text-purple-700'}`}>
              LeetCode Solved: {totalSolved}
            </span>
            <span className={`px-3 py-1 rounded-full text-xs font-semibold ${darkMode ? 'bg-emerald-900/40 text-emerald-200' : 'bg-emerald-100 text-emerald-700'}`}>
              Avg Rating: {averageRating || 'N/A'}
            </span>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-3 mb-5">
          <div className={`rounded-lg p-4 ${darkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
            <p className="text-xs text-gray-500 uppercase tracking-wide">Platform Coverage</p>
            <p className="text-2xl font-bold mt-1">{Math.round((connectedCount / 4) * 100)}%</p>
            <div className="mt-3 h-2 rounded-full bg-gray-300/50 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-cyan-500 to-blue-500"
                style={{ width: `${Math.round((connectedCount / 4) * 100)}%` }}
              />
            </div>
          </div>
          <div className={`rounded-lg p-4 ${darkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
            <p className="text-xs text-gray-500 uppercase tracking-wide">Contest Intensity</p>
            <p className="text-2xl font-bold mt-1">{ratings.length}</p>
            <p className="text-xs text-gray-500 mt-1">Platforms with valid rating data</p>
          </div>
          <div className={`rounded-lg p-4 ${darkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
            <p className="text-xs text-gray-500 uppercase tracking-wide">Profile Sync</p>
            <p className="text-2xl font-bold mt-1">Live</p>
            <p className="text-xs text-gray-500 mt-1">Use Fetch Stats to refresh now</p>
          </div>
        </div>

        <div className={`mb-6 p-4 rounded-lg ${darkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
          <p className="text-sm font-semibold mb-3">Add your handles and fetch latest stats</p>
          <div className="grid md:grid-cols-3 gap-3">
            <input
              type="text"
              value={handles.leetcode}
              onChange={(e) => handleHandleInput('leetcode', e.target.value)}
              placeholder="LeetCode username"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            />
            <input
              type="text"
              value={handles.codechef}
              onChange={(e) => handleHandleInput('codechef', e.target.value)}
              placeholder="CodeChef username"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            />
            <input
              type="text"
              value={handles.codeforces}
              onChange={(e) => handleHandleInput('codeforces', e.target.value)}
              placeholder="Codeforces username"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            />
          </div>
          <div className="mt-3 flex items-center gap-3">
            <button
              type="button"
              onClick={fetchCodingStats}
              disabled={fetchingProfiles}
              className="btn-primary px-4 py-2 disabled:opacity-50"
            >
              {fetchingProfiles ? 'Fetching...' : 'Fetch Stats'}
            </button>
            {fetchMessage && <p className="text-sm text-green-600">{fetchMessage}</p>}
            {fetchError && <p className="text-sm text-red-600">{fetchError}</p>}
          </div>
        </div>
        <div className="grid md:grid-cols-2 gap-4">
          {profileCards.map((profile, i) => (
            <div key={i} className={`p-4 rounded-lg border ${darkMode ? 'border-gray-600' : 'border-gray-200'} ${profile.bg}`}>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className={`w-9 h-9 rounded-lg bg-gradient-to-r ${profile.accent}`} />
                  <div>
                    <h3 className="font-bold leading-tight">{profile.platform}</h3>
                    <p className="text-xs text-gray-500">{profile.data?.username ? 'Connected' : 'Not connected'}</p>
                  </div>
                </div>
                {profile.url ? (
                  <a
                    href={profile.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-gray-400 hover:text-gray-600"
                    aria-label={`Open ${profile.platform} profile`}
                  >
                    <ExternalLink size={16} />
                  </a>
                ) : (
                  <ExternalLink size={16} className="text-gray-400" />
                )}
              </div>
              {profile.data ? (
                <div className="space-y-1 text-sm">
                  <p><span className="text-gray-500">Username:</span> {profile.data.username}</p>
                  {profile.data.problemsSolved !== undefined && profile.data.problemsSolved !== null && (
                    <p><span className="text-gray-500">Problems:</span> {profile.data.problemsSolved}</p>
                  )}
                  {profile.platform === 'LeetCode' && profile.data.easy !== undefined && (
                    <p><span className="text-gray-500">Easy/Medium/Hard:</span> {profile.data.easy}/{profile.data.medium ?? 0}/{profile.data.hard ?? 0}</p>
                  )}
                  {profile.data.rating !== undefined && profile.data.rating !== null && (
                    <p><span className="text-gray-500">Rating:</span> {profile.data.rating}</p>
                  )}
                  {profile.data.ranking !== undefined && profile.data.ranking !== null && (
                    <p><span className="text-gray-500">Ranking:</span> #{profile.data.ranking.toLocaleString()}</p>
                  )}
                  {profile.data.contestGlobalRank !== undefined && profile.data.contestGlobalRank !== null && (
                    <p><span className="text-gray-500">Contest Global Rank:</span> #{profile.data.contestGlobalRank.toLocaleString()}</p>
                  )}
                  {profile.data.stars !== undefined && profile.data.stars !== null && (
                    <p><span className="text-gray-500">Stars:</span> {'⭐'.repeat(profile.data.stars)}</p>
                  )}
                  {profile.data.globalRank !== undefined && profile.data.globalRank !== null && (
                    <p><span className="text-gray-500">Global Rank:</span> #{profile.data.globalRank.toLocaleString()}</p>
                  )}
                  {profile.data.rank && (
                    <p><span className="text-gray-500">Rank:</span> {profile.data.rank}</p>
                  )}
                  {profile.data.repos !== undefined && profile.data.repos !== null && (
                    <p><span className="text-gray-500">Repos:</span> {profile.data.repos}</p>
                  )}

                  {profile.maxRating && profile.data.rating !== undefined && profile.data.rating !== null && (
                    <div className="pt-2">
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="text-gray-500">Rating Progress</span>
                        <span className="font-semibold">{progressPercent(profile.data.rating, profile.maxRating)}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-gray-300/50 overflow-hidden">
                        <div
                          className={`h-full bg-gradient-to-r ${profile.accent}`}
                          style={{ width: `${progressPercent(profile.data.rating, profile.maxRating)}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {profile.platform === 'LeetCode' && profile.data.problemsSolved !== undefined && (
                    <div className="pt-2">
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="text-gray-500">Solved Progress</span>
                        <span className="font-semibold">{progressPercent(profile.data.problemsSolved, 3500)}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-gray-300/50 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-orange-500 to-amber-400"
                          style={{ width: `${progressPercent(profile.data.problemsSolved, 3500)}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-sm text-gray-500">No data yet. Add handle and fetch stats.</p>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Badges */}
      <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-xl shadow-lg p-6`}>
        <h2 className="text-xl font-bold mb-6">Badges & Achievements</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {userBadges.map(badge => (
            <div
              key={badge.id}
              className={`p-4 rounded-lg ${darkMode ? 'bg-gray-700' : 'bg-gray-50'} text-center`}
            >
              <div className="text-4xl mb-2">{badge.icon}</div>
              <h3 className="font-bold text-sm mb-1">{badge.name}</h3>
              <p className="text-xs text-gray-500">{badge.description}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Activity Heatmap */}
      <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-xl shadow-lg p-6`}>
        <h2 className="text-xl font-bold mb-6">Coding Activity</h2>
        <div className="overflow-x-auto">
          <div className="inline-grid grid-cols-53 gap-1">
            {heatmapData.slice(-365).map((day, i) => (
              <div
                key={i}
                className={`w-3 h-3 rounded-sm ${
                  day.count === 0 ? darkMode ? 'bg-gray-700' : 'bg-gray-200' :
                  day.count === 1 ? 'bg-green-200' :
                  day.count === 2 ? 'bg-green-400' :
                  day.count === 3 ? 'bg-green-600' :
                  'bg-green-800'
                }`}
                title={`${day.date.toLocaleDateString()}: ${day.count} contributions`}
              ></div>
            ))}
          </div>
        </div>
        <div className="flex items-center justify-end space-x-2 mt-4 text-xs">
          <span className="text-gray-500">Less</span>
          <div className="w-3 h-3 bg-gray-200 rounded-sm"></div>
          <div className="w-3 h-3 bg-green-200 rounded-sm"></div>
          <div className="w-3 h-3 bg-green-400 rounded-sm"></div>
          <div className="w-3 h-3 bg-green-600 rounded-sm"></div>
          <div className="w-3 h-3 bg-green-800 rounded-sm"></div>
          <span className="text-gray-500">More</span>
        </div>
      </div>
    </div>
  );
};

export default Profile;
