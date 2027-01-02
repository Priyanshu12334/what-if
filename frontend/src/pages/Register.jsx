import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, Navigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import AuthLayout from '../components/AuthLayout';

const Register = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showSlowMsg, setShowSlowMsg] = useState(false);
  const slowMsgTimerRef = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/health', { signal: controller.signal }).catch(() => {});
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        if (slowMsgTimerRef.current) {
          clearTimeout(slowMsgTimerRef.current);
          slowMsgTimerRef.current = null;
        }
        setShowSlowMsg(false);
      }
    };
    const handlePageshow = () => {
      if (slowMsgTimerRef.current) {
        clearTimeout(slowMsgTimerRef.current);
        slowMsgTimerRef.current = null;
      }
      setShowSlowMsg(false);
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pageshow', handlePageshow);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pageshow', handlePageshow);
      if (slowMsgTimerRef.current) {
        clearTimeout(slowMsgTimerRef.current);
      }
    };
  }, []);

  const clearSlowMsgTimer = () => {
    if (slowMsgTimerRef.current) {
      clearTimeout(slowMsgTimerRef.current);
      slowMsgTimerRef.current = null;
    }
    setShowSlowMsg(false);
  };

  if (user) {
    return <Navigate to="/daily" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!name.trim()) {
      setError('Please provide your name.');
      return;
    }
    if (!emailRegex.test(email.trim())) {
      setError('Please provide a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    setLoading(true);
    slowMsgTimerRef.current = setTimeout(() => {
      setShowSlowMsg(true);
    }, 5000);
    try {
      await api.post('/auth/register', {
        name: name.trim(),
        email: email.trim(),
        password
      });
      clearSlowMsgTimer();
      navigate('/login', {
        state: { registered: true, email: email.trim() }
      });
    } catch (err) {
      clearSlowMsgTimer();
      setError(
        err.response?.data?.error || 'Registration failed. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      badge="JOIN FOR FREE"
      headline="Think. Pick. Compare."
      subtext="Create an account to vote on a daily what-if, explore categories and ask AI any what-if scenario."
    >
      <h1 className="font-heading text-2xl font-bold text-[#F5F5F5] mb-2 text-center">
        Create your account
      </h1>
      <p className="font-body text-sm text-[#A1A1AA] mb-6 text-center">
        Vote on daily what-ifs and join the community
      </p>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block font-mono text-[11px] uppercase tracking-widest text-[#A1A1AA] mb-2">
            Name
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full h-11 rounded-lg bg-[#0A0A0A] border border-white/20 text-[#F5F5F5] px-4 text-base lg:text-sm focus:outline-none focus:border-[#f2a93b] transition font-body"
          />
        </div>

        <div>
          <label className="block font-mono text-[11px] uppercase tracking-widest text-[#A1A1AA] mb-2">
            Email
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full h-11 rounded-lg bg-[#0A0A0A] border border-white/20 text-[#F5F5F5] px-4 text-base lg:text-sm focus:outline-none focus:border-[#f2a93b] transition font-body"
          />
        </div>

        <div>
          <div className="flex justify-between items-center mb-2">
            <label className="block font-mono text-[11px] uppercase tracking-widest text-[#A1A1AA]">
              Password
            </label>
            <span className="font-mono text-[11px] text-[#A1A1AA]">
              At least 6 characters
            </span>
          </div>
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full h-11 rounded-lg bg-[#0A0A0A] border border-white/20 text-[#F5F5F5] px-4 pr-16 text-base lg:text-sm focus:outline-none focus:border-[#f2a93b] transition font-body"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 font-mono text-xs uppercase tracking-widest text-[#A1A1AA] hover:text-[#f2a93b] transition h-11 flex items-center cursor-pointer"
            >
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </div>
        </div>

        {error && (
          <p className="font-mono text-xs text-red-400 tracking-wide">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full h-11 rounded-lg bg-[#f2a93b] hover:bg-[#d9922b] text-[#000000] font-body text-xs uppercase tracking-widest font-semibold px-6 transition disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer inline-flex items-center justify-center gap-2"
        >
          {loading && (
            <span
              aria-hidden="true"
              className="h-4 w-4 shrink-0 rounded-full border-2 border-white/30 border-t-white animate-spin motion-reduce:animate-none"
            />
          )}
          {loading ? 'Creating account...' : 'Create Account'}
        </button>

        <p
          className={`min-h-[1.25rem] text-sm text-center text-slate-400 transition-all duration-500 motion-reduce:transition-none ${
            showSlowMsg ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'
          }`}
        >
          Connecting to server, this can take a moment…
        </p>
      </form>

      <p className="mt-6 font-body text-xs text-[#A1A1AA] text-center">
        Already have an account?{' '}
        <Link
          to="/login"
          className="text-[#f2a93b] transition-colors duration-200 hover:text-[#FFB52E] no-underline font-mono uppercase tracking-widest ml-1"
        >
          Login
        </Link>
      </p>

      <p className="mt-3 font-body text-[11px] text-[#A1A1AA] text-center">
        By creating an account, you agree to our{' '}
        <Link to="/terms" className="text-[#f2a93b] transition-colors duration-200 hover:text-[#FFB52E] no-underline">
          Terms
        </Link>{' '}
        and{' '}
        <Link to="/privacy" className="text-[#f2a93b] transition-colors duration-200 hover:text-[#FFB52E] no-underline">
          Privacy Policy
        </Link>
        .
      </p>
    </AuthLayout>
  );
};

export default Register;
