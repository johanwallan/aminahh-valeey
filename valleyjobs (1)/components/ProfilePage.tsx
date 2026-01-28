
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  User as UserType, 
  UserRole, 
  JobPost,
  Review,
  ServiceListing,
  PortfolioItem
} from '../types';
import { 
  MapPin, 
  Calendar, 
  Star, 
  ShieldCheck, 
  MessageSquare,
  IndianRupee, 
  ShieldAlert,
  Briefcase,
  Layers,
  Award,
  ExternalLink,
  ChevronRight,
  TrendingUp,
  Image as ImageIcon,
  X,
  Edit3,
  Save,
  RotateCcw,
  MessageSquareQuote,
  CheckCircle2,
  Camera,
  Upload,
  MailCheck,
  CheckCircle,
  ThumbsUp
} from 'lucide-react';
import { db } from '../services/database';
import JobCard from './JobCard';
import ServiceCard from './ServiceCard';
import ReviewItem from './ReviewItem';
import ServiceDetailModal from './ServiceDetailModal';

interface ProfilePageProps {
  user: UserType | null;
  currentUserId: string | null;
  currentUserRole: UserRole | undefined;
  postedJobs?: JobPost[];
  onChatClick?: (user: UserType) => void;
  onReviewChange?: () => void;
  onHireClick?: (service: ServiceListing) => void;
  onEditService?: (service: ServiceListing) => void;
}

