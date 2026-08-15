import React, { useState } from 'react';
import { 
  X, Mail, Lock, User, ArrowRight, 
  ShieldCheck, CheckCircle2
} from 'lucide-react';
import { Logo } from './Logo';
import { User as UserType } from '../types';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthSuccess: (user: UserType) => void;
  title?: string;
  description?: string;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  onAuthSuccess,
  title,
  description
}) => {
  const [isSignUp, setIsSignUp] = useState<boolean>(false);
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [name, setName] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    const endpoint = isSignUp ? '/api/auth/signup' : '/api/auth/login';
    const payload = isSignUp ? { email, password, name } : { email, password };

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();

      if (!res.ok || data.error) {
        throw new Error(data.error || 'Authentication failed');
      }

      if (data.user) {
        onAuthSuccess(data.user);
        onClose();
      }
    } catch (err: any) {
      setError(err.message || 'An error occurred. Please check your credentials and try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 select-none">
      <div className="w-full max-w-md bg-[#212121] border border-[#2F2F2F] rounded-3xl shadow-2xl overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-6 py-5 border-b border-[#2F2F2F] flex items-center justify-between bg-[#171717]">
          <div className="flex items-center gap-2.5">
            <Logo size="sm" />
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-[#8E8E93] hover:text-white hover:bg-[#2F2F2F] rounded-lg transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Container */}
        <div className="p-6 space-y-5">
          <div className="text-center space-y-1.5">
            <h2 className="text-xl font-bold text-white tracking-tight">
              {title || (isSignUp ? 'Create your account' : 'Welcome back')}
            </h2>
            <p className="text-xs text-[#A1A1AA] leading-relaxed">
              {description || (isSignUp 
                ? 'Sign up with your email to start chatting and generating live web applications.' 
                : 'Log in with your email to access your conversations and history.')}
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-400 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {isSignUp && (
              <div className="space-y-1.5">
                <label className="text-[11px] font-medium text-[#A1A1AA] uppercase tracking-wider">Full Name</label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="John Doe"
                    className="w-full bg-[#171717] border border-[#2F2F2F] rounded-xl pl-9 pr-3 py-2.5 text-xs text-[#E4E4E7] placeholder-[#71717A] focus:outline-none focus:border-white font-sans transition-colors"
                  />
                  <User className="w-3.5 h-3.5 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-[11px] font-medium text-[#A1A1AA] uppercase tracking-wider">Email Address</label>
              <div className="relative">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full bg-[#171717] border border-[#2F2F2F] rounded-xl pl-9 pr-3 py-2.5 text-xs text-[#E4E4E7] placeholder-[#71717A] focus:outline-none focus:border-white font-sans transition-colors"
                />
                <Mail className="w-3.5 h-3.5 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-medium text-[#A1A1AA] uppercase tracking-wider">Password</label>
              <div className="relative">
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-[#171717] border border-[#2F2F2F] rounded-xl pl-9 pr-3 py-2.5 text-xs text-[#E4E4E7] placeholder-[#71717A] focus:outline-none focus:border-white font-sans transition-colors"
                />
                <Lock className="w-3.5 h-3.5 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
              {isSignUp && (
                <p className="text-[10px] text-[#71717A]">Must be at least 6 characters</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-2.5 px-4 bg-white hover:bg-neutral-200 text-black font-semibold rounded-xl text-xs flex items-center justify-center gap-2 transition-all shadow-md mt-3 cursor-pointer disabled:opacity-50"
            >
              {isLoading ? (
                <span>Please wait...</span>
              ) : (
                <>
                  <span>{isSignUp ? 'Sign Up' : 'Log In'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </form>

          {/* Toggle between Login and Signup */}
          <div className="pt-2 text-center border-t border-[#2F2F2F] text-xs text-[#A1A1AA]">
            {isSignUp ? (
              <p>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => { setIsSignUp(false); setError(''); }}
                  className="text-white hover:underline font-semibold ml-1"
                >
                  Log In
                </button>
              </p>
            ) : (
              <p>
                Don't have an account?{' '}
                <button
                  type="button"
                  onClick={() => { setIsSignUp(true); setError(''); }}
                  className="text-white hover:underline font-semibold ml-1"
                >
                  Sign Up
                </button>
              </p>
            )}
          </div>
        </div>

        {/* Footer info */}
        <div className="px-6 py-3 bg-[#171717] border-t border-[#2F2F2F] flex items-center justify-center gap-1.5 text-[10px] text-[#71717A]">
          <ShieldCheck className="w-3 h-3 text-emerald-400" />
          <span>Secure encrypted authentication</span>
        </div>
      </div>
    </div>
  );
};
