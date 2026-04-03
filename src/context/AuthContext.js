import React, { createContext, useState, useContext, useEffect } from 'react';
import { authAPI } from '../services/api';

const AuthContext = createContext();

const normalizeUser = (user) => {
  if (!user) return null;
  return {
    ...user,
    _id: user._id || user.id,
    completedProblems: user.completedProblems || [],
    completedProblemKeys: user.completedProblemKeys || [],
    college: user.college || ''
  };
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    // Check localStorage for saved session and validate token with backend
    const savedUser = localStorage.getItem('eduLeagueUser');
    const savedToken = localStorage.getItem('token');
    const savedDarkMode = localStorage.getItem('darkMode');

    const bootstrapSession = async () => {
      if (!savedUser || !savedToken) {
        setCurrentUser(null);
        return;
      }

      try {
        const response = await authAPI.getProfile();
        const liveUser = normalizeUser(response.data?.user);
        if (liveUser) {
          localStorage.setItem('eduLeagueUser', JSON.stringify(liveUser));
          setCurrentUser(liveUser);
          return;
        }

        // Missing user payload means session is not usable.
        localStorage.removeItem('eduLeagueUser');
        localStorage.removeItem('token');
        localStorage.removeItem('refreshToken');
        setCurrentUser(null);
      } catch (_error) {
        // Token may point to a deleted account or expired session.
        localStorage.removeItem('eduLeagueUser');
        localStorage.removeItem('token');
        localStorage.removeItem('refreshToken');
        setCurrentUser(null);
      }
    };

    bootstrapSession();

    if (savedDarkMode) {
      setDarkMode(JSON.parse(savedDarkMode));
    }
  }, []);

  useEffect(() => {
    // Apply dark mode class to body
    if (darkMode) {
      document.body.classList.add('dark');
    } else {
      document.body.classList.remove('dark');
    }
  }, [darkMode]);

  const login = async (email, password) => {
    try {
      const response = await authAPI.login(email, password);
      const { token, refreshToken, user } = response.data;
      const normalizedUser = normalizeUser(user);

      localStorage.setItem('token', token);
      if (refreshToken) {
        localStorage.setItem('refreshToken', refreshToken);
      }
      localStorage.setItem('eduLeagueUser', JSON.stringify(normalizedUser));
      setCurrentUser(normalizedUser);

      return { success: true, user: normalizedUser };
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Login failed'
      };
    }
  };

  const register = async (payload) => {
    try {
      const response = await authAPI.register(payload);
      const { token, refreshToken, user } = response.data;
      const normalizedUser = normalizeUser(user);

      localStorage.setItem('token', token);
      if (refreshToken) {
        localStorage.setItem('refreshToken', refreshToken);
      }
      localStorage.setItem('eduLeagueUser', JSON.stringify(normalizedUser));
      setCurrentUser(normalizedUser);

      return { success: true, user: normalizedUser };
    } catch (error) {
      const validationError = error.response?.data?.errors?.[0]?.msg;
      const errorCode = error.response?.data?.code;
      const backendError = error.response?.data?.error;

      if (errorCode === 'EMAIL_ALREADY_EXISTS') {
        return {
          success: false,
          message: 'This email is already registered. Please login instead.'
        };
      }

      return {
        success: false,
        message: validationError || error.response?.data?.message || backendError || error.message || 'Registration failed'
      };
    }
  };

  const loginWithGoogle = async (googleCredentialToken) => {
    try {
      const response = await authAPI.googleLogin(googleCredentialToken);
      const { token, refreshToken, user } = response.data;
      const normalizedUser = normalizeUser(user);

      localStorage.setItem('token', token);
      if (refreshToken) {
        localStorage.setItem('refreshToken', refreshToken);
      }
      localStorage.setItem('eduLeagueUser', JSON.stringify(normalizedUser));
      setCurrentUser(normalizedUser);

      return { success: true, user: normalizedUser };
    } catch (error) {
      const serverMessage = error.response?.data?.message;
      const serverDetail = error.response?.data?.error;
      return {
        success: false,
        message: serverMessage || serverDetail || error.message || 'Google login failed'
      };
    }
  };

  const logout = () => {
    setCurrentUser(null);
    localStorage.removeItem('eduLeagueUser');
    localStorage.removeItem('token');
    localStorage.removeItem('refreshToken');
  };

  const updateUser = (updates) => {
    const updatedUser = { ...currentUser, ...updates };
    setCurrentUser(updatedUser);
    localStorage.setItem('eduLeagueUser', JSON.stringify(updatedUser));
  };

  const addXP = (amount) => {
    updateUser({ xp: currentUser.xp + amount });
  };

  const toggleDarkMode = () => {
    const newMode = !darkMode;
    setDarkMode(newMode);
    localStorage.setItem('darkMode', JSON.stringify(newMode));
  };

  const value = {
    currentUser,
    login,
    register,
    loginWithGoogle,
    logout,
    updateUser,
    addXP,
    darkMode,
    toggleDarkMode,
    isAuthenticated: !!currentUser,
    isTeacher: currentUser?.role === 'teacher',
    isStudent: currentUser?.role === 'student'
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
