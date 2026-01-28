
import React, { useRef, useState, useEffect, useMemo } from 'react';
import { 
  TrendingUp, 
  Briefcase, 
  Clock, 
  CheckCircle, 
  IndianRupee, 
  ShieldCheck,
  X,
  Plus,
  ArrowUpCircle,
  ExternalLink,
  ChevronRight,
  AlertCircle,
  Star,
  Camera,
  User as UserIcon,
  MailCheck,
  Wallet,
  History,
  LayoutGrid,
  FileUp,
  Scale,
  MessageSquare,
  BarChart3,
  Calendar as CalendarIcon,
  Play,
  Square,
  Gift,
  Users,
  FileSignature,
  Save,
  Eye
} from 'lucide-react';
import { User, UserRole, Order, OrderStatus, Transaction, TimeLog, Contract } from '../types';
import { db } from '../services/database';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface DashboardProps {
  user: User;
  orders: Order[];
  onWithdraw?: () => void;
  onCreateService?: () => void;
  onStartVerification?: () => void;
  onReleaseEscrow?: (orderId: string) => void;
  onDeliverOrder?: (orderId: string, prefilledNote?: string) => void;
  onDisputeOrder?: (orderId: string) => void;
  onLeaveReview?: (order: Order) => void;
  onChat?: (targetUserId: string) => void;
}

