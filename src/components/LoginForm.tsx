import React, { useState } from 'react';
import { AppUser, authService } from '../lib/authService';
import { 
  Lock, 
  Mail, 
  KeyRound, 
  AlertCircle, 
  ArrowRight, 
  ShieldCheck, 
  Eye, 
  EyeOff, 
  Wifi, 
  Sparkles,
  Info
} from 'lucide-react';
import { isSupabaseConfigured } from '../lib/supabase';

interface LoginFormProps {
  onLoginSuccess: (user: AppUser) => void;
  onNavigateToSubmit: () => void;
}

export const LoginForm: React.FC<LoginFormProps> = ({
  onLoginSuccess,
  onNavigateToSubmit,
}) => {
  const [email, setEmail] = useState('adityajogdand15@gmail.com');
  const [password, setPassword] = useState('123456');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setErrorMessage('Please enter your agent email address.');
      return;
    }
    if (!password) {
      setErrorMessage('Please enter your password.');
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    try {
      const result = await authService.login(email, password);
      if (result.error) {
        setErrorMessage(result.error);
      } else if (result.user) {
        onLoginSuccess(result.user);
      }
    } catch (err: any) {
      console.error('Login error:', err);
      setErrorMessage(err.message || 'An unexpected error occurred during login.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleFillTestCredentials = () => {
    setEmail('adityajogdand15@gmail.com');
    setPassword('123456');
    setErrorMessage(null);
  };

  return (
    <div className="max-w-md mx-auto py-12 px-4 sm:px-6 animate-in fade-in zoom-in-95 duration-200">
      {/* Header card */}
      <div className="text-center mb-6">
        <div className="w-14 h-14 bg-blue-600 text-white rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-md">
          <Lock className="w-7 h-7" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Resolver Team Login
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 mt-1">
          Authentication required to view and resolve broadband customer tickets.
        </p>
      </div>

      {/* Login Form Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-5">
        {errorMessage && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-start space-x-2.5 animate-in fade-in">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-[11px] uppercase tracking-wider text-red-900">Authentication Failed</p>
              <p className="mt-0.5">{errorMessage}</p>
            </div>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          {/* Email Field */}
          <div>
            <label htmlFor="login-email" className="block text-xs font-bold text-slate-800 mb-1.5 uppercase tracking-wider">
              Staff Email Address <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="adityajogdand15@gmail.com"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-slate-900 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors shadow-2xs"
                required
                autoComplete="email"
              />
            </div>
          </div>

          {/* Password Field */}
          <div>
            <label htmlFor="login-password" className="block text-xs font-bold text-slate-800 mb-1.5 uppercase tracking-wider">
              Password <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••"
                className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-300 text-slate-900 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors shadow-2xs"
                required
                autoComplete="current-password"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Quick fill credentials chip */}
          <div className="flex items-center justify-between text-[11px] pt-1">
            <span className="text-slate-500">Demo / Supabase Auth:</span>
            <button
              type="button"
              onClick={handleFillTestCredentials}
              className="text-blue-600 hover:text-blue-800 font-semibold underline underline-offset-2 cursor-pointer"
            >
              Fill adityajogdand15@gmail.com
            </button>
          </div>

          {/* Submit button */}
          <button
            id="btn-login-submit"
            type="submit"
            disabled={isLoading}
            className="w-full flex items-center justify-center space-x-2 py-3 px-6 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold text-sm shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 cursor-pointer mt-2"
          >
            {isLoading ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Signing in...</span>
              </>
            ) : (
              <>
                <span>Log in</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {/* Informational Callout */}
        <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-600 space-y-1">
          <div className="flex items-center space-x-1.5 font-semibold text-slate-800">
            <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
            <span>Staff Access Only</span>
          </div>
          <p className="text-[11px] leading-relaxed text-slate-500">
            Customer ticket submission (Screen 1) is public and does not require an account. This login protects the administrative resolution queue.
          </p>
        </div>

        {/* Link back to Submit Ticket */}
        <div className="text-center pt-1 border-t border-slate-100">
          <button
            type="button"
            onClick={onNavigateToSubmit}
            className="text-xs text-slate-500 hover:text-slate-800 font-medium transition-colors cursor-pointer"
          >
            ← Back to Customer Submit Form
          </button>
        </div>
      </div>
    </div>
  );
};
