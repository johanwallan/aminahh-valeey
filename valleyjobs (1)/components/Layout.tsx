
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  Bell, 
  User as UserIcon, 
  Home,
  LogOut,
  LayoutDashboard,
  Moon,
  Sun,
  Menu,
  X,
  ShieldCheck,
  Briefcase,
  CheckCheck,
  CreditCard,
  MessageCircle,
  Package,
  AlertCircle,
  Trash2,
  Users
} from 'lucide-react';
import { UserRole, Language, Notification } from '../types';
import { db } from '../services/database';

interface LayoutProps {
  children: React.ReactNode;
  userRole?: UserRole;
  currentUserId?: string;
  isVerified?: boolean;
  onLogout: () => void;
  onOpenAuth: () => void;
  onNavigate: (path: 'home' | 'profile' | 'post-job' | 'services' | 'dashboard' | 'admin' | 'settings' | 'community') => void;
  currentPath: string;
}

const Layout: React.FC<LayoutProps> = ({ 
  children, 
  userRole, 
  currentUserId,
  onLogout, 
  onOpenAuth, 
  onNavigate,
  currentPath
}) => {
  const [isDark, setIsDark] = useState(() => localStorage.getItem('theme') === 'dark');
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  
  const MASTER_ADMIN_ID = '7417df65-9a7a-48a8-b4aa-96fac5266dd9';

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isDark) document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
  }, [isDark]);

  useEffect(() => {
    if (currentUserId) {
      const load = () => setNotifications(db.getNotifications(currentUserId));
      load();
      const int = setInterval(load, 5000);
      return () => clearInterval(int);
    }
  }, [currentUserId]);

  useEffect(() => {
    const clickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setIsNotifOpen(false);
    };
    document.addEventListener('mousedown', clickOutside);
    return () => document.removeEventListener('mousedown', clickOutside);
  }, []);

  const navItems = [
    { label: 'Explore', path: 'home', icon: Home },
    { label: 'Services', path: 'services', icon: Briefcase },
    { label: 'Community', path: 'community', icon: Users },
    { label: 'Dashboard', path: 'dashboard', icon: LayoutDashboard, auth: true },
    { label: 'Admin', path: 'admin', icon: ShieldCheck, auth: true, adminOnly: true },
  ];

  const filteredNavItems = navItems.filter(item => {
    if (item.auth && !currentUserId) return false;
    if (item.adminOnly && (currentUserId !== MASTER_ADMIN_ID)) return false;
    return true;
  });

  const unreadCount = useMemo(() => notifications.filter(n => !n.read).length, [notifications]);

  return (
    <div className="min-h-screen flex flex-col bg-gray-50 dark:bg-slate-950 transition-colors duration-300">
      <header className="sticky top-0 z-[100] bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-100 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-20">
            <div className="flex items-center gap-4 cursor-pointer" onClick={() => onNavigate('home')}>
              <div className="w-10 h-10 kashmiri-gradient rounded-xl flex items-center justify-center text-white shadow-lg">
                <ShieldCheck size={20} />
              </div>
              <h1 className="text-xl font-black text-chinar dark:text-white">ValleyJobs</h1>
            </div>

            <nav className="hidden lg:flex items-center space-x-10">
              {filteredNavItems.map((item) => (
                <button 
                  key={item.path}
                  onClick={() => onNavigate(item.path as any)}
                  className={`text-xs font-black uppercase tracking-widest transition-all ${currentPath === item.path ? 'text-chinar dark:text-saffron' : 'text-slate-400 hover:text-slate-900'}`}
                >
                  {item.label}
                </button>
              ))}
            </nav>

            <div className="flex items-center gap-4">
              <button onClick={() => setIsDark(!isDark)} className="p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl">
                {isDark ? <Sun size={20} /> : <Moon size={20} />}
              </button>
              
              {currentUserId && (
                <div className="relative" ref={notifRef}>
                  <button 
                    onClick={() => setIsNotifOpen(!isNotifOpen)}
                    className={`p-2 rounded-xl transition-all ${unreadCount > 0 ? 'text-chinar' : 'text-slate-400'}`}
                  >
                    <Bell size={22} />
                    {unreadCount > 0 && (
                      <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-[8px] font-black rounded-full flex items-center justify-center border-2 border-white dark:border-slate-900">
                        {unreadCount}
                      </span>
                    )}
                  </button>

                  {isNotifOpen && (
                    <div className="absolute top-full right-0 mt-3 w-80 bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-100 dark:border-slate-800 overflow-hidden animate-in fade-in slide-in-from-top-2">
                      <div className="p-6 border-b border-slate-50 dark:border-slate-800 flex justify-between items-center">
                        <span className="text-xs font-black uppercase tracking-widest">Notifications</span>
                        <button onClick={() => db.markAllNotificationsRead(currentUserId)} className="text-[10px] font-black text-chinar uppercase tracking-widest">Clear All</button>
                      </div>
                      <div className="max-h-96 overflow-y-auto divide-y divide-slate-50 dark:divide-slate-800">
                        {notifications.length > 0 ? notifications.map(n => (
                          <div key={n.id} className={`p-5 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors ${!n.read ? 'bg-chinar/5' : ''}`}>
                            <div className="flex gap-3">
                              <div className="mt-1"><AlertCircle size={14} className="text-chinar" /></div>
                              <div className="flex-1">
                                <p className="text-xs font-black mb-1">{n.title}</p>
                                <p className="text-[11px] text-slate-500 font-medium leading-relaxed">{n.message}</p>
                                <p className="text-[9px] text-slate-300 font-bold mt-2 uppercase">{new Date(n.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                              </div>
                            </div>
                          </div>
                        )) : (
                          <div className="p-10 text-center text-slate-400 text-[10px] font-black uppercase tracking-widest">No New Alerts</div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {currentUserId ? (
                <div className="flex items-center gap-3 pl-4 border-l border-slate-100 dark:border-slate-800">
                  <button onClick={() => onNavigate('dashboard')} className={`w-10 h-10 rounded-full bg-slate-100 border-2 transition-all ${currentPath === 'dashboard' ? 'border-chinar scale-110 shadow-lg' : 'border-white'}`}>
                    <img src={`https://i.pravatar.cc/64?u=${currentUserId}`} alt="Avatar" className="rounded-full" />
                  </button>
                  <button onClick={onLogout} className="p-2 text-slate-400 hover:text-red-500 transition-all rounded-xl">
                    <LogOut size={20} />
                  </button>
                </div>
              ) : (
                <button onClick={onOpenAuth} className="bg-chinar text-white px-6 py-2 rounded-xl font-black tracking-widest uppercase text-[10px]">Sign In</button>
              )}
              <button onClick={() => setIsMenuOpen(true)} className="lg:hidden p-2 text-slate-600"><Menu size={24} /></button>
            </div>
          </div>
        </div>
      </header>

      {isMenuOpen && (
        <div className="fixed inset-0 z-[100] lg:hidden">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setIsMenuOpen(false)}></div>
          <div className="absolute right-0 top-0 bottom-0 w-80 bg-white dark:bg-slate-900 shadow-2xl p-8">
            <div className="flex justify-between items-center mb-12">
              <span className="text-xl font-black">Menu</span>
              <button onClick={() => setIsMenuOpen(false)}><X size={24} /></button>
            </div>
            <div className="space-y-4">
              {filteredNavItems.map((item) => (
                <button 
                  key={item.path}
                  onClick={() => { onNavigate(item.path as any); setIsMenuOpen(false); }}
                  className="flex items-center gap-4 w-full p-4 rounded-2xl hover:bg-slate-50 text-slate-600 font-bold"
                >
                  <item.icon size={20} className="text-chinar" />
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      <main className="flex-1">{children}</main>
      <footer className="bg-slate-950 text-white py-10 px-8 text-center text-[10px] font-black uppercase tracking-[0.2em] opacity-40">
        © 2024 ValleyJobs • Secure Digital Marketplace Srinagar
      </footer>
    </div>
  );
};

export default Layout;
