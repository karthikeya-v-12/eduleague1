import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { GraduationCap, Mail, Lock, Eye, EyeOff } from 'lucide-react';
import { branding } from '../../config/branding';
import { INDIAN_COLLEGES, getCollegeDomains } from '../../config/colleges';

const Login = () => {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState('student');
  const [college, setCollege] = useState('KL University Hyderabad');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, register, loginWithGoogle } = useAuth();
  const navigate = useNavigate();

  const isSignup = mode === 'signup';
  const googleClientId = process.env.REACT_APP_GOOGLE_CLIENT_ID;

  useEffect(() => {
    if (!googleClientId) return;

    const initializeGoogle = () => {
      if (!window.google?.accounts?.id) return;
      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: handleGoogleResponse
      });
      window.google.accounts.id.renderButton(document.getElementById('googleSignInDiv'), {
        theme: 'outline',
        size: 'large',
        shape: 'pill',
        text: 'continue_with',
        width: '100%'
      });
    };

    if (window.google?.accounts?.id) {
      initializeGoogle();
      return;
    }

    const existingScript = document.getElementById('google-identity-script');
    if (existingScript) {
      existingScript.addEventListener('load', initializeGoogle, { once: true });
      return;
    }

    const script = document.createElement('script');
    script.id = 'google-identity-script';
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = initializeGoogle;
    document.body.appendChild(script);
  }, [mode, googleClientId]);

  const handleGoogleResponse = async (response) => {
    if (!response?.credential) {
      setError('Google sign-in failed. Please try again.');
      return;
    }

    setLoading(true);
    setError('');
    const result = await loginWithGoogle(response.credential);
    if (result.success) {
      navigate('/dashboard');
    } else {
      setError(result.message || 'Google sign-in failed');
    }
    setLoading(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (isSignup) {
      if (!name.trim()) {
        setError('Name is required');
        return;
      }

      const normalizedEmail = email.trim().toLowerCase();
      if (!/^\S+@\S+\.\S+$/.test(normalizedEmail)) {
        setError('Please enter a valid email address');
        return;
      }

      if (password.length < 8) {
        setError('Password must be at least 8 characters');
        return;
      }
      if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/.test(password)) {
        setError('Password must include uppercase, lowercase, and number');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match');
        return;
      }

      if (!college) {
        setError('Please select your college');
        return;
      }

      const allowedDomains = getCollegeDomains(college);
      const emailDomain = email.trim().toLowerCase().split('@')[1] || '';
      if (!allowedDomains.includes(emailDomain)) {
        setError(`Email must use college domain: ${allowedDomains.map((d) => `@${d}`).join(', ')}`);
        return;
      }
    }

    setLoading(true);
    const normalizedEmail = email.trim().toLowerCase();
    const result = isSignup
      ? await register({ name: name.trim(), email: normalizedEmail, password, role, college })
      : await login(normalizedEmail, password);

    if (result.success) {
      navigate('/dashboard');
    } else {
      setError(result.message);
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center gradient-bg p-4">
      <div className="max-w-6xl w-full grid md:grid-cols-2 gap-8">
        {/* Left Side - Branding */}
        <div className="text-white flex flex-col justify-center space-y-6">
          <div className="flex items-center space-x-3">
            <GraduationCap size={48} />
            <h1 className="text-5xl font-bold">{branding.platformName}</h1>
          </div>
          <p className="text-xl opacity-90">
            Comprehensive Learning Platform for {branding.institutionName}
          </p>
          <div className="space-y-3">
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 bg-white bg-opacity-20 rounded-lg flex items-center justify-center">
                💻
              </div>
              <div>
                <h3 className="font-semibold">Coding Practice Hub</h3>
                <p className="text-sm opacity-80">50+ problems with collaborative rooms</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 bg-white bg-opacity-20 rounded-lg flex items-center justify-center">
                📚
              </div>
              <div>
                <h3 className="font-semibold">5 Skill Tracks</h3>
                <p className="text-sm opacity-80">DSA, CP, SQL, Frontend, Backend</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 bg-white bg-opacity-20 rounded-lg flex items-center justify-center">
                🏆
              </div>
              <div>
                <h3 className="font-semibold">Gamification & Leaderboards</h3>
                <p className="text-sm opacity-80">Earn XP, badges, and compete</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side - Login Form */}
        <div className="bg-white rounded-2xl shadow-2xl p-8">
          <h2 className="text-3xl font-bold text-gray-900 mb-6">
            {isSignup ? 'Create Account' : 'Welcome Back!'}
          </h2>
          
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {isSignup && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Full Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  placeholder="Enter your full name"
                  required={isSignup}
                />
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  placeholder={branding.studentEmailExample}
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-12 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  placeholder="Enter your password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>

            {isSignup && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  College
                </label>
                <select
                  value={college}
                  onChange={(e) => setCollege(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                >
                  {INDIAN_COLLEGES.map((item) => (
                    <option key={item.name} value={item.name}>{item.name}</option>
                  ))}
                </select>
                <p className="mt-1 text-xs text-gray-500">
                  Allowed domains: {getCollegeDomains(college).map((d) => `@${d}`).join(', ')}
                </p>
              </div>
            )}

            {isSignup && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Role
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                >
                  <option value="student">Student</option>
                  <option value="teacher">Teacher</option>
                </select>
              </div>
            )}

            {isSignup && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Confirm Password
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  placeholder="Confirm your password"
                  required={isSignup}
                />
              </div>
            )}

            <button type="submit" disabled={loading} className="w-full btn-primary py-3 text-lg disabled:opacity-50">
              {loading ? 'Please wait...' : (isSignup ? 'Create Account' : 'Login')}
            </button>
          </form>

          <>
            <div className="my-4 flex items-center">
              <div className="flex-grow h-px bg-gray-200" />
              <span className="px-3 text-sm text-gray-500">or</span>
              <div className="flex-grow h-px bg-gray-200" />
            </div>
            {!googleClientId && (
              <p className="text-xs text-amber-700 mb-2 text-center">
                Google login disabled: set REACT_APP_GOOGLE_CLIENT_ID in frontend .env and restart frontend.
              </p>
            )}
            <div id="googleSignInDiv" className="w-full flex justify-center" />
          </>

          <div className="mt-5 text-center">
            <button
              type="button"
              onClick={() => {
                setError('');
                setMode(isSignup ? 'login' : 'signup');
              }}
              className="text-purple-700 hover:text-purple-900 font-medium"
            >
              {isSignup ? 'Already have an account? Login' : "Don't have an account? Sign Up"}
            </button>
          </div>

          <div className="mt-6 text-center text-sm text-gray-600">
            <p>© 2026 {branding.platformName} - {branding.institutionName}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
