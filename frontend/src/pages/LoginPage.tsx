import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Sparkles,
  Lock,
  User,
  Mail,
  ShieldCheck,
  X,
  Eye,
  EyeOff,
  ArrowLeft,
  KeyRound,
  CheckCircle2
} from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';
import { api } from '../services/api';

type AuthView = 'login' | 'forgot' | 'reset';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { login, isLoading } = useAuthStore();

  const [currentView, setCurrentView] = useState<AuthView>('login');

  // Login form state
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('admin123');
  const [showPassword, setShowPassword] = useState(false);

  // Forgot password state
  const [forgotEmail, setForgotEmail] = useState('');
  const [isForgotLoading, setIsForgotLoading] = useState(false);
  const [forgotSuccess, setForgotSuccess] = useState<string | null>(null);

  // Reset password state
  const [resetToken, setResetToken] = useState(searchParams.get('resetToken') || '');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isResetLoading, setIsResetLoading] = useState(false);
  const [resetSuccess, setResetSuccess] = useState<string | null>(null);

  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const urlToken = searchParams.get('resetToken');
    if (urlToken) {
      setResetToken(urlToken);
      setCurrentView('reset');
    }
  }, [searchParams]);

  // Auto-dismiss errors after 6 seconds
  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => setError(null), 6000);
      return () => clearTimeout(timer);
    }
  }, [error]);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await login({ username, password });
      navigate('/');
    } catch (err: any) {
      setError(err.message || 'Authentication failed. Please verify credentials.');
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setForgotSuccess(null);

    if (!forgotEmail || !forgotEmail.trim()) {
      setError('Please enter your registered email address.');
      return;
    }

    try {
      setIsForgotLoading(true);
      const res = await api.auth.forgotPassword(forgotEmail.trim());
      setForgotSuccess(res.message);

      // If backend returns a resetToken directly for convenience, populate it
      if (res.resetToken) {
        setResetToken(res.resetToken);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to process password recovery request.');
    } finally {
      setIsForgotLoading(false);
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResetSuccess(null);

    if (!resetToken.trim()) {
      setError('Password reset token is required.');
      return;
    }

    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters long.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match. Please verify.');
      return;
    }

    try {
      setIsResetLoading(true);
      const res = await api.auth.resetPassword({
        token: resetToken.trim(),
        newPassword
      });
      setResetSuccess(res.message);
      setTimeout(() => {
        setCurrentView('login');
        setPassword('');
        setResetSuccess(null);
      }, 3000);
    } catch (err: any) {
      setError(err.message || 'Failed to reset password. The link or token may be expired.');
    } finally {
      setIsResetLoading(false);
    }
  };

  const setDemoUser = (userRole: 'admin' | 'manager' | 'cashier') => {
    setError(null);
    if (userRole === 'admin') {
      setUsername('admin');
      setPassword('admin123');
    } else if (userRole === 'manager') {
      setUsername('manager');
      setPassword('manager123');
    } else {
      setUsername('cashier');
      setPassword('cashier123');
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 p-4 relative overflow-hidden transition-colors">
      {/* Ambient background glows */}
      <div className="absolute top-1/4 left-1/3 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/3 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative w-full max-w-md bg-slate-900/80 border border-slate-800 rounded-3xl p-8 shadow-2xl backdrop-blur-xl">
        {/* Brand Header */}
        <div className="text-center mb-8">
          <div className="inline-flex w-14 h-14 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-400 items-center justify-center shadow-lg shadow-emerald-500/25 mb-4">
            <Sparkles className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Insight<span className="text-emerald-400">Cart</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1.5">
            Intelligent POS & Sales Management System
          </p>
        </div>

        {/* Global Error Banner */}
        {error && (
          <div className="mb-5 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-medium flex items-center justify-between gap-2 animate-in fade-in">
            <div className="flex items-center gap-2 min-w-0">
              <ShieldCheck className="w-4 h-4 shrink-0 text-rose-400" />
              <span className="truncate">{error}</span>
            </div>
            <button
              type="button"
              onClick={() => setError(null)}
              className="p-1 rounded text-rose-400 hover:text-rose-200 hover:bg-rose-500/20 transition-colors shrink-0"
              title="Dismiss"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* VIEW 1: LOGIN FORM */}
        {currentView === 'login' && (
          <>
            {/* Demo User Switcher */}
            <div className="mb-6 p-3 bg-slate-800/60 border border-slate-750 rounded-xl">
              <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2 text-center">
                Quick Demo Login Switcher
              </p>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setDemoUser('admin')}
                  className={`px-2 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    username === 'admin'
                      ? 'bg-purple-600/30 text-purple-300 border border-purple-500/50 shadow-sm'
                      : 'bg-slate-800 text-slate-400 hover:text-slate-200 border border-slate-700'
                  }`}
                >
                  👑 Admin
                </button>
                <button
                  type="button"
                  onClick={() => setDemoUser('manager')}
                  className={`px-2 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    username === 'manager'
                      ? 'bg-blue-600/30 text-blue-300 border border-blue-500/50 shadow-sm'
                      : 'bg-slate-800 text-slate-400 hover:text-slate-200 border border-slate-700'
                  }`}
                >
                  💼 Manager
                </button>
                <button
                  type="button"
                  onClick={() => setDemoUser('cashier')}
                  className={`px-2 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    username === 'cashier'
                      ? 'bg-emerald-600/30 text-emerald-300 border border-emerald-500/50 shadow-sm'
                      : 'bg-slate-800 text-slate-400 hover:text-slate-200 border border-slate-700'
                  }`}
                >
                  🧾 Cashier
                </button>
              </div>
            </div>

            {/* Login Form */}
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <Input
                label="Username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter username"
                icon={<User className="w-4 h-4" />}
                required
              />

              <div className="space-y-1">
                <Input
                  label="Password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  icon={<Lock className="w-4 h-4" />}
                  rightElement={
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="text-slate-400 hover:text-slate-200 focus:outline-none transition-colors"
                      title={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  }
                  required
                />

                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setCurrentView('forgot');
                    }}
                    className="text-xs text-emerald-400 hover:text-emerald-300 transition-colors font-medium hover:underline"
                  >
                    Forgot Password?
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                size="lg"
                isLoading={isLoading}
                className="w-full mt-2 font-semibold shadow-lg shadow-emerald-500/20"
              >
                Sign In to InsightCart
              </Button>
            </form>
          </>
        )}

        {/* VIEW 2: FORGOT PASSWORD */}
        {currentView === 'forgot' && (
          <div className="space-y-4 animate-in fade-in">
            <div className="text-left mb-2">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-emerald-400" />
                Password Recovery
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Enter your registered email address to receive password reset instructions.
              </p>
            </div>

            {forgotSuccess ? (
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-medium space-y-2">
                  <div className="flex items-center gap-2 font-semibold text-emerald-400">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>Request Submitted</span>
                  </div>
                  <p>{forgotSuccess}</p>
                </div>

                {resetToken && (
                  <Button
                    type="button"
                    onClick={() => setCurrentView('reset')}
                    className="w-full"
                  >
                    Proceed to Create New Password
                  </Button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setCurrentView('login');
                    setForgotSuccess(null);
                  }}
                  className="w-full flex items-center justify-center gap-1.5 py-2 text-xs font-semibold text-slate-400 hover:text-slate-200 transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back to Sign In
                </button>
              </div>
            ) : (
              <form onSubmit={handleForgotSubmit} className="space-y-4">
                <Input
                  label="Registered Email"
                  type="email"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  placeholder="admin@insightcart.local"
                  icon={<Mail className="w-4 h-4" />}
                  required
                />

                <Button
                  type="submit"
                  size="lg"
                  isLoading={isForgotLoading}
                  className="w-full font-semibold"
                >
                  Send Reset Link
                </Button>

                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setCurrentView('login');
                  }}
                  className="w-full flex items-center justify-center gap-1.5 py-2 text-xs font-semibold text-slate-400 hover:text-slate-200 transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back to Sign In
                </button>
              </form>
            )}
          </div>
        )}

        {/* VIEW 3: RESET PASSWORD FORM */}
        {currentView === 'reset' && (
          <div className="space-y-4 animate-in fade-in">
            <div className="text-left mb-2">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Lock className="w-4 h-4 text-emerald-400" />
                Create New Password
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Enter your security token and choose a new password.
              </p>
            </div>

            {resetSuccess ? (
              <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-medium space-y-3">
                <div className="flex items-center gap-2 font-semibold text-emerald-400">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Password Reset Completed</span>
                </div>
                <p>{resetSuccess}</p>
                <p className="text-slate-400 text-[11px]">Redirecting to Sign In...</p>
              </div>
            ) : (
              <form onSubmit={handleResetSubmit} className="space-y-4">
                <Input
                  label="Reset Token"
                  type="text"
                  value={resetToken}
                  onChange={(e) => setResetToken(e.target.value)}
                  placeholder="Paste secure token"
                  icon={<KeyRound className="w-4 h-4" />}
                  required
                />

                <Input
                  label="New Password"
                  type={showNewPassword ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  icon={<Lock className="w-4 h-4" />}
                  rightElement={
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="text-slate-400 hover:text-slate-200 focus:outline-none transition-colors"
                      title={showNewPassword ? 'Hide password' : 'Show password'}
                    >
                      {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  }
                  required
                />

                <Input
                  label="Confirm New Password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  icon={<Lock className="w-4 h-4" />}
                  rightElement={
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="text-slate-400 hover:text-slate-200 focus:outline-none transition-colors"
                      title={showConfirmPassword ? 'Hide password' : 'Show password'}
                    >
                      {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  }
                  required
                />

                <Button
                  type="submit"
                  size="lg"
                  isLoading={isResetLoading}
                  className="w-full font-semibold"
                >
                  Save New Password
                </Button>

                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setCurrentView('login');
                  }}
                  className="w-full flex items-center justify-center gap-1.5 py-2 text-xs font-semibold text-slate-400 hover:text-slate-200 transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back to Sign In
                </button>
              </form>
            )}
          </div>
        )}

        <p className="text-center text-[11px] text-slate-400 mt-6">
          Encrypted Local SQLite Database • Role Based Access Control
        </p>
      </div>
    </div>
  );
};