const ProfilePage: React.FC<ProfilePageProps> = ({ 
  user, 
  currentUserId, 
  currentUserRole,
  postedJobs = [], 
  onChatClick,
  onReviewChange,
  onHireClick,
  onEditService
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'work' | 'reviews'>('overview');
  const [selectedPortfolioItem, setSelectedPortfolioItem] = useState<PortfolioItem | null>(null);
  const [selectedServiceForDetail, setSelectedServiceForDetail] = useState<ServiceListing | null>(null);
  
  // Bio Editing State
  const [isEditingBio, setIsEditingBio] = useState(false);
  const [bioValue, setBioValue] = useState(user?.bio || '');
  const [isSavingBio, setIsSavingBio] = useState(false);
  
  // Avatar Upload State
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);

  const reviews = useMemo(() => user?.reviews || [], [user?.reviews]);
  const isFreelancer = user?.role === UserRole.FREELANCER;
  const isOwnProfile = currentUserId === user?.id;

  const userServices = useMemo(() => {
    return user ? db.getServices().filter(s => s.freelancerId === user.id) : [];
  }, [user?.id]);

  useEffect(() => {
    if (user) setBioValue(user.bio || '');
  }, [user]);

  if (!user) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-40 text-center animate-in fade-in duration-500">
        <div className="w-24 h-24 bg-slate-100 dark:bg-slate-800 rounded-[32px] flex items-center justify-center mx-auto mb-8 text-slate-300">
          <Briefcase size={48} />
        </div>
        <h2 className="text-3xl font-black text-slate-900 dark:text-white mb-2 tracking-tight">Profile Not Found</h2>
        <p className="text-slate-500 dark:text-slate-400 font-medium italic">The professional workspace you are looking for is currently unavailable.</p>
      </div>
    );
  }

  const handleUpdateReview = (id: string, comment: string, rating: number) => {
    const review = reviews.find(r => r.id === id);
    if (review) {
      const updatedReview = { ...review, comment, rating, date: 'Edited just now' };
      db.saveUserReview(user.id, updatedReview);
      onReviewChange?.();
    }
  };

  const handleDeleteReview = (id: string) => {
    db.deleteUserReview(user.id, id);
    onReviewChange?.();
  };

  const handleSaveBio = async () => {
    if (!user) return;
    setIsSavingBio(true);
    try {
      const updatedUser = { ...user, bio: bioValue };
      await db.updateUser(updatedUser);
      setIsEditingBio(false);
      onReviewChange?.();
    } catch (error) {
      console.error("Failed to save bio:", error);
      alert("Could not update your bio. Please try again.");
    } finally {
      setIsSavingBio(false);
    }
  };

  const handleAvatarClick = () => {
    if (isOwnProfile) {
      fileInputRef.current?.click();
    }
  };

  const handleAvatarFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    if (!file.type.startsWith('image/')) {
      alert("Please upload a valid image file.");
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      alert("Profile picture must be under 2MB.");
      return;
    }

    setIsUploadingAvatar(true);
    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64String = reader.result as string;
      try {
        const updatedUser = { ...user, avatar: base64String };
        await db.updateUser(updatedUser);
        onReviewChange?.();
      } catch (error) {
        console.error("Avatar update failed:", error);
      } finally {
        setIsUploadingAvatar(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const stats = [
    { label: 'Jobs Completed', value: user.jobsCompleted || 0, icon: CheckCircle2 },
    { label: 'Avg Rating', value: `${user.rating || 5.0}/5`, icon: Star },
    { label: 'Reviews', value: reviews.length, icon: MessageSquareQuote },
    { label: 'Member Since', value: user.joinedDate, icon: Calendar },
  ];

  if (isFreelancer) {
    stats.unshift({ label: 'Total Earnings', value: `₹${(user.totalEarnings || 0).toLocaleString()}`, icon: IndianRupee });
  }

  // Group endorsements by skill
  const skillEndorsementsGrouped = useMemo(() => {
    if (!user.endorsements) return {};
    return user.endorsements.reduce((acc, curr) => {
      acc[curr.skill] = (acc[curr.skill] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
  }, [user.endorsements]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 animate-in fade-in duration-700">
      {/* Profile Hero Header */}
      <div className="relative mb-12">
        <div className="h-64 md:h-80 w-full kashmiri-gradient rounded-[48px] overflow-hidden shadow-2xl relative">
          <div className="absolute inset-0 bg-black/10 backdrop-blur-[2px]"></div>
          {/* Decorative elements */}
          <div className="absolute top-10 right-10 w-32 h-32 bg-white/10 rounded-full blur-3xl"></div>
          <div className="absolute bottom-10 left-10 w-48 h-48 bg-saffron/20 rounded-full blur-[100px]"></div>
        </div>

        <div className="max-w-6xl mx-auto px-8 md:px-12 -mt-24 relative z-10">
          <div className="flex flex-col md:flex-row items-end gap-8">
            <div className="relative group">
              <div 
                onClick={handleAvatarClick}
                className={`w-40 h-40 md:w-48 md:h-48 rounded-[56px] border-[8px] border-white dark:border-slate-900 shadow-2xl bg-white dark:bg-slate-800 overflow-hidden relative ${isOwnProfile ? 'cursor-pointer group' : ''}`}
              >
                <img 
                  src={user.avatar} 
                  alt={user.name} 
                  className={`w-full h-full object-cover transition-all duration-500 ${isUploadingAvatar ? 'opacity-30 blur-sm' : ''} ${isOwnProfile ? 'group-hover:scale-110' : ''}`}
                />
                {isOwnProfile && (
                  <div className="absolute inset-0 bg-black/40 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    <Camera size={32} className="text-white mb-2" />
                    <span className="text-white text-[10px] font-black uppercase tracking-widest">Change Photo</span>
                  </div>
                )}
                {isUploadingAvatar && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-8 h-8 border-4 border-chinar border-t-transparent rounded-full animate-spin"></div>
                  </div>
                )}
              </div>
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleAvatarFileChange} 
                accept="image/*" 
                className="hidden" 
              />
              
              {user.isIdentityVerified && (
                <div className="absolute bottom-4 right-4 bg-chinar text-white p-2 rounded-2xl border-4 border-white dark:border-slate-900 shadow-lg" title="Identity Verified">
                  <ShieldCheck size={24} />
                </div>
              )}
            </div>
            
            <div className="flex-1 pb-4 text-center md:text-left">
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 mb-3">
                <h1 className="text-4xl md:text-5xl font-black text-slate-900 dark:text-white tracking-tight">{user.name}</h1>
                
                {/* Status Badges */}
                <div className="flex flex-wrap gap-2 items-center">
                  {user.isIdentityVerified && (
                    <div className="flex items-center gap-1.5 bg-chinar/10 text-chinar px-3 py-1.5 rounded-full border border-chinar/20 text-[10px] font-black uppercase tracking-widest shadow-sm" title="Identity Verified by Government Documents">
                      <ShieldCheck size={12} />
                      ID Verified
                    </div>
                  )}
                  {user.isVerified && (
                    <div className="flex items-center gap-1.5 bg-blue-500/10 text-blue-600 px-3 py-1.5 rounded-full border border-blue-500/20 text-[10px] font-black uppercase tracking-widest shadow-sm" title="Email Address Verified">
                      <MailCheck size={12} />
                      Email Verified
                    </div>
                  )}
                  {user.rating >= 4.8 && (
                    <div className="flex items-center gap-1.5 bg-saffron/10 text-saffron px-3 py-1.5 rounded-full border border-saffron/20 text-[10px] font-black uppercase tracking-widest shadow-sm" title="Consistently High Professional Performance">
                      <Star size={12} fill="currentColor" />
                      Top Rated
                    </div>
                  )}
                </div>
              </div>
              
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-6 text-slate-500 dark:text-slate-400 font-bold">
                <div className="flex items-center gap-2"><MapPin size={18} className="text-chinar" /> {user.location}, Kashmir</div>
                <div className="flex items-center gap-2"><Award size={18} className="text-saffron" /> Premium Professional</div>
              </div>
            </div>

            <div className="flex gap-4 pb-4 w-full md:w-auto justify-center">
              {!isOwnProfile && (
                <>
                  <button 
                    onClick={() => onChatClick?.(user)}
                    className="bg-white dark:bg-slate-800 text-chinar dark:text-saffron p-5 rounded-[24px] border-2 border-slate-100 dark:border-slate-700 shadow-xl hover:scale-105 transition-all"
                  >
                    <MessageSquare size={24} />
                  </button>
                  <button 
                    onClick={() => isFreelancer && userServices.length > 0 ? onHireClick?.(userServices[0]) : alert("No direct hire listing found. Please check 'Portfolio & Services'.")}
                    className="bg-chinar text-white px-8 py-5 rounded-[24px] font-black uppercase tracking-widest text-xs shadow-2xl shadow-chinar/30 hover:bg-chinar/90 transition-all hover:-translate-y-1 active:scale-95 flex items-center gap-3"
                  >
                    {isFreelancer ? 'Hire Expert' : 'Connect'} <ChevronRight size={18} />
                  </button>
                </>
              )}
              {isOwnProfile && (
                <button 
                  onClick={() => setActiveTab('overview')}
                  className="bg-chinar text-white px-8 py-5 rounded-[24px] font-black uppercase tracking-widest text-xs shadow-2xl shadow-chinar/30 hover:bg-chinar/90 transition-all hover:-translate-y-1 active:scale-95 flex items-center gap-3"
                >
                  <TrendingUp size={18} /> My Dashboard
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
        {/* Left Sidebar */}
        <div className="lg:col-span-4 space-y-8">
          {/* Quick Stats */}
          <div className="bg-white dark:bg-slate-900 rounded-[40px] border border-slate-100 dark:border-slate-800 p-8 shadow-sm">
            <h3 className="text-xs font-black uppercase tracking-[0.2em] text-slate-400 mb-8">Performance Metrics</h3>
            <div className="grid grid-cols-1 gap-6">
              {stats.map((stat, i) => (
                <div key={i} className="flex items-center gap-4 group">
                  <div className="w-12 h-12 rounded-2xl bg-slate-50 dark:bg-slate-800 flex items-center justify-center text-chinar dark:text-saffron group-hover:scale-110 transition-transform">
                    <stat.icon size={22} />
                  </div>
                  <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{stat.label}</p>
                    <p className="text-lg font-black text-slate-900 dark:text-white leading-none mt-1">{stat.value}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Skill Endorsements */}
          {isFreelancer && Object.keys(skillEndorsementsGrouped).length > 0 && (
            <div className="bg-white dark:bg-slate-900 rounded-[40px] border border-slate-100 dark:border-slate-800 p-8 shadow-sm">
              <h3 className="text-xs font-black uppercase tracking-[0.2em] text-slate-400 mb-6">Skill Endorsements</h3>
              <div className="space-y-4">
                {Object.entries(skillEndorsementsGrouped).map(([skill, count]) => (
                  <div key={skill} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                       <ThumbsUp size={14} className="text-chinar" />
                       <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{skill}</span>
                    </div>
                    <span className="bg-chinar/10 text-chinar px-2 py-0.5 rounded-lg text-[10px] font-black">+{count}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Skills / Focus */}
          <div className="bg-white dark:bg-slate-900 rounded-[40px] border border-slate-100 dark:border-slate-800 p-8 shadow-sm">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xs font-black uppercase tracking-[0.2em] text-slate-400">Expertise & Skills</h3>
              {isOwnProfile && (
                <button className="text-chinar dark:text-saffron hover:opacity-70 transition-all">
                  <Edit3 size={14} />
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {user.skills?.map((skill, i) => (
                <span key={i} className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-700 hover:border-chinar hover:text-chinar transition-all cursor-default">
                  {skill}
                </span>
              )) || <p className="text-slate-400 text-xs italic">No skills listed yet.</p>}
            </div>
          </div>

          {/* Security Banner */}
          <div className="bg-chinar/5 dark:bg-chinar/10 border border-chinar/20 p-6 rounded-[32px]">
             <div className="flex items-center gap-3 mb-3">
               <ShieldAlert className="text-chinar" size={20} />
               <span className="text-[10px] font-black uppercase tracking-widest text-chinar">Valley Trust Policy</span>
             </div>
             <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed font-medium">
               All professional engagements {isOwnProfile ? 'on your profile' : `with ${user.name}`} are protected by our **Escrow Shield**. Funds are only released upon your final approval.
             </p>
          </div>
        </div>

        {/* Right Content */}
        <div className="lg:col-span-8 space-y-12">
          {/* Tabs Navigation */}
          <div className="flex gap-8 border-b border-slate-100 dark:border-slate-800">
            <button 
              onClick={() => setActiveTab('overview')}
              className={`pb-4 text-xs font-black uppercase tracking-[0.2em] transition-all border-b-4 ${activeTab === 'overview' ? 'border-chinar text-chinar' : 'border-transparent text-slate-400'}`}
            >
              Overview
            </button>
            <button 
              onClick={() => setActiveTab('work')}
              className={`pb-4 text-xs font-black uppercase tracking-[0.2em] transition-all border-b-4 ${activeTab === 'work' ? 'border-chinar text-chinar' : 'border-transparent text-slate-400'}`}
            >
              {isFreelancer ? 'Portfolio & Services' : 'Posted Jobs'}
            </button>
            <button 
              onClick={() => setActiveTab('reviews')}
              className={`pb-4 text-xs font-black uppercase tracking-[0.2em] transition-all border-b-4 ${activeTab === 'reviews' ? 'border-chinar text-chinar' : 'border-transparent text-slate-400'}`}
            >
              Client Feedback ({reviews.length})
            </button>
          </div>

          {/* Tab Content */}
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            {activeTab === 'overview' && (
              <div className="space-y-12">
                <section>
                  <div className="flex justify-between items-center mb-6">
                    <h3 className="text-2xl font-black text-slate-900 dark:text-white">About Professional</h3>
                    {isOwnProfile && !isEditingBio && (
                      <button 
                        onClick={() => setIsEditingBio(true)}
                        className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-chinar dark:text-saffron hover:opacity-70 transition-all group"
                      >
                        <Edit3 size={14} className="group-hover:scale-110 transition-transform" /> Edit Bio
                      </button>
                    )}
                  </div>
                  
                  <div className={`bg-white dark:bg-slate-900 rounded-[40px] p-8 border shadow-sm transition-all duration-300 ${isEditingBio ? 'border-chinar ring-4 ring-chinar/5' : 'border-slate-100 dark:border-slate-800'}`}>
                    {isEditingBio ? (
                      <div className="space-y-4 animate-in fade-in duration-300">
                        <textarea 
                          rows={6}
                          value={bioValue}
                          onChange={(e) => setBioValue(e.target.value)}
                          placeholder="Introduce your professional journey in the valley..."
                          className="w-full p-6 bg-slate-50 dark:bg-slate-800/50 rounded-3xl border border-slate-100 dark:border-slate-700 outline-none focus:ring-4 focus:ring-chinar/10 text-slate-700 dark:text-slate-300 font-medium leading-relaxed resize-none"
                        />
                        <div className="flex justify-end gap-3">
                          <button 
                            onClick={() => { setIsEditingBio(false); setBioValue(user.bio || ''); }}
                            className="px-6 py-2.5 rounded-2xl text-[10px] font-black uppercase tracking-widest text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all"
                          >
                            Cancel
                          </button>
                          <button 
                            onClick={handleSaveBio}
                            disabled={isSavingBio}
                            className="bg-chinar text-white px-8 py-2.5 rounded-2xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2 shadow-lg shadow-chinar/20 active:scale-95 disabled:opacity-50 transition-all"
                          >
                            {isSavingBio ? <RotateCcw size={14} className="animate-spin" /> : <Save size={14} />}
                            {isSavingBio ? 'Saving...' : 'Save Description'}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="leading-relaxed text-slate-600 dark:text-slate-300 font-medium text-lg">
                        {user.bio || "This professional is building a high-impact digital presence in Kashmir. Stay tuned for a detailed bio."}
                      </div>
                    )}
                  </div>
                </section>

                {isFreelancer && (
                   <section>
                      <div className="flex justify-between items-center mb-6">
                        <h3 className="text-2xl font-black text-slate-900 dark:text-white">Featured Portfolio</h3>
                        <button onClick={() => setActiveTab('work')} className="text-chinar font-black text-[10px] uppercase tracking-widest flex items-center gap-1">View All <ExternalLink size={12}/></button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                        {(user.portfolio || []).slice(0, 3).map((item) => (
                          <div 
                            key={item.id} 
                            onClick={() => setSelectedPortfolioItem(item)}
                            className="group relative aspect-[4/3] rounded-[32px] overflow-hidden cursor-pointer shadow-lg hover:shadow-2xl transition-all"
                          >
                            <img src={item.image} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" alt={item.title} />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-6">
                               <p className="text-white font-black text-xs uppercase tracking-widest">{item.title}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                   </section>
                )}

                {reviews.length > 0 && (
                  <section>
                    <div className="flex justify-between items-center mb-6">
                      <h3 className="text-2xl font-black text-slate-900 dark:text-white">Latest Feedback</h3>
                      <button onClick={() => setActiveTab('reviews')} className="text-chinar font-black text-[10px] uppercase tracking-widest">See All Reviews</button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {reviews.slice(0, 2).map(review => (
                        <div key={review.id} className="bg-white dark:bg-slate-900 p-6 rounded-[32px] border border-slate-100 dark:border-slate-800 shadow-sm">
                          <div className="flex gap-1 text-saffron mb-3">
                            {[...Array(5)].map((_, i) => <Star key={i} size={14} fill={i < review.rating ? 'currentColor' : 'none'} />)}
                          </div>
                          <p className="text-slate-600 dark:text-slate-300 text-sm font-medium line-clamp-3 mb-4 italic">"{review.comment}"</p>
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <img src={`https://i.pravatar.cc/100?u=${review.reviewerId}`} className="w-8 h-8 rounded-full border border-slate-100" alt={review.reviewerName} />
                              <span className="text-xs font-black text-slate-900 dark:text-white">{review.reviewerName}</span>
                            </div>
                            {review.endorsedSkills && review.endorsedSkills.length > 0 && (
                               <div className="bg-chinar/5 text-chinar px-2 py-1 rounded text-[8px] font-black uppercase">
                                  Endorsed Skills
                               </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                )}
              </div>
            )}

            {activeTab === 'work' && (
              <div className="space-y-12">
                {isFreelancer ? (
                  <>
                    <section>
                      <h3 className="text-2xl font-black text-slate-900 dark:text-white mb-8">Active Service Listings</h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
                        {userServices.map(service => (
                          <ServiceCard 
                            key={service.id} 
                            service={service} 
                            canEdit={isOwnProfile}
                            onEdit={onEditService}
                            onClick={() => setSelectedServiceForDetail(service)}
                          />
                        ))}
                        {isOwnProfile && userServices.length === 0 && (
                          <div className="text-center py-20 bg-slate-50 dark:bg-slate-800/50 rounded-[48px] border-2 border-dashed border-slate-200 dark:border-slate-800 col-span-full">
                            <Layers size={48} className="text-slate-300 mx-auto mb-4" />
                            <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">You haven't listed any services yet.</p>
                          </div>
                        )}
                      </div>
                    </section>

                    <section>
                      <h3 className="text-2xl font-black text-slate-900 dark:text-white mb-8">Full Portfolio</h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                        {(user.portfolio || []).map((item) => (
                          <div 
                            key={item.id} 
                            onClick={() => setSelectedPortfolioItem(item)}
                            className="group relative aspect-square rounded-[32px] overflow-hidden cursor-pointer shadow-lg hover:shadow-2xl transition-all"
                          >
                            <img src={item.image} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" alt={item.title} />
                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                               <ImageIcon className="text-white" size={32} />
                            </div>
                          </div>
                        ))}
                      </div>
                    </section>
                  </>
                ) : (
                  <section>
                    <h3 className="text-2xl font-black text-slate-900 dark:text-white mb-8">Currently Recruiting</h3>
                    <div className="grid grid-cols-1 gap-6">
                      {postedJobs.length > 0 ? (
                        postedJobs.map(job => <JobCard key={job.id} job={job} />)
                      ) : (
                        <div className="text-center py-20 bg-slate-50 dark:bg-slate-800/50 rounded-[48px] border-2 border-dashed border-slate-200 dark:border-slate-800">
                           <Briefcase size={48} className="text-slate-300 mx-auto mb-4" />
                           <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">No public job posts active.</p>
                        </div>
                      )}
                    </div>
                  </section>
                )}
              </div>
            )}

            {activeTab === 'reviews' && (
              <div className="space-y-8">
                <div className="bg-white dark:bg-slate-900 rounded-[40px] p-10 border border-slate-100 dark:border-slate-800 shadow-sm flex flex-col md:flex-row items-center gap-12">
                   <div className="text-center">
                      <p className="text-7xl font-black text-slate-900 dark:text-white leading-none mb-4">{user.rating || 5.0}</p>
                      <div className="flex justify-center gap-1 mb-2 text-saffron">
                        {[...Array(5)].map((_, i) => <Star key={i} size={20} fill={i < Math.floor(user.rating || 5) ? 'currentColor' : 'none'} />)}
                      </div>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{reviews.length} Verified Reviews</p>
                   </div>
                   <div className="flex-1 w-full space-y-3">
                      {[5, 4, 3, 2, 1].map((stars) => {
                        const count = reviews.filter(r => Math.floor(r.rating) === stars).length;
                        const pct = reviews.length ? (count / reviews.length) * 100 : (stars === 5 ? 100 : 0);
                        return (
                          <div key={stars} className="flex items-center gap-4">
                            <span className="text-[10px] font-black text-slate-400 w-4">{stars}</span>
                            <div className="flex-1 h-3 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                               <div className="h-full bg-chinar transition-all duration-1000" style={{ width: `${pct}%` }}></div>
                            </div>
                            <span className="text-[10px] font-black text-slate-400 w-8">{count}</span>
                          </div>
                        );
                      })}
                   </div>
                </div>

                <div className="space-y-6">
                  {reviews.length > 0 ? (
                    reviews.map(review => (
                      <ReviewItem 
                        key={review.id} 
                        review={review} 
                        currentUserId={currentUserId}
                        currentUserRole={currentUserRole}
                        onUpdate={handleUpdateReview}
                        onDelete={handleDeleteReview}
                      />
                    ))
                  ) : (
                    <div className="text-center py-20 bg-slate-50 dark:bg-slate-800/50 rounded-[48px] border-2 border-dashed border-slate-200 dark:border-slate-800">
                      <Star size={48} className="text-slate-300 mx-auto mb-4" />
                      <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">Establishing professional reputation...</p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Portfolio Lightbox */}
      {selectedPortfolioItem && (
        <div className="fixed inset-0 z-[300] bg-slate-950/95 backdrop-blur-xl flex items-center justify-center p-8 animate-in fade-in duration-300">
          <button onClick={() => setSelectedPortfolioItem(null)} className="absolute top-10 right-10 text-white hover:text-saffron transition-colors"><X size={32}/></button>
          <div className="max-w-5xl w-full flex flex-col items-center">
             <img src={selectedPortfolioItem.image} className="max-h-[70vh] rounded-[48px] shadow-2xl object-contain mb-8 border-8 border-white/5" alt={selectedPortfolioItem.title} />
             <h4 className="text-3xl font-black text-white text-center tracking-tight mb-2">{selectedPortfolioItem.title}</h4>
             <p className="text-white/50 text-[10px] font-black uppercase tracking-[0.4em]">Valley Project Showcase</p>
          </div>
        </div>
      )}

      {/* Service Detail Modal */}
      {selectedServiceForDetail && (
        <ServiceDetailModal 
          service={selectedServiceForDetail} 
          onClose={() => setSelectedServiceForDetail(null)} 
          onHire={(service) => {
            setSelectedServiceForDetail(null);
            onHireClick?.(service);
          }}
        />
      )}
    </div>
  );
};

export default ProfilePage;