const Dashboard: React.FC<DashboardProps> = ({ 
  user, 
  orders, 
  onWithdraw, 
  onCreateService,
  onStartVerification,
  onReleaseEscrow,
  onDeliverOrder,
  onDisputeOrder,
  onLeaveReview,
  onChat
}) => {
  const isFreelancer = user.role === UserRole.FREELANCER;
  const [activeTab, setActiveTab] = useState<'active' | 'history' | 'analytics' | 'referrals'>('active');
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isTopUpOpen, setIsTopUpOpen] = useState(false);
  const [topUpAmount, setTopUpAmount] = useState('');
  
  // Time Tracking State
  const [activeTimer, setActiveTimer] = useState<{orderId: string, startTime: number, userId: string} | null>(null);
  const [timeLogs, setTimeLogs] = useState<Record<string, TimeLog[]>>({});
  const [showManualLogModal, setShowManualLogModal] = useState<string | null>(null);
  const [manualLogData, setManualLogData] = useState({ description: '', minutes: '' });
  
  // Counterparty Names State
  const [counterpartyNames, setCounterpartyNames] = useState<Record<string, string>>({});

  const activeOrders = orders.filter(o => o.status !== OrderStatus.COMPLETED && o.status !== OrderStatus.CANCELLED);
  const completedOrders = orders.filter(o => o.status === OrderStatus.COMPLETED);

  useEffect(() => {
    setTransactions(db.getTransactions(user.id));
    const logs: Record<string, TimeLog[]> = {};
    orders.forEach(o => {
      logs[o.id] = db.getTimeLogs(o.id);
    });
    setTimeLogs(logs);

    // Load persisted timer (Securely check user ID)
    const savedTimerStr = localStorage.getItem('vj_active_timer');
    if (savedTimerStr) {
      const savedTimer = JSON.parse(savedTimerStr);
      if (savedTimer.userId === user.id) {
        setActiveTimer(savedTimer);
      } else {
        // Clear stale timer from another user
        localStorage.removeItem('vj_active_timer');
      }
    }

    // Fetch counterparty names
    const fetchNames = async () => {
      const names: Record<string, string> = {};
      for (const order of orders) {
        const idToFetch = user.id === order.clientId ? order.freelancerId : order.clientId;
        if (!names[idToFetch]) {
          const u = await db.getUser(idToFetch);
          if (u) names[idToFetch] = u.name;
        }
      }
      setCounterpartyNames(names);
    };
    fetchNames();
  }, [user.walletBalance, orders, user.id]);

  const handleTopUp = async () => {
    const amt = Number(topUpAmount);
    if (amt > 0) {
      await db.addTransaction(user.id, amt, 'credit', 'Wallet Top-up via simulated gateway');
      setIsTopUpOpen(false);
      setTopUpAmount('');
      alert(`₹${amt} added to your Valley Wallet.`);
    }
  };

  const handleStartTimer = (orderId: string) => {
    const timer = { orderId, startTime: Date.now(), userId: user.id };
    setActiveTimer(timer);
    localStorage.setItem('vj_active_timer', JSON.stringify(timer));
  };

  const handleStopTimer = (orderId: string) => {
    if (activeTimer && activeTimer.orderId === orderId) {
      const durationMs = Date.now() - activeTimer.startTime;
      const durationMin = Math.max(1, Math.round(durationMs / 60000));
      
      const newLog: TimeLog = {
        id: 'TL-' + Date.now(),
        orderId,
        description: 'Live Session',
        durationMinutes: durationMin,
        timestamp: Date.now()
      };
      db.addTimeLog(newLog);
      setTimeLogs(prev => ({
        ...prev,
        [orderId]: [newLog, ...(prev[orderId] || [])]
      }));
      
      setActiveTimer(null);
      localStorage.removeItem('vj_active_timer');
    }
  };

  const handleSaveManualLog = () => {
    if (showManualLogModal && manualLogData.description && manualLogData.minutes) {
      const newLog: TimeLog = {
        id: 'TL-' + Date.now(),
        orderId: showManualLogModal,
        description: manualLogData.description,
        durationMinutes: parseInt(manualLogData.minutes),
        timestamp: Date.now()
      };
      db.addTimeLog(newLog);
      setTimeLogs(prev => ({
        ...prev,
        [showManualLogModal]: [newLog, ...(prev[showManualLogModal] || [])]
      }));
      setShowManualLogModal(null);
      setManualLogData({ description: '', minutes: '' });
    }
  };

  const calculateTotalTime = (logs: TimeLog[]) => {
    if (!logs) return "0h 0m";
    const totalMinutes = logs.reduce((acc, log) => acc + log.durationMinutes, 0);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    return `${hours}h ${minutes}m`;
  };

  const generateDeliveryNote = (orderId: string) => {
    const logs = timeLogs[orderId];
    if (!logs || logs.length === 0) return '';
    const total = calculateTotalTime(logs);
    return `Final Delivery.\n\nTime Log Summary:\nTotal Time: ${total}\n\nWork Items:\n${logs.map(l => `- ${l.description} (${l.durationMinutes}m)`).join('\n')}`;
  };

  const chartData = useMemo(() => {
    const daily: Record<string, number> = {};
    const relevantTx = transactions.filter(t => t.type === 'credit');
    
    if (relevantTx.length === 0) {
      return [{ name: 'Start', total: 0 }, { name: 'Today', total: 0 }];
    }

    relevantTx.forEach(t => {
      const d = new Date(t.timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
      daily[d] = (daily[d] || 0) + t.amount;
    });
    
    return Object.entries(daily)
      .map(([name, total]) => ({ name, total }))
      .sort((a, b) => new Date(a.name).getTime() - new Date(b.name).getTime())
      .slice(-7);
  }, [transactions]);

  const handleCopyReferral = () => {
    if (!user.referralCode) return;
    navigator.clipboard.writeText(user.referralCode);
    alert("Referral code copied! Earn rewards when your friends join.");
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10 animate-in fade-in duration-500">
      {/* Header Profile Section */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-8">
        <div className="flex items-center gap-6">
          <div className="w-24 h-24 rounded-[32px] overflow-hidden border-4 border-white dark:border-slate-800 shadow-2xl relative group">
            <img src={user.avatar} className="w-full h-full object-cover group-hover:scale-110 transition-transform" alt={user.name} />
            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity"><Camera size={24} className="text-white"/></div>
          </div>
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-4xl font-black text-slate-900 dark:text-white tracking-tighter">Salaam, {user.name}!</h1>
              {user.isIdentityVerified && <ShieldCheck className="text-chinar" size={24} />}
            </div>
            <p className="text-slate-500 dark:text-slate-400 font-bold flex items-center gap-2">
               <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span> Professional {isFreelancer ? 'Freelancer' : 'Client'} Workspace
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-4 w-full lg:w-auto">
          <div className="flex-1 lg:flex-none bg-white dark:bg-slate-900 p-2 rounded-[28px] border border-slate-100 dark:border-slate-800 flex items-center gap-6 shadow-sm">
             <div className="pl-6 py-2">
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Valley Wallet</p>
                <p className="text-2xl font-black text-chinar dark:text-saffron flex items-center gap-1">₹{user.walletBalance.toLocaleString()}</p>
             </div>
             <div className="flex gap-2 pr-2">
                <button onClick={() => setIsTopUpOpen(true)} className="p-4 bg-chinar/10 text-chinar rounded-2xl hover:bg-chinar hover:text-white transition-all"><Wallet size={20}/></button>
                <button onClick={onWithdraw} className="p-4 bg-slate-100 dark:bg-slate-800 text-slate-600 rounded-2xl hover:bg-slate-200 transition-all"><ArrowUpCircle size={20}/></button>
             </div>
          </div>
          {isFreelancer && (
            <button onClick={onCreateService} className="flex-1 lg:flex-none bg-chinar text-white px-8 py-5 rounded-[28px] font-black uppercase tracking-widest text-xs shadow-2xl shadow-chinar/20 hover:scale-105 transition-all flex items-center justify-center gap-3">
              <Plus size={18}/> New Listing
            </button>
          )}
        </div>
      </div>

      {/* Tabs Switcher */}
      <div className="bg-slate-100 dark:bg-slate-800 p-1.5 rounded-3xl flex flex-wrap w-fit border border-slate-200 dark:border-slate-700 shadow-inner">
        <button onClick={() => setActiveTab('active')} className={`px-8 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'active' ? 'bg-white dark:bg-slate-900 text-chinar shadow-sm' : 'text-slate-500'}`}>Active Projects</button>
        <button onClick={() => setActiveTab('history')} className={`px-8 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'history' ? 'bg-white dark:bg-slate-900 text-chinar shadow-sm' : 'text-slate-500'}`}>History</button>
        <button onClick={() => setActiveTab('analytics')} className={`px-8 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'analytics' ? 'bg-white dark:bg-slate-900 text-chinar shadow-sm' : 'text-slate-500'}`}>Analytics</button>
        <button onClick={() => setActiveTab('referrals')} className={`px-8 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'referrals' ? 'bg-white dark:bg-slate-900 text-chinar shadow-sm' : 'text-slate-500'}`}>Rewards</button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-8 space-y-10">
          {activeTab === 'active' && (
            <section className="bg-white dark:bg-slate-900 rounded-[40px] border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
              <div className="p-8 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center">
                 <h3 className="font-black text-xl text-slate-900 dark:text-white flex items-center gap-3"><Briefcase className="text-chinar"/> Active Workspace</h3>
                 <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">{activeOrders.length} Running Orders</span>
              </div>
              <div className="divide-y divide-slate-50 dark:divide-slate-800">
                 {activeOrders.length > 0 ? activeOrders.map(order => {
                    const counterpartyId = user.id === order.clientId ? order.freelancerId : order.clientId;
                    return (
                    <div key={order.id} className="p-8 space-y-6 hover:bg-slate-50 dark:hover:bg-slate-800/20 transition-all">
                       <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
                          <div className="flex items-center gap-6">
                            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-inner ${order.status === OrderStatus.DELIVERED ? 'bg-green-50 text-green-600' : order.status === OrderStatus.DISPUTED ? 'bg-red-50 text-red-600' : 'bg-slate-50 dark:bg-slate-800 text-chinar'}`}>
                              {order.status === OrderStatus.DELIVERED ? <CheckCircle size={24}/> : order.status === OrderStatus.DISPUTED ? <Scale size={24}/> : <Clock size={24}/>}
                            </div>
                            <div>
                              <h4 className="font-black text-lg text-slate-900 dark:text-white leading-tight">Order: {order.id}</h4>
                              <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                                {isFreelancer ? 'Client' : 'Professional'}: <span className="text-chinar">{counterpartyNames[counterpartyId] || 'Loading...'}</span>
                              </p>
                              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mt-1">
                                Status: <span className={order.status === OrderStatus.DELIVERED ? 'text-green-600' : order.status === OrderStatus.DISPUTED ? 'text-red-500' : 'text-chinar'}>{order.status}</span>
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-end">
                            <div className="text-right mr-4">
                              <p className="font-black text-xl text-chinar dark:text-saffron">₹{order.amount.toLocaleString()}</p>
                              <span className="text-[9px] font-black uppercase tracking-widest text-slate-400">Escrowed</span>
                            </div>
                            <div className="flex gap-2">
                              {onChat && (
                                <button onClick={() => onChat(counterpartyId)} className="bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-white p-3.5 rounded-2xl hover:bg-chinar hover:text-white transition-all shadow-sm" title="Message"><MessageSquare size={18}/></button>
                              )}
                              
                              {isFreelancer && order.status === OrderStatus.ACTIVE && (
                                <button onClick={() => onDeliverOrder?.(order.id, generateDeliveryNote(order.id))} className="bg-chinar text-white px-6 py-3.5 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-chinar/90 transition-all shadow-xl shadow-chinar/10 active:scale-95">Deliver Work</button>
                              )}
                              {!isFreelancer && order.status === OrderStatus.DELIVERED && (
                                <button onClick={() => onReleaseEscrow?.(order.id)} className="bg-chinar text-white px-6 py-3.5 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-chinar/90 transition-all shadow-xl shadow-chinar/10 active:scale-95">Accept & Release</button>
                              )}
                              {order.status !== OrderStatus.DISPUTED && (
                                <button onClick={() => onDisputeOrder?.(order.id)} className="bg-red-50 text-red-500 p-3.5 rounded-2xl hover:bg-red-500 hover:text-white transition-all shadow-sm" title="Initiate Dispute"><Scale size={18}/></button>
                              )}
                            </div>
                          </div>
                       </div>
                       
                       {/* Time Tracking Section - Visible to both, controlled by Freelancer */}
                       {(isFreelancer || (timeLogs[order.id] && timeLogs[order.id].length > 0)) && order.status === OrderStatus.ACTIVE && (
                         <div className="bg-slate-100 dark:bg-slate-800/50 rounded-[32px] p-6 border border-slate-200 dark:border-slate-700">
                            <div className="flex justify-between items-center mb-4">
                               <div className="flex items-center gap-3">
                                  <Clock size={16} className="text-chinar" />
                                  <span className="text-[10px] font-black uppercase tracking-widest">
                                    {isFreelancer ? 'Digital Time Log' : 'Professional Work Log'}
                                  </span>
                               </div>
                               {isFreelancer && (
                                 activeTimer?.orderId === order.id ? (
                                   <button onClick={() => handleStopTimer(order.id)} className="bg-red-500 text-white px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest flex items-center gap-2 animate-pulse shadow-lg shadow-red-500/20"><Square size={12} fill="white"/> Stop Timer</button>
                                 ) : (
                                   <button onClick={() => handleStartTimer(order.id)} className="bg-chinar text-white px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest flex items-center gap-2 shadow-lg shadow-chinar/20 hover:scale-105 transition-transform"><Play size={12} fill="white"/> Start Session</button>
                                 )
                               )}
                            </div>
                            <div className="space-y-2 mb-4">
                               {timeLogs[order.id]?.slice(0, 3).map(log => (
                                 <div key={log.id} className="flex justify-between items-center text-[10px] font-bold text-slate-500 bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-700">
                                    <span>{log.description}</span>
                                    <span>{log.durationMinutes} mins • {new Date(log.timestamp).toLocaleDateString()}</span>
                                 </div>
                               ))}
                               {(!timeLogs[order.id] || timeLogs[order.id].length === 0) && (
                                 <p className="text-[9px] italic text-slate-400 text-center py-2">No time sessions logged yet.</p>
                               )}
                            </div>
                            <div className="flex justify-between items-center pt-4 border-t border-slate-200 dark:border-slate-700">
                               <div className="text-xs font-black text-slate-700 dark:text-slate-300">
                                  Total Logged: <span className="text-chinar">{calculateTotalTime(timeLogs[order.id])}</span>
                                </div>
                               {isFreelancer && (
                                 <button 
                                   onClick={() => setShowManualLogModal(order.id)}
                                   className="text-[9px] font-black uppercase tracking-widest text-slate-500 hover:text-chinar flex items-center gap-1 transition-colors"
                                 >
                                   <Plus size={12} /> Add Manual Entry
                                 </button>
                               )}
                            </div>
                         </div>
                       )}

                       {/* Delivery Note Review - For Clients */}
                       {order.status === OrderStatus.DELIVERED && order.deliveryNote && (
                         <div className="bg-white dark:bg-slate-900 p-6 rounded-[32px] border border-green-100 dark:border-green-900/30 shadow-sm mb-4 animate-in fade-in slide-in-from-top-2">
                            <div className="flex items-center gap-2 mb-3 text-green-600">
                               <MailCheck size={18} />
                               <span className="text-[10px] font-black uppercase tracking-widest">Submission Details</span>
                            </div>
                            <p className="text-sm font-medium text-slate-600 dark:text-slate-300 whitespace-pre-line leading-relaxed">
                               {order.deliveryNote}
                            </p>
                         </div>
                       )}
                    </div>
                 )}) : (
                    <div className="p-24 text-center">
                       <LayoutGrid size={48} className="mx-auto text-slate-200 mb-6" />
                       <p className="font-black text-slate-400 uppercase tracking-widest text-sm">No active digital workspaces.</p>
                    </div>
                 )}
              </div>
            </section>
          )}

          {activeTab === 'analytics' && (
            <section className="bg-white dark:bg-slate-900 rounded-[40px] border border-slate-200 dark:border-slate-800 p-10 shadow-sm space-y-10">
               <div className="flex justify-between items-center">
                  <h3 className="font-black text-xl flex items-center gap-3"><BarChart3 className="text-chinar"/> Performance Metrics</h3>
                  <div className="flex gap-2">
                     <span className="bg-chinar/10 text-chinar px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest">Growth View</span>
                  </div>
               </div>
               
               <div className="h-80 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData}>
                      <defs>
                        <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#2D5A27" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="#2D5A27" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 900, fill: '#94A3B8'}} />
                      <YAxis axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 900, fill: '#94A3B8'}} />
                      <Tooltip contentStyle={{borderRadius: '20px', border: 'none', boxShadow: '0 20px 40px -10px rgba(0,0,0,0.1)'}} />
                      <Area type="monotone" dataKey="total" stroke="#2D5A27" strokeWidth={4} fillOpacity={1} fill="url(#colorTotal)" />
                    </AreaChart>
                  </ResponsiveContainer>
               </div>
               
               <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="p-6 bg-slate-50 dark:bg-slate-800 rounded-3xl border border-slate-100 dark:border-slate-700 text-center">
                     <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">Job Success</p>
                     <p className="text-2xl font-black text-slate-900 dark:text-white">100%</p>
                  </div>
                  <div className="p-6 bg-slate-50 dark:bg-slate-800 rounded-3xl border border-slate-100 dark:border-slate-700 text-center">
                     <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">Repeat Rate</p>
                     <p className="text-2xl font-black text-slate-900 dark:text-white">24%</p>
                  </div>
                  <div className="p-6 bg-slate-50 dark:bg-slate-800 rounded-3xl border border-slate-100 dark:border-slate-700 text-center">
                     <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">Avg. Response</p>
                     <p className="text-2xl font-black text-slate-900 dark:text-white">2 hrs</p>
                  </div>
               </div>
            </section>
          )}

          {activeTab === 'referrals' && (
            <section className="bg-slate-900 text-white rounded-[40px] p-10 shadow-2xl relative overflow-hidden">
               <div className="relative z-10 space-y-8">
                  <div className="flex items-center gap-4">
                     <div className="w-16 h-16 bg-saffron/20 text-saffron rounded-3xl flex items-center justify-center"><Gift size={32}/></div>
                     <div>
                        <h3 className="text-3xl font-black tracking-tight leading-none">Referral Program</h3>
                        <p className="text-white/60 text-sm font-medium mt-1">Invite the valley, earn together.</p>
                     </div>
                  </div>
                  <div className="bg-white/5 backdrop-blur-md p-8 rounded-[32px] border border-white/10">
                     <p className="text-sm font-medium leading-relaxed mb-6">Share your unique code and we'll credit ₹500 to your wallet for every successful join.</p>
                     <div className="flex items-center gap-4">
                        <div className="flex-1 bg-white/10 p-5 rounded-2xl text-center font-black text-xl tracking-[0.2em]">{user.referralCode || 'NOT_AVAILABLE'}</div>
                        <button onClick={handleCopyReferral} className="bg-saffron text-white p-5 rounded-2xl hover:scale-105 transition-all"><Plus size={24}/></button>
                     </div>
                  </div>
               </div>
               <div className="absolute -bottom-10 -right-10 w-64 h-64 bg-saffron/10 rounded-full blur-[100px]"></div>
            </section>
          )}

          {activeTab === 'history' && (
            <section className="bg-white dark:bg-slate-900 rounded-[40px] border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
               <div className="p-8 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center">
                 <h3 className="font-black text-xl flex items-center gap-3"><CheckCircle className="text-green-500"/> Completed Projects</h3>
               </div>
               <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {completedOrders.length > 0 ? completedOrders.map(order => (
                    <div key={order.id} className="p-8 flex items-center justify-between gap-6 hover:bg-slate-50 dark:hover:bg-slate-800/20 transition-all">
                       <div className="flex items-center gap-6">
                          <div className="w-14 h-14 rounded-2xl bg-green-50 dark:bg-green-900/10 flex items-center justify-center text-green-600"><CheckCircle size={24}/></div>
                          <div>
                             <h4 className="font-black text-slate-900 dark:text-white">Order: {order.id}</h4>
                             <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mt-1">Finalized on {new Date(order.createdAt).toLocaleDateString()}</p>
                          </div>
                       </div>
                       <button onClick={() => onLeaveReview?.(order)} className="bg-slate-100 dark:bg-slate-800 px-6 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-saffron hover:text-white transition-all">Rate Professional</button>
                    </div>
                  )) : (
                    <div className="p-20 text-center text-slate-400 font-black uppercase tracking-widest">No finalized projects yet.</div>
                  )}
               </div>
            </section>
          )}
        </div>

        {/* Sidebar */}
        <div className="lg:col-span-4 space-y-10">
          <section className="bg-white dark:bg-slate-900 rounded-[40px] p-8 border border-slate-100 dark:border-slate-800 shadow-sm">
             <div className="flex justify-between items-center mb-6">
                <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Valley Calendar</h4>
                <CalendarIcon size={16} className="text-chinar" />
             </div>
             <div className="grid grid-cols-7 gap-1 text-center mb-4">
                {['M','T','W','T','F','S','S'].map(d => <div key={d} className="text-[8px] font-black text-slate-300">{d}</div>)}
                {[...Array(31)].map((_, i) => (
                  <div key={i} className={`aspect-square flex items-center justify-center text-[10px] font-bold rounded-lg relative ${i === new Date().getDate() - 1 ? 'bg-chinar text-white' : 'text-slate-400 hover:bg-slate-50'}`}>
                    {i+1}
                    {(i === 15 || i === 22) && <div className="absolute top-1 right-1 w-1 h-1 bg-saffron rounded-full"></div>}
                  </div>
                ))}
             </div>
             <div className="space-y-3">
                <div className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-800 rounded-2xl">
                   <div className="w-2 h-2 rounded-full bg-saffron"></div>
                   <span className="text-[10px] font-bold text-slate-600 dark:text-slate-400">Ecom Store Deadline</span>
                </div>
             </div>
          </section>

          <section className="bg-slate-900 text-white rounded-[40px] p-10 shadow-2xl relative overflow-hidden group">
             <div className="relative z-10">
                <ShieldCheck size={48} className="text-saffron mb-8" />
                <h4 className="text-3xl font-black mb-4 tracking-tight leading-none">Identity Verification</h4>
                <p className="text-white/60 font-medium mb-10 leading-relaxed">Mandatory for high-value contracts and withdrawal capability.</p>
                <button onClick={onStartVerification} className="w-full bg-white text-slate-900 py-5 rounded-[24px] font-black text-[11px] uppercase tracking-widest hover:bg-saffron hover:text-white transition-all shadow-xl active:scale-95">Verify Identity Now</button>
             </div>
             <div className="absolute -bottom-10 -right-10 w-48 h-48 bg-white/10 rounded-full blur-[80px] group-hover:scale-150 transition-transform"></div>
          </section>

          <section className="bg-chinar/5 dark:bg-chinar/10 p-10 rounded-[40px] border border-chinar/10">
             <h4 className="text-chinar font-black uppercase tracking-widest text-[10px] mb-8">Reputation Status</h4>
             <div className="space-y-6">
                <div className="flex justify-between items-center">
                   <span className="text-slate-500 font-black text-[10px] uppercase tracking-widest">Completion Rate</span>
                   <span className="text-slate-900 dark:text-white font-black">100%</span>
                </div>
                <div className="flex justify-between items-center">
                   <span className="text-slate-500 font-black text-[10px] uppercase tracking-widest">Total Earnings</span>
                   <span className="text-chinar dark:text-saffron font-black text-xl">₹{user.totalEarnings.toLocaleString()}</span>
                </div>
                <div className="flex justify-between items-center">
                   <span className="text-slate-500 font-black text-[10px] uppercase tracking-widest">Rating</span>
                   <span className="flex items-center gap-1 text-saffron font-black text-lg">{user.rating} <Star size={16} fill="currentColor" /></span>
                </div>
             </div>
          </section>
        </div>
      </div>

      {showManualLogModal && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
           <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-[40px] p-10 shadow-2xl relative border border-white/10">
              <button onClick={() => setShowManualLogModal(null)} className="absolute top-8 right-8 text-slate-400 hover:text-white"><X size={20}/></button>
              <div className="w-16 h-16 bg-chinar/10 text-chinar rounded-2xl flex items-center justify-center mx-auto mb-6"><Clock size={32}/></div>
              <h2 className="text-2xl font-black text-center mb-6">Log Time Manually</h2>
              
              <div className="space-y-4">
                 <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Duration (Minutes)</label>
                    <input 
                      type="number" 
                      value={manualLogData.minutes}
                      onChange={e => setManualLogData({...manualLogData, minutes: e.target.value})}
                      placeholder="e.g. 120" 
                      className="w-full p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl outline-none font-bold" 
                    />
                 </div>
                 <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Description</label>
                    <input 
                      type="text" 
                      value={manualLogData.description}
                      onChange={e => setManualLogData({...manualLogData, description: e.target.value})}
                      placeholder="What did you work on?" 
                      className="w-full p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl outline-none font-medium" 
                    />
                 </div>
                 <button onClick={handleSaveManualLog} className="w-full bg-chinar text-white py-5 rounded-2xl font-black uppercase tracking-widest text-xs shadow-xl shadow-chinar/10 hover:bg-chinar/90 active:scale-95 transition-all mt-4">Save Entry</button>
              </div>
           </div>
        </div>
      )}

      {isTopUpOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-md animate-in fade-in duration-300">
           <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-[48px] p-12 shadow-2xl border border-white/10 relative">
              <button onClick={() => setIsTopUpOpen(false)} className="absolute top-8 right-8 text-slate-400 hover:text-white"><X size={24}/></button>
              <div className="w-16 h-16 bg-chinar/10 text-chinar rounded-2xl flex items-center justify-center mx-auto mb-8 shadow-inner"><Wallet size={32}/></div>
              <h2 className="text-3xl font-black text-center mb-2 tracking-tighter">Add Funds</h2>
              <p className="text-slate-500 dark:text-slate-400 text-center mb-10 text-sm font-medium italic">Secure Valley Gateway</p>
              
              <div className="space-y-6">
                 <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Amount to Deposit (INR)</label>
                    <div className="relative">
                       <IndianRupee className="absolute left-5 top-1/2 -translate-y-1/2 text-chinar" size={24} strokeWidth={3} />
                       <input 
                         type="number" 
                         value={topUpAmount}
                         onChange={e => setTopUpAmount(e.target.value)}
                         placeholder="e.g. 5000" 
                         className="w-full pl-14 pr-6 py-6 bg-slate-50 dark:bg-slate-800 rounded-3xl outline-none font-black text-3xl text-chinar border-none focus:ring-4 focus:ring-chinar/10 transition-all" 
                       />
                    </div>
                 </div>
                 <button onClick={handleTopUp} className="w-full bg-chinar text-white py-6 rounded-3xl font-black uppercase tracking-widest text-xs shadow-2xl shadow-chinar/20 active:scale-95 transition-all">Confirm Deposit</button>
              </div>
           </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
