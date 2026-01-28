
import React, { useState } from 'react';
import { X, Mail, Lock, User, Smartphone, ArrowRight, ShieldCheck, MailCheck } from 'lucide-react';
import { UserRole, User as UserType, AccountStatus } from '../types';
import { db } from '../services/database';
import { supabase } from '../services/supabase';

interface AuthModalProps {
  onClose: () => void;
  onLogin: (user: UserType) => void;
}

const AuthModal: React.FC<AuthModalProps> = ({ onClose, onLogin }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [role, setRole] = useState<UserRole>(UserRole.CLIENT);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsVerification, setNeedsVerification] = useState(false);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      if (isLogin) {
        const { data, error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (signInError) throw signInError;

        if (data.user) {
          // Fetch profile
          let profile = await db.syncCurrentUser(data.user.id);
          
          // Fallback: If auth succeeded but profile missing (edge case)
          if (!profile) {
            const tempUser = createProfileObject(data.user.id, data.user.email!, role);
            await db.updateUser(tempUser);
            profile = tempUser;
          }

          onLogin(profile);
          onClose();
        }
      } else {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { role: role }
          }
        });

        if (signUpError) throw signUpError;

        if (data.user) {
          // Create initial profile in profiles table
          const newUser = createProfileObject(data.user.id, email, role);
          await db.updateUser(newUser);

          // Check if session exists (auto-login enabled) or if verification is required
          if (data.session) {
            onLogin(newUser);
            onClose();
          } else {
            setNeedsVerification(true);
          }
        }
      }
    } catch (err: any) {
      setError(err.message || "An authentication error occurred.");
    } finally {
      setIsLoading(false);
    }
  };

  // Added missing status property to match User interface
  const createProfileObject = (id: string, userEmail: string, userRole: UserRole): UserType => ({
    id: id,
    email: userEmail,
    name: userEmail.split('@')[0],
    role: userRole,
    status: AccountStatus.PENDING,
    avatar: `https://i.pravatar.cc/150?u=${id}`,
    location: 'Srinagar',
    rating: 5,
    isVerified: true,
    isIdentityVerified: false,
    walletBalance: 0,
    totalEarnings: 0,
    jobsCompleted: 0,
    skills: userRole === UserRole.FREELANCER ? ['General Service'] : [],
    bio: 'ValleyJobs professional user.',
    joinedDate: new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
    reviews: []
  });

  if (needsVerification) {
    return (
      <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
        <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-[48px] p-12 text-center shadow-2xl relative border border-white/10">
          <button onClick={onClose} className="absolute top-8 right-8 text-slate-400 hover:text-slate-600 dark:hover:text-white transition-all"><X size={24} /></button>
          <div className="w-20 h-20 bg-chinar/10 text-chinar rounded-[28px] flex items-center justify-center mx-auto mb-8 shadow-inner">
            <MailCheck size={40} />
          </div>
          <h2 className="text-3xl font-black text-slate-900 dark:text-white mb-4">Check Your Email</h2>
          <p className="text-slate-500 dark:text-slate-400 mb-10 font-medium">We've sent a verification link to <br/><strong className="text-chinar dark:text-saffron">{email}</strong>. Please confirm your account to continue.</p>
          <button 
            onClick={() => setIsLogin(true)}
            className="w-full bg-chinar text-white py-5 rounded-[24px] font-black hover:bg-chinar/90 transition-all uppercase tracking-widest text-xs"
          >
            Back to Sign In
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
      <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-[48px] overflow-hidden shadow-2xl relative flex flex-col border border-white/10">
        <button onClick={onClose} className="absolute top-8 right-8 text-white/50 hover:text-white z-20 p-2 hover:bg-white/10 rounded-full transition-all"><X size={24} /></button>
        
        <div className="kashmiri-gradient p-12 text-white shrink-0">
          <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center mb-6"><ShieldCheck size={28}/></div>
          <h2 className="text-4xl font-black tracking-tight mb-2 leading-none">{isLogin ? 'Welcome Back' : 'Join the Valley'}</h2>
          <p className="text-white/70 text-sm font-medium italic">{isLogin ? 'Sign in to access your secure workspace.' : 'Start your professional journey in Kashmir.'}</p>
        </div>

        <form onSubmit={handleAuth} className="p-12 space-y-8">
          {error && (
            <div className="bg-red-50 dark:bg-red-900/20 text-red-500 p-4 rounded-2xl text-xs font-bold border border-red-100 dark:border-red-900/30">
              {error}
            </div>
          )}

          {!isLogin && (
            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4">I want to...</label>
              <div className="grid grid-cols-2 gap-4">
                <button 
                  type="button"
                  onClick={() => setRole(UserRole.CLIENT)}
                  className={`py-4 rounded-2xl border-2 font-black text-[10px] uppercase tracking-widest transition-all ${role === UserRole.CLIENT ? 'border-chinar bg-chinar/5 text-chinar' : 'border-slate-100 dark:border-slate-800 text-slate-400'}`}
                >
                  Hire Talent
                </button>
                <button 
                  type="button"
                  onClick={() => setRole(UserRole.FREELANCER)}
                  className={`py-4 rounded-2xl border-2 font-black text-[10px] uppercase tracking-widest transition-all ${role === UserRole.FREELANCER ? 'border-chinar bg-chinar/5 text-chinar' : 'border-slate-100 dark:border-slate-800 text-slate-400'}`}
                >
                  Find Work
                </button>
              </div>
            </div>
          )}

          <div className="space-y-4">
            <div className="relative group">
              <Mail className="absolute left-5 top-5 text-slate-300 group-focus-within:text-chinar transition-colors" size={20} />
              <input 
                type="email" 
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email Address" 
                className="w-full pl-14 pr-6 py-5 bg-slate-50 dark:bg-slate-800 border-none rounded-2xl focus:ring-4 focus:ring-chinar/10 outline-none text-slate-700 dark:text-white font-bold transition-all" 
              />
            </div>
            <div className="relative group">
              <Lock className="absolute left-5 top-5 text-slate-300 group-focus-within:text-chinar transition-colors" size={20} />
              <input 
                type="password" 
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Secure Password" 
                className="w-full pl-14 pr-6 py-5 bg-slate-50 dark:bg-slate-800 border-none rounded-2xl focus:ring-4 focus:ring-chinar/10 outline-none text-slate-700 dark:text-white font-bold transition-all" 
              />
            </div>
          </div>

          <button 
            type="submit" 
            disabled={isLoading}
            className="w-full bg-chinar text-white py-5 rounded-[24px] font-black hover:bg-chinar/90 transition-all flex items-center justify-center gap-3 shadow-2xl shadow-chinar/20 uppercase tracking-widest text-xs active:scale-95 disabled:opacity-50"
          >
            {isLoading ? 'Processing...' : isLogin ? 'Secure Sign In' : 'Create Account'} <ArrowRight size={20} />
          </button>

          <div className="pt-4 text-center">
            <button 
              type="button"
              onClick={() => setIsLogin(!isLogin)}
              className="text-[10px] font-black text-slate-400 hover:text-chinar uppercase tracking-widest transition-colors"
            >
              {isLogin ? "New to ValleyJobs? Join Now" : "Already registered? Sign In"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AuthModal;
