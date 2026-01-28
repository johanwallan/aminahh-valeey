
import React, { useState, useEffect, useMemo } from 'react';
import Layout from './components/Layout';
import JobCard from './components/JobCard';
import ServiceCard from './components/ServiceCard';
import AIAssistant from './components/AIAssistant';
import ProfilePage from './components/ProfilePage';
import AuthModal from './components/AuthModal';
import PaymentModal from './components/PaymentModal';
import AdminPanel from './components/AdminPanel';
import Dashboard from './components/Dashboard';
import JobPostingWizard from './components/JobPostingWizard';
import EditServiceModal from './components/EditServiceModal';
import LiveSupport from './components/LiveSupport';
import ReviewModal from './components/ReviewModal';
import ChatRoom from './components/ChatRoom';
import CommunityForum from './components/CommunityForum';
import { db } from './services/database';
import { supabase } from './services/supabase';
import { UserRole, JobPost, ServiceListing, User, JobStatus, Order, OrderStatus, AccountStatus, District } from './types';
import { Clock, Zap, ArrowRight, X, Scale, FileCheck, ShieldAlert, Upload, SlidersHorizontal, MapPin, Sparkles } from 'lucide-react';
import { DISTRICTS } from './constants';
import { geminiService } from './services/geminiService';

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const [currentPath, setCurrentPath] = useState<'home' | 'profile' | 'post-job' | 'services' | 'admin' | 'dashboard' | 'community'>('home');
  
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDistrict, setSelectedDistrict] = useState<District | 'All'>('All');
  const [budgetRange, setBudgetRange] = useState<[number, number]>([0, 100000]);
  const [viewMode, setViewMode] = useState<'jobs' | 'services'>('services');
  const [showFilters, setShowFilters] = useState(false);
  
  const [availableServices, setAvailableServices] = useState<ServiceListing[]>([]);
  const [availableJobs, setAvailableJobs] = useState<JobPost[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [aiMatchedIds, setAiMatchedIds] = useState<string[]>([]);

  const [showAuth, setShowAuth] = useState(false);
  const [showJobWizard, setShowJobWizard] = useState(false);
  const [showPayment, setShowPayment] = useState<{ amount: number, freelancerId: string, serviceId?: string } | null>(null);
  const [editingService, setEditingService] = useState<ServiceListing | null>(null);
  const [showLiveSupport, setShowLiveSupport] = useState(false);
  const [reviewOrder, setReviewOrder] = useState<Order | null>(null);
  const [chattingWith, setChattingWith] = useState<User | null>(null);

  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [showVerifyModal, setShowVerifyModal] = useState(false);
  // Delivery modal now supports an object to carry pre-filled data
  const [showDeliveryModal, setShowDeliveryModal] = useState<{ id: string, initialNote?: string } | null>(null);
  const [showDisputeModal, setShowDisputeModal] = useState<string | null>(null);

  const refreshData = async () => {
    const services = db.getServices();
    const jobs = db.getJobs();
    const allOrders = db.getOrders();
    
    setAvailableServices(services);
    setAvailableJobs(jobs);
    setOrders(allOrders);
    
    const profile = db.getCurrentUser();
    if (profile) {
      const synced = await db.syncCurrentUser(profile.id);
      const activeUser = synced || profile;
      setCurrentUser(activeUser);
      
      // Re-calculate AI Matches
      if (activeUser.role === UserRole.FREELANCER && jobs.length > 0) {
        try {
          const matches = await geminiService.matchJobs(activeUser, jobs);
          setAiMatchedIds(matches);
        } catch (err) {
          console.warn("AI matching failed:", err);
        }
      }
    }
  };

  useEffect(() => { 
    const init = async () => {
      const user = await db.init();
      if (user) setCurrentUser(user);
      await refreshData();
      setIsInitializing(false);
    };
    init();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if ((event === 'SIGNED_IN' || event === 'INITIAL_SESSION') && session?.user) {
        const profile = await db.syncCurrentUser(session.user.id);
        if (profile) {
          setCurrentUser(profile);
          await refreshData();
        }
      } else if (event === 'SIGNED_OUT') {
        setCurrentUser(null);
        db.setCurrentUser(null);
        setCurrentPath('home');
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleWithdraw = async (amount: number, upiId: string) => {
    if (!currentUser || amount > currentUser.walletBalance) return;
    await db.addTransaction(currentUser.id, amount, 'debit', `Withdrawal to ${upiId}`);
    db.createNotification(currentUser.id, 'Withdrawal Queued', `₹${amount} withdrawal to ${upiId} is processing.`, 'payment');
    await refreshData();
    setShowWithdrawModal(false);
  };

  const handleVerify = async () => {
    if (!currentUser) return;
    const updatedUser = { ...currentUser, isIdentityVerified: true };
    await db.updateUser(updatedUser);
    db.createNotification(currentUser.id, 'Identity Verified', 'Your account is now fully verified.', 'system');
    await refreshData();
    setShowVerifyModal(false);
  };

  const handleReleaseEscrow = async (orderId: string) => {
    if (window.confirm("Are you satisfied with the work? This will release funds to the professional.")) {
      await db.releaseEscrow(orderId);
      await refreshData();
      const order = orders.find(o => o.id === orderId);
      if (order) setReviewOrder(order);
    }
  };

  const handleDeliver = async (note: string) => {
    if (showDeliveryModal) {
      await db.deliverOrder(showDeliveryModal.id, note);
      await refreshData();
      setShowDeliveryModal(null);
    }
  };

  const handleDispute = async (reason: string) => {
    if (showDisputeModal) {
      await db.initiateDispute(showDisputeModal, reason);
      await refreshData();
      setShowDisputeModal(null);
    }
  };

  const handleChatWithUser = async (userId: string) => {
    const user = await db.getUser(userId);
    if (user) {
      setChattingWith(user);
    }
  };

  const filteredServices = useMemo(() => {
    return availableServices.filter(s => {
      const matchesSearch = s.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                           s.category.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesPrice = s.price >= budgetRange[0] && s.price <= budgetRange[1];
      return matchesSearch && matchesPrice;
    });
  }, [availableServices, searchQuery, budgetRange]);

  const filteredJobs = useMemo(() => {
    return availableJobs.filter(j => {
      const matchesSearch = j.title.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesDistrict = selectedDistrict === 'All' || j.location === selectedDistrict;
      const matchesPrice = j.budget >= budgetRange[0] && j.budget <= budgetRange[1];
      return matchesSearch && matchesDistrict && matchesPrice;
    });
  }, [availableJobs, searchQuery, selectedDistrict, budgetRange]);

  const userOrders = useMemo(() => 
    orders.filter(o => o.clientId === currentUser?.id || o.freelancerId === currentUser?.id),
    [orders, currentUser]
  );

  if (currentUser && currentUser.status === AccountStatus.PENDING && currentUser.role !== UserRole.ADMIN) {
    return (
      <Layout onLogout={() => supabase.auth.signOut()} onOpenAuth={() => {}} onNavigate={() => {}} currentPath="home">
        <div className="min-h-[80vh] flex items-center justify-center p-6 text-center animate-in fade-in duration-500">
          <div className="max-w-md w-full bg-white dark:bg-slate-900 p-12 rounded-[48px] shadow-2xl border border-slate-100 dark:border-slate-800">
            <div className="w-24 h-24 bg-chinar/10 text-chinar rounded-[32px] flex items-center justify-center mx-auto mb-8 animate-pulse"><Clock size={48} /></div>
            <h2 className="text-3xl font-black text-slate-900 dark:text-white mb-4 tracking-tighter">Under Review</h2>
            <p className="text-slate-500 dark:text-slate-400 font-medium leading-relaxed mb-8">Assalamu Alaikum, <span className="text-chinar font-black">{currentUser.name}</span>. Our moderators will activate your account within 24 hours.</p>
            <button onClick={refreshData} className="w-full bg-chinar text-white py-5 rounded-2xl font-black uppercase tracking-widest text-xs flex items-center justify-center gap-3 active:scale-95 transition-all"><Zap size={18}/> Check Status</button>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout 
      userRole={currentUser?.role} 
      currentUserId={currentUser?.id}
      onLogout={() => supabase.auth.signOut()} 
      onOpenAuth={() => setShowAuth(true)}
      onNavigate={(path) => setCurrentPath(path as any)}
      currentPath={currentPath}
    >
      {isInitializing ? (
        <div className="min-h-screen flex items-center justify-center"><div className="w-10 h-10 border-4 border-chinar border-t-transparent rounded-full animate-spin"></div></div>
      ) : currentPath === 'home' || currentPath === 'services' ? (
        <>
          <section className="relative overflow-hidden bg-white dark:bg-slate-900 pb-20 pt-10 md:pt-32 border-b border-slate-100 dark:border-slate-800">
            <div className="max-w-7xl mx-auto px-4 relative text-center lg:text-left">
              <h1 className="text-6xl md:text-8xl font-black text-slate-900 dark:text-white mb-8 tracking-tighter leading-[0.95]">Build Your <span className="text-chinar">Legacy</span>.</h1>
              <p className="text-xl md:text-2xl text-slate-500 mb-12 max-w-2xl font-medium">Secure local freelancing with integrated Escrow protection and Srinagar-based support.</p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
                <button onClick={() => currentUser ? setShowJobWizard(true) : setShowAuth(true)} className="bg-chinar text-white px-10 py-5 rounded-3xl font-black uppercase tracking-widest text-sm shadow-2xl flex items-center gap-3 transition-transform hover:scale-105 active:scale-95">Post a Project <ArrowRight size={20}/></button>
                <button onClick={() => setShowLiveSupport(true)} className="bg-white dark:bg-slate-800 text-chinar px-10 py-5 rounded-3xl font-black border-2 border-chinar/20 uppercase tracking-widest text-sm hover:bg-chinar/5 transition-colors">Live Support</button>
              </div>
            </div>
          </section>

          <section className="max-w-7xl mx-auto px-4 py-20">
            <div className="flex flex-col gap-8 mb-16">
              <div className="flex flex-wrap justify-between items-center gap-6">
                <div className="flex bg-slate-100 dark:bg-slate-800 p-1.5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-inner">
                  <button onClick={() => setViewMode('services')} className={`px-8 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${viewMode === 'services' ? 'bg-white dark:bg-slate-900 text-chinar shadow-md' : 'text-slate-400'}`}>Talent Hub</button>
                  <button onClick={() => setViewMode('jobs')} className={`px-8 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${viewMode === 'jobs' ? 'bg-white dark:bg-slate-900 text-chinar shadow-md' : 'text-slate-400'}`}>Opportunity Board</button>
                </div>
                
                <div className="flex items-center gap-4 w-full md:w-auto">
                  <div className="relative flex-1 md:w-80">
                    <input 
                      type="text" 
                      placeholder="Search skills, jobs..." 
                      value={searchQuery} 
                      onChange={(e) => setSearchQuery(e.target.value)} 
                      className="w-full px-6 py-4 bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 outline-none font-bold text-sm shadow-sm focus:ring-4 focus:ring-chinar/5 transition-all" 
                    />
                  </div>
                  <button 
                    onClick={() => setShowFilters(!showFilters)}
                    className={`p-4 rounded-2xl border transition-all ${showFilters ? 'bg-chinar text-white border-chinar shadow-xl' : 'bg-white dark:bg-slate-800 text-slate-400 border-slate-100 dark:border-slate-700 shadow-sm'}`}
                  >
                    <SlidersHorizontal size={20} />
                  </button>
                </div>
              </div>

              {showFilters && (
                <div className="bg-white dark:bg-slate-900 p-8 rounded-[32px] border border-slate-100 dark:border-slate-800 shadow-2xl animate-in slide-in-from-top-4 duration-300">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
                    <div>
                      <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Location Focus</label>
                      <select 
                        value={selectedDistrict}
                        onChange={(e) => setSelectedDistrict(e.target.value as any)}
                        className="w-full p-4 bg-slate-50 dark:bg-slate-800 rounded-xl border-none outline-none font-bold text-sm"
                      >
                        <option value="All">Across Kashmir</option>
                        {DISTRICTS.map(d => <option key={d} value={d}>{d}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Budget Cap: ₹{budgetRange[1].toLocaleString()}</label>
                      <input 
                        type="range" 
                        min="0" 
                        max="100000" 
                        step="1000"
                        value={budgetRange[1]} 
                        onChange={(e) => setBudgetRange([0, parseInt(e.target.value)])}
                        className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-lg appearance-none cursor-pointer accent-chinar"
                      />
                      <div className="flex justify-between mt-2 text-[8px] font-black text-slate-400 uppercase tracking-widest">
                        <span>₹0</span>
                        <span>₹100k+</span>
                      </div>
                    </div>
                    <div className="flex items-end">
                      <button 
                        onClick={() => { setSelectedDistrict('All'); setBudgetRange([0, 100000]); setSearchQuery(''); }}
                        className="w-full py-4 text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-chinar transition-colors"
                      >
                        Reset All Filters
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {viewMode === 'services' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
                {filteredServices.length > 0 ? (
                  filteredServices.map(s => <ServiceCard key={s.id} service={s} onClick={() => currentUser ? setShowPayment({ amount: s.price, freelancerId: s.freelancerId, serviceId: s.id }) : setShowAuth(true)} />)
                ) : (
                  <div className="col-span-full py-40 text-center opacity-40">
                    <h3 className="text-xl font-black uppercase tracking-widest">No Professionals Found</h3>
                  </div>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {filteredJobs.length > 0 ? (
                  filteredJobs.map(j => (
                    <div key={j.id} className="relative">
                       {aiMatchedIds.includes(j.id) && (
                         <div className="absolute -top-3 -right-3 z-10 bg-saffron text-white px-3 py-1 rounded-full text-[8px] font-black uppercase tracking-widest shadow-xl flex items-center gap-1">
                            <Sparkles size={10} fill="white"/> AI Match
                         </div>
                       )}
                       <JobCard 
                         job={j} 
                         onClick={() => currentUser ? handleChatWithUser(j.clientId) : setShowAuth(true)}
                       />
                    </div>
                  ))
                ) : (
                  <div className="col-span-full py-40 text-center opacity-40">
                    <h3 className="text-xl font-black uppercase tracking-widest">No Opportunities Found</h3>
                  </div>
                )}
              </div>
            )}
          </section>
        </>
      ) : currentPath === 'dashboard' && currentUser ? (
        <Dashboard 
          user={currentUser} 
          orders={userOrders} 
          onWithdraw={() => setShowWithdrawModal(true)} 
          onStartVerification={() => setShowVerifyModal(true)}
          onCreateService={() => setEditingService({ id: 'S-'+Date.now(), freelancerId: currentUser.id, freelancerName: currentUser.name, title: '', category: 'Development', description: '', price: 0, thumbnails: [], rating: 5, reviewCount: 0, deliveryTime: '3 Days' })}
          onReleaseEscrow={handleReleaseEscrow}
          onDeliverOrder={(id, note) => setShowDeliveryModal({ id, initialNote: note })}
          onDisputeOrder={(id) => setShowDisputeModal(id)}
          onLeaveReview={(o) => setReviewOrder(o)}
          onChat={handleChatWithUser}
        />
      ) : currentPath === 'admin' ? (
        <AdminPanel />
      ) : currentPath === 'community' ? (
        <CommunityForum currentUser={currentUser} />
      ) : (
        <ProfilePage 
          user={currentUser} 
          currentUserId={currentUser?.id || null} 
          currentUserRole={currentUser?.role} 
          onReviewChange={refreshData}
          onChatClick={(target) => setChattingWith(target)}
        />
      )}

      {/* Modals */}
      {chattingWith && currentUser && (
        <ChatRoom 
          currentUser={currentUser} 
          receiver={chattingWith} 
          onClose={() => setChattingWith(null)} 
        />
      )}

      {showDeliveryModal && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-[40px] p-10 shadow-2xl relative border border-white/10">
            <button onClick={() => setShowDeliveryModal(null)} className="absolute top-8 right-8 text-slate-400 hover:text-white"><X size={20}/></button>
            <div className="w-16 h-16 bg-chinar/10 text-chinar rounded-2xl flex items-center justify-center mx-auto mb-6"><FileCheck size={32}/></div>
            <h2 className="text-2xl font-black text-center mb-6">Submit Delivery</h2>
            <textarea 
              id="del-note" 
              defaultValue={showDeliveryModal.initialNote}
              placeholder="Write a note to the client..." 
              className="w-full p-5 bg-slate-50 dark:bg-slate-800 rounded-2xl border-none outline-none font-medium mb-6 resize-none" 
              rows={5} 
            />
            <button onClick={() => handleDeliver((document.getElementById('del-note') as HTMLTextAreaElement).value)} className="w-full bg-chinar text-white py-5 rounded-2xl font-black uppercase tracking-widest text-xs">Submit Work</button>
          </div>
        </div>
      )}

      {showDisputeModal && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-[40px] p-10 shadow-2xl relative border-2 border-red-100">
            <button onClick={() => setShowDisputeModal(null)} className="absolute top-8 right-8 text-slate-400 hover:text-white"><X size={20}/></button>
            <div className="w-16 h-16 bg-red-50 text-red-500 rounded-2xl flex items-center justify-center mx-auto mb-6"><Scale size={32}/></div>
            <h2 className="text-2xl font-black text-center mb-6 text-red-600">Flag Dispute</h2>
            <p className="text-xs text-slate-500 text-center mb-6 font-medium leading-relaxed">Admin will manually review all chat records and submission files.</p>
            <textarea id="disp-reason" placeholder="Explain the issue for Admin review..." className="w-full p-5 bg-slate-50 dark:bg-slate-800 rounded-2xl border-none outline-none font-medium mb-6" rows={4} />
            <button onClick={() => handleDispute((document.getElementById('disp-reason') as HTMLTextAreaElement).value)} className="w-full bg-red-500 text-white py-5 rounded-2xl font-black uppercase tracking-widest text-xs">Initiate Arbitration</button>
          </div>
        </div>
      )}

      {showWithdrawModal && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-[40px] p-12 shadow-2xl relative">
            <button onClick={() => setShowWithdrawModal(false)} className="absolute top-8 right-8 text-slate-400 hover:text-white"><X size={20}/></button>
            <h2 className="text-3xl font-black mb-6">Withdraw Funds</h2>
            <div className="space-y-6">
              <input id="upi-id" placeholder="UPI ID (name@upi)" className="w-full p-5 bg-slate-50 dark:bg-slate-800 rounded-2xl outline-none font-bold" />
              <input id="withdraw-amt" type="number" defaultValue={currentUser?.walletBalance} className="w-full p-5 bg-slate-50 dark:bg-slate-800 rounded-2xl outline-none font-black text-2xl" />
              <button onClick={() => handleWithdraw(Number((document.getElementById('withdraw-amt') as HTMLInputElement).value), (document.getElementById('upi-id') as HTMLInputElement).value)} className="w-full bg-chinar text-white py-6 rounded-3xl font-black uppercase text-xs">Confirm</button>
            </div>
          </div>
        </div>
      )}

      {showVerifyModal && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-[48px] p-12 shadow-2xl border border-white/10 text-center relative">
            <button onClick={() => setShowVerifyModal(false)} className="absolute top-8 right-8 text-slate-400 hover:text-white"><X size={20}/></button>
            <ShieldAlert size={48} className="text-chinar mx-auto mb-6" />
            <h2 className="text-2xl font-black mb-2">Identity Verification</h2>
            <p className="text-slate-500 mb-8 text-sm">Upload Aadhar to unlock withdrawals.</p>
            <div className="border-4 border-dashed border-slate-100 p-10 rounded-3xl mb-8"><Upload className="mx-auto text-slate-300" size={40} /></div>
            <button onClick={handleVerify} className="w-full bg-chinar text-white py-6 rounded-3xl font-black uppercase text-xs">Complete Verification</button>
          </div>
        </div>
      )}

      {showAuth && <AuthModal onClose={() => setShowAuth(false)} onLogin={(u) => { setCurrentUser(u); refreshData(); setShowAuth(false); }} />}
      
      {showJobWizard && (
        <JobPostingWizard 
          onClose={() => setShowJobWizard(false)} 
          onSubmit={(d) => { 
            db.saveJob({
              ...d, 
              budget: Number(d.budget), // Ensure numeric budget
              id: 'J-' + Date.now(), 
              clientId: currentUser!.id, 
              status: JobStatus.OPEN, 
              proposalsCount: 0
            }); 
            refreshData(); 
            setShowJobWizard(false); 
            setCurrentPath('dashboard'); 
          }} 
        />
      )}

      {showPayment && (
        <PaymentModal 
          amount={showPayment.amount} 
          onSuccess={async () => { 
            await db.createOrder(currentUser!.id, showPayment.freelancerId, showPayment.amount, showPayment.serviceId); 
            await refreshData(); 
            setCurrentPath('dashboard'); 
            setShowPayment(null); 
          }} 
          onClose={() => setShowPayment(null)} 
        />
      )}

      {editingService && <EditServiceModal service={editingService} onClose={() => setEditingService(null)} onSave={(s) => { db.saveService(s); refreshData(); setEditingService(null); }} />}
      {reviewOrder && <ReviewModal order={reviewOrder} reviewerId={currentUser!.id} reviewerName={currentUser!.name} isReviewingClient={currentUser!.role === UserRole.FREELANCER} onClose={() => setReviewOrder(null)} onSubmit={async (id, rev) => { await db.saveUserReview(id, rev); await refreshData(); }} />}
      
      <AIAssistant />
      {showLiveSupport && <LiveSupport onClose={() => setShowLiveSupport(false)} />}
    </Layout>
  );
};

export default App;
