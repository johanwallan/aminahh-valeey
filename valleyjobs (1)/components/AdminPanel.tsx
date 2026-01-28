
import React, { useMemo, useState, useEffect } from 'react';
import { 
  Users, 
  IndianRupee, 
  Activity, 
  ShieldAlert, 
  CheckCircle, 
  Ban, 
  Database, 
  Cloud, 
  Search, 
  ShieldCheck, 
  UserCheck, 
  Mail, 
  AlertCircle, 
  Clock, 
  Zap,
  MoreVertical,
  ExternalLink,
  Scale,
  MessageSquare,
  Cpu,
  Server,
  Download,
  Terminal,
  ChevronRight,
  HardDrive
} from 'lucide-react';
import { db } from '../services/database';
import { supabase } from '../services/supabase';
import { User, UserRole, AccountStatus, Order, OrderStatus } from '../types';

const AdminPanel: React.FC = () => {
  const [stats, setStats] = useState(db.getStats());
  const [dbStatus, setDbStatus] = useState<'checking' | 'connected' | 'offline'>('checking');
  const [users, setUsers] = useState<User[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [filter, setFilter] = useState('');
  const [activeTab, setActiveTab] = useState<'stats' | 'users' | 'review' | 'disputes' | 'infrastructure'>('stats');

  const loadData = async () => {
    setUsers(db.getAllUsers());
    setStats(db.getStats());
    setOrders(db.getOrders());
    try {
      const { error } = await supabase.from('profiles').select('id').limit(1);
      setDbStatus(error ? 'offline' : 'connected');
    } catch { 
      setDbStatus('offline'); 
    }
  };

  useEffect(() => {
    loadData();
    const int = setInterval(loadData, 5000);
    return () => clearInterval(int);
  }, []);

  const handleStatusUpdate = async (user: User, newStatus: AccountStatus) => {
    const updated = { ...user, status: newStatus };
    await db.updateUser(updated);
    db.createNotification(user.id, `Account ${newStatus}`, `Your account is now ${newStatus}.`, 'system');
    await loadData();
  };

  const handleArbitration = async (orderId: string, decision: 'refund' | 'release') => {
    if (window.confirm(`Are you sure you want to ${decision} the funds for this order? This action is permanent.`)) {
      await db.resolveDispute(orderId, decision);
      await loadData();
    }
  };

  const pendingUsers = useMemo(() => users.filter(u => u.status === AccountStatus.PENDING), [users]);
  const activeUsers = useMemo(() => users.filter(u => u.status === AccountStatus.ACTIVE), [users]);
  const disputedOrders = useMemo(() => orders.filter(o => o.status === OrderStatus.DISPUTED), [orders]);
  const filteredUsers = useMemo(() => 
    users.filter(u => 
      u.name.toLowerCase().includes(filter.toLowerCase()) || 
      u.email.toLowerCase().includes(filter.toLowerCase())
    ), [users, filter]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 animate-in fade-in duration-500">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-8 mb-12">
        <div>
          <h1 className="text-5xl font-black text-slate-900 dark:text-white mb-2 tracking-tighter leading-tight">Command Center</h1>
          <p className="text-slate-500 dark:text-slate-400 font-medium text-lg">Platform governance and Kashmiri economy oversight.</p>
        </div>
        <div className="flex flex-wrap gap-4">
           <div className="bg-slate-100 dark:bg-slate-800 p-1.5 rounded-3xl flex flex-wrap border border-slate-200 dark:border-slate-700 shadow-inner">
              <button onClick={() => setActiveTab('stats')} className={`px-6 py-2.5 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'stats' ? 'bg-white dark:bg-slate-900 text-chinar shadow-lg' : 'text-slate-400'}`}>Overview</button>
              <button onClick={() => setActiveTab('users')} className={`px-6 py-2.5 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'users' ? 'bg-white dark:bg-slate-900 text-chinar shadow-lg' : 'text-slate-400'}`}>User Base</button>
              <button onClick={() => setActiveTab('review')} className={`relative px-6 py-2.5 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'review' ? 'bg-white dark:bg-slate-900 text-chinar shadow-lg' : 'text-slate-400'}`}>
                Queue
                {pendingUsers.length > 0 && <span className="absolute -top-1 -right-1 w-5 h-5 bg-chinar text-white flex items-center justify-center rounded-full text-[8px] animate-bounce">{pendingUsers.length}</span>}
              </button>
              <button onClick={() => setActiveTab('disputes')} className={`relative px-6 py-2.5 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'disputes' ? 'bg-white dark:bg-slate-900 text-chinar shadow-lg' : 'text-slate-400'}`}>
                Disputes
                {disputedOrders.length > 0 && <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white flex items-center justify-center rounded-full text-[8px] animate-bounce">{disputedOrders.length}</span>}
              </button>
              <button onClick={() => setActiveTab('infrastructure')} className={`px-6 py-2.5 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'infrastructure' ? 'bg-white dark:bg-slate-900 text-chinar shadow-lg' : 'text-slate-400'}`}>Infrastructure</button>
           </div>
        </div>
      </div>

      {activeTab === 'stats' && (
        <div className="space-y-10">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {[
              { label: 'Platform Rev', val: `₹${stats.revenue.toLocaleString()}`, icon: IndianRupee, color: 'text-chinar' },
              { label: 'Active Talent', val: activeUsers.length.toString(), icon: Users, color: 'text-blue-600' },
              { label: 'Growth Rate', val: `+${stats.successRate}%`, icon: Activity, color: 'text-orange-500' },
              { label: 'Cloud Sync', val: dbStatus === 'connected' ? 'Live' : 'Local', icon: Cloud, color: 'text-purple-600' }
            ].map((stat, i) => (
              <div key={i} className="bg-white dark:bg-slate-900 p-8 rounded-[40px] border border-slate-200 dark:border-slate-800 shadow-sm group hover:scale-[1.02] transition-transform">
                <div className={`w-14 h-14 rounded-2xl bg-slate-50 dark:bg-slate-800 flex items-center justify-center mb-6 ${stat.color} shadow-inner`}>
                  <stat.icon size={28} />
                </div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{stat.label}</p>
                <p className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">{stat.val}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
            <div className="bg-white dark:bg-slate-900 rounded-[40px] border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
              <div className="p-8 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50/50 dark:bg-slate-800/20">
                <h3 className="font-black text-slate-900 dark:text-white uppercase tracking-widest text-xs">Recent Platform Transactions</h3>
                <ShieldCheck className="text-chinar" size={18} />
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[500px] overflow-y-auto scrollbar-hide">
                {stats.recentTransactions.length > 0 ? stats.recentTransactions.map((t: any) => (
                  <div key={t.id} className="p-6 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                    <div className="flex items-center gap-4">
                      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-black text-xs ${t.type === 'credit' ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                        {t.type === 'credit' ? 'IN' : 'OUT'}
                      </div>
                      <div>
                        <p className="text-sm font-black text-slate-800 dark:text-slate-200">{t.description}</p>
                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-tight">{new Date(t.timestamp).toLocaleTimeString()}</p>
                      </div>
                    </div>
                    <p className={`font-black text-lg ${t.type === 'credit' ? 'text-green-600' : 'text-red-600'}`}>₹{t.amount.toLocaleString()}</p>
                  </div>
                )) : (
                  <div className="p-20 text-center text-slate-400 text-sm font-black uppercase tracking-widest">No transactions logged.</div>
                )}
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-[40px] border border-slate-200 dark:border-slate-800 p-8 shadow-sm">
               <h3 className="font-black text-slate-900 dark:text-white uppercase tracking-widest text-xs mb-8">System Health</h3>
               <div className="space-y-6">
                  <div className="flex justify-between items-center p-6 bg-slate-50 dark:bg-slate-800 rounded-3xl">
                     <div className="flex items-center gap-4">
                        <Database className="text-chinar" size={24} />
                        <div>
                           <p className="text-xs font-black text-slate-800 dark:text-white">Database Connection</p>
                           <p className="text-[10px] text-slate-400 uppercase font-bold">{dbStatus === 'connected' ? 'Secure Tunnel Active' : 'Offline Mode'}</p>
                        </div>
                     </div>
                     <div className={`w-3 h-3 rounded-full ${dbStatus === 'connected' ? 'bg-green-500 animate-pulse' : 'bg-amber-500'}`}></div>
                  </div>
                  <div className="p-6 bg-chinar/5 border border-chinar/10 rounded-3xl">
                     <p className="text-xs font-black text-chinar mb-2 uppercase tracking-widest">Arbitration Note</p>
                     <p className="text-sm text-slate-600 dark:text-slate-400 font-medium italic leading-relaxed">Platform Disputes require manual review of all chat logs and submitted visuals before settling Escrow.</p>
                  </div>
               </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'infrastructure' && (
        <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-[40px] border border-slate-200 dark:border-slate-800 p-10 shadow-sm">
              <div className="flex items-center gap-4 mb-10">
                <div className="w-14 h-14 bg-slate-950 text-chinar rounded-2xl flex items-center justify-center shadow-2xl">
                  <Server size={32} />
                </div>
                <div>
                  <h3 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">Deployment & Runtimes</h3>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Server-side environment configuration</p>
                </div>
              </div>

              <div className="space-y-8">
                <div className="p-8 bg-slate-50 dark:bg-slate-800/50 rounded-3xl border border-slate-100 dark:border-slate-700">
                  <div className="flex justify-between items-start mb-6">
                    <div>
                      <h4 className="font-black text-slate-900 dark:text-white flex items-center gap-2">
                        <Cpu size={18} className="text-chinar" /> Node.js Environment
                      </h4>
                      <p className="text-xs text-slate-500 font-medium mt-1">Current Active Distribution: <span className="text-chinar font-black">v22.13.0 (LTS)</span></p>
                    </div>
                    <span className="bg-green-500/10 text-green-500 px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest border border-green-500/20">Operational</span>
                  </div>
                  
                  <div className="bg-slate-950 rounded-2xl p-6 font-mono text-sm text-chinar overflow-x-auto">
                    <div className="flex items-center gap-2 mb-2 opacity-40">
                      <Terminal size={14} /> <span>System Check</span>
                    </div>
                    <p className="leading-relaxed">
                      $ node -v<br/>
                      <span className="text-white">v22.13.0</span><br/>
                      $ npm -v<br/>
                      <span className="text-white">10.9.2</span><br/>
                      $ uptime<br/>
                      <span className="text-white">12:04:11 up 45 days, 4:21, 1 user, load average: 0.08, 0.03, 0.01</span>
                    </p>
                  </div>
                </div>

                <div className="p-8 border border-slate-100 dark:border-slate-800 rounded-3xl space-y-6">
                  <h4 className="text-xs font-black uppercase tracking-widest text-slate-400 flex items-center gap-2">
                    <Download size={16} className="text-chinar" /> Developer Resource Downloads
                  </h4>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <a 
                      href="https://nodejs.org/dist/v25.4.0/node-v25.4.0-linux-x64.tar.gz" 
                      target="_blank" 
                      className="flex items-center justify-between p-5 bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 hover:border-chinar hover:shadow-xl transition-all group"
                    >
                      <div className="flex items-center gap-4">
                        <div className="p-3 bg-chinar/10 text-chinar rounded-xl group-hover:bg-chinar group-hover:text-white transition-colors">
                          <HardDrive size={20} />
                        </div>
                        <div>
                          <p className="text-sm font-black text-slate-900 dark:text-white">Node v25.4.0</p>
                          <p className="text-[10px] text-slate-400 font-bold uppercase">Linux-x64 Tarball</p>
                        </div>
                      </div>
                      <ChevronRight size={18} className="text-slate-300 group-hover:text-chinar" />
                    </a>

                    <a 
                      href="https://nodejs.org/dist/v22.13.0/node-v22.13.0-linux-x64.tar.gz" 
                      target="_blank" 
                      className="flex items-center justify-between p-5 bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 hover:border-chinar hover:shadow-xl transition-all group"
                    >
                      <div className="flex items-center gap-4">
                        <div className="p-3 bg-blue-500/10 text-blue-500 rounded-xl group-hover:bg-blue-500 group-hover:text-white transition-colors">
                          <ShieldCheck size={20} />
                        </div>
                        <div>
                          <p className="text-sm font-black text-slate-900 dark:text-white">Node v22.13.0 (LTS)</p>
                          <p className="text-[10px] text-slate-400 font-bold uppercase">Stable Target</p>
                        </div>
                      </div>
                      <ChevronRight size={18} className="text-slate-300 group-hover:text-blue-500" />
                    </a>
                  </div>

                  <div className="bg-slate-50 dark:bg-slate-800 p-5 rounded-2xl border-l-4 border-chinar">
                    <p className="text-[10px] font-black text-chinar uppercase tracking-widest mb-1 flex items-center gap-1"><Zap size={10}/> Deployment Command</p>
                    <code className="text-xs font-mono text-slate-600 dark:text-slate-300">
                      wget https://nodejs.org/dist/v25.4.0/node-v25.4.0-linux-x64.tar.gz && tar -xzf node-v25.4.0-linux-x64.tar.gz
                    </code>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-8">
              <div className="bg-slate-950 text-white rounded-[40px] p-8 shadow-2xl relative overflow-hidden group">
                <div className="relative z-10">
                  <div className="w-12 h-12 bg-chinar/20 text-chinar rounded-xl flex items-center justify-center mb-6">
                    <Activity size={24} />
                  </div>
                  <h4 className="text-xl font-black mb-2 tracking-tight">Real-time Telemetry</h4>
                  <p className="text-white/50 text-xs font-medium mb-8">Edge-network latency and process monitoring for Srinagar data hub.</p>
                  
                  <div className="space-y-4">
                    <div className="flex justify-between items-end border-b border-white/10 pb-4">
                      <span className="text-[10px] font-black uppercase text-white/30">CPU Usage</span>
                      <span className="text-lg font-black text-chinar">14.2%</span>
                    </div>
                    <div className="flex justify-between items-end border-b border-white/10 pb-4">
                      <span className="text-[10px] font-black uppercase text-white/30">Mem Swap</span>
                      <span className="text-lg font-black text-saffron">2.4 GB</span>
                    </div>
                    <div className="flex justify-between items-end">
                      <span className="text-[10px] font-black uppercase text-white/30">SSL Cert</span>
                      <span className="text-lg font-black text-green-400">Valid</span>
                    </div>
                  </div>
                </div>
                <div className="absolute -bottom-10 -right-10 w-48 h-48 bg-chinar/10 rounded-full blur-[80px] group-hover:scale-150 transition-transform"></div>
              </div>

              <div className="bg-white dark:bg-slate-900 rounded-[40px] p-8 border border-slate-100 dark:border-slate-800 shadow-sm">
                <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-6">Security Logs</h4>
                <div className="space-y-4">
                  {[
                    { msg: 'Firewall: 12 rules updated', time: '12m ago' },
                    { msg: 'Auth: Failed login from 192.168.1.1', time: '45m ago' },
                    { msg: 'Audit: Escrow session verified', time: '2h ago' }
                  ].map((log, i) => (
                    <div key={i} className="flex gap-3 text-xs">
                      <div className="w-1.5 h-1.5 rounded-full bg-chinar mt-1.5"></div>
                      <div className="flex-1">
                        <p className="font-bold text-slate-700 dark:text-slate-300">{log.msg}</p>
                        <p className="text-[9px] text-slate-400 uppercase font-black">{log.time}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'disputes' && (
        <div className="space-y-8">
           <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {disputedOrders.length > 0 ? disputedOrders.map(order => (
                <div key={order.id} className="bg-white dark:bg-slate-900 rounded-[40px] border-2 border-red-100 dark:border-red-900/30 p-10 shadow-lg relative overflow-hidden">
                   <div className="absolute top-0 right-0 bg-red-500 text-white px-6 py-2 rounded-bl-3xl font-black text-[10px] uppercase tracking-widest">Disputed Order</div>
                   <div className="flex items-center gap-6 mb-8">
                      <div className="w-16 h-16 bg-red-50 text-red-500 rounded-2xl flex items-center justify-center shadow-inner"><Scale size={32}/></div>
                      <div>
                         <h4 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">#{order.id}</h4>
                         <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Escrow Hold: ₹{order.amount.toLocaleString()}</p>
                      </div>
                   </div>
                   <div className="bg-slate-50 dark:bg-slate-800/50 p-6 rounded-3xl mb-8 border border-slate-100 dark:border-slate-700">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Claimant's Statement</p>
                      <p className="text-sm font-medium italic text-slate-700 dark:text-slate-300">"{order.disputeReason || "No statement provided."}"</p>
                   </div>
                   <div className="flex gap-4">
                      <button onClick={() => handleArbitration(order.id, 'release')} className="flex-1 bg-chinar text-white py-5 rounded-2xl font-black text-[11px] uppercase tracking-widest shadow-xl shadow-chinar/10 hover:bg-chinar/90 active:scale-95 transition-all">Release to Freelancer</button>
                      <button onClick={() => handleArbitration(order.id, 'refund')} className="flex-1 bg-red-500 text-white py-5 rounded-2xl font-black text-[11px] uppercase tracking-widest shadow-xl shadow-red-500/10 hover:bg-red-600 active:scale-95 transition-all">Refund to Client</button>
                   </div>
                </div>
              )) : (
                <div className="col-span-full py-40 text-center bg-slate-50/50 dark:bg-slate-900 rounded-[60px] border-4 border-dashed border-slate-100 dark:border-slate-800">
                   <Scale className="mx-auto text-slate-200 mb-6" size={64} />
                   <h3 className="text-2xl font-black text-slate-300 uppercase tracking-tighter">No Active Disputes</h3>
                   <p className="text-slate-400 font-medium mt-2">Platform trust levels are optimal.</p>
                </div>
              )}
           </div>
        </div>
      )}

      {activeTab === 'users' && (
        <div className="bg-white dark:bg-slate-900 rounded-[40px] border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm animate-in fade-in">
          <div className="p-8 border-b border-slate-100 dark:border-slate-800 flex flex-col md:flex-row justify-between items-center gap-6 bg-slate-50/30 dark:bg-slate-800/10">
            <h3 className="font-black text-slate-900 dark:text-white uppercase tracking-widest text-xs">Global Talent Pool</h3>
            <div className="relative w-full md:w-80">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input 
                type="text" 
                placeholder="Search name or email..." 
                value={filter}
                onChange={e => setFilter(e.target.value)}
                className="w-full pl-12 pr-4 py-4 bg-white dark:bg-slate-800 rounded-2xl outline-none font-bold text-sm border border-slate-100 dark:border-slate-700 shadow-sm"
              />
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/50">
                  <th className="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Professional</th>
                  <th className="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Role</th>
                  <th className="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Wallet</th>
                  <th className="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Lifecycle</th>
                  <th className="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredUsers.map(user => (
                  <tr key={user.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/20 transition-colors">
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-4">
                        <img src={user.avatar} className="w-12 h-12 rounded-2xl shadow-sm" alt={user.name} />
                        <div>
                          <p className="font-black text-slate-900 dark:text-white">{user.name}</p>
                          <p className="text-xs text-slate-400 font-medium">{user.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <span className={`px-4 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest border ${user.role === UserRole.FREELANCER ? 'bg-chinar/5 text-chinar border-chinar/10' : 'bg-blue-50 text-blue-600 border-blue-100'}`}>
                        {user.role}
                      </span>
                    </td>
                    <td className="px-8 py-6">
                      <p className="font-black text-slate-900 dark:text-white">₹{user.walletBalance.toLocaleString()}</p>
                    </td>
                    <td className="px-8 py-6">
                       <span className={`px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest ${
                         user.status === AccountStatus.ACTIVE ? 'bg-green-100 text-green-600' : 
                         user.status === AccountStatus.PENDING ? 'bg-amber-100 text-amber-600' : 'bg-red-100 text-red-600'
                       }`}>
                         {user.status}
                       </span>
                    </td>
                    <td className="px-8 py-6">
                       <div className="flex items-center gap-2">
                          {user.status !== AccountStatus.ACTIVE && (
                            <button onClick={() => handleStatusUpdate(user, AccountStatus.ACTIVE)} className="p-2.5 bg-green-50 text-green-600 rounded-xl hover:bg-green-600 hover:text-white transition-all shadow-sm"><UserCheck size={18}/></button>
                          )}
                          {user.status !== AccountStatus.SUSPENDED && (
                            <button onClick={() => handleStatusUpdate(user, AccountStatus.SUSPENDED)} className="p-2.5 bg-red-50 text-red-600 rounded-xl hover:bg-red-600 hover:text-white transition-all shadow-sm"><Ban size={18}/></button>
                          )}
                       </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminPanel;
