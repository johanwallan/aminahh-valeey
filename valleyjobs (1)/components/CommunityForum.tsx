
import React, { useState, useEffect } from 'react';
import { 
  MessageSquare, 
  ThumbsUp, 
  Plus, 
  Search, 
  User as UserIcon, 
  Send, 
  Sparkles, 
  X, 
  Filter, 
  ChevronRight 
} from 'lucide-react';
import { ForumPost, User } from '../types';
import { db } from '../services/database';

interface CommunityForumProps {
  currentUser: User | null;
}

const CommunityForum: React.FC<CommunityForumProps> = ({ currentUser }) => {
  const [posts, setPosts] = useState<ForumPost[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [search, setSearch] = useState('');
  const [newPost, setNewPost] = useState({ title: '', content: '', category: 'Handicrafts' });

  const categories = ['Handicrafts', 'Tech', 'Marketing', 'Business Tips', 'Showcase'];

  useEffect(() => {
    setPosts(db.getForumPosts());
  }, []);

  const handleCreatePost = () => {
    if (!currentUser || !newPost.title || !newPost.content) return;
    
    const post: ForumPost = {
      id: 'FP-' + Date.now(),
      authorId: currentUser.id,
      authorName: currentUser.name,
      title: newPost.title,
      content: newPost.content,
      category: newPost.category,
      likes: 0,
      replies: 0,
      timestamp: Date.now()
    };
    
    db.addForumPost(post);
    setPosts(prev => [post, ...prev]);
    setShowAddModal(false);
    setNewPost({ title: '', content: '', category: 'Handicrafts' });
  };

  const filteredPosts = posts.filter(p => 
    p.title.toLowerCase().includes(search.toLowerCase()) || 
    p.category.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="max-w-7xl mx-auto px-4 py-10 space-y-12 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-8">
        <div>
           <h1 className="text-5xl font-black text-slate-900 dark:text-white tracking-tighter leading-none mb-3">Community Hub</h1>
           <p className="text-slate-500 dark:text-slate-400 font-bold text-lg italic">The collective wisdom of Kashmir's professional workforce.</p>
        </div>
        <button 
          onClick={() => currentUser ? setShowAddModal(true) : alert("Please sign in to join the discussion.")}
          className="bg-chinar text-white px-8 py-5 rounded-[28px] font-black uppercase tracking-widest text-xs shadow-2xl shadow-chinar/20 hover:scale-105 transition-all flex items-center gap-3"
        >
          <Plus size={18}/> New Discussion
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-8 space-y-6">
          <div className="relative">
             <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
             <input 
               type="text" 
               placeholder="Search topics, categories..." 
               value={search}
               onChange={e => setSearch(e.target.value)}
               className="w-full pl-16 pr-6 py-6 bg-white dark:bg-slate-900 rounded-[32px] border border-slate-100 dark:border-slate-800 shadow-sm outline-none focus:ring-4 focus:ring-chinar/5 font-bold"
             />
          </div>

          <div className="space-y-6">
            {filteredPosts.length > 0 ? filteredPosts.map(post => (
              <div key={post.id} className="bg-white dark:bg-slate-900 p-8 rounded-[40px] border border-slate-100 dark:border-slate-800 shadow-sm hover:shadow-xl transition-all group">
                 <div className="flex justify-between items-start mb-6">
                    <span className="bg-chinar/5 text-chinar px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest border border-chinar/10">
                       {post.category}
                    </span>
                    <span className="text-[9px] font-black text-slate-300 uppercase">{new Date(post.timestamp).toLocaleDateString()}</span>
                 </div>
                 <h3 className="text-2xl font-black text-slate-900 dark:text-white mb-4 group-hover:text-chinar transition-colors leading-tight">{post.title}</h3>
                 <p className="text-slate-600 dark:text-slate-400 font-medium leading-relaxed mb-8 line-clamp-3">{post.content}</p>
                 <div className="flex justify-between items-center pt-6 border-t border-slate-50 dark:border-slate-800">
                    <div className="flex items-center gap-3">
                       <img src={`https://i.pravatar.cc/100?u=${post.authorId}`} className="w-8 h-8 rounded-xl" />
                       <span className="text-[10px] font-black text-slate-400 uppercase">{post.authorName}</span>
                    </div>
                    <div className="flex gap-4">
                       <button className="flex items-center gap-1.5 text-[10px] font-black text-slate-400 uppercase tracking-widest hover:text-chinar transition-colors">
                          <ThumbsUp size={14} /> {post.likes}
                       </button>
                       <button className="flex items-center gap-1.5 text-[10px] font-black text-slate-400 uppercase tracking-widest hover:text-chinar transition-colors">
                          <MessageSquare size={14} /> {post.replies} Replies
                       </button>
                    </div>
                 </div>
              </div>
            )) : (
              <div className="py-20 text-center opacity-30">
                 <MessageSquare size={64} className="mx-auto mb-6" />
                 <h3 className="text-xl font-black uppercase tracking-widest">No discussions found.</h3>
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-4 space-y-8">
           <div className="bg-white dark:bg-slate-900 rounded-[40px] p-8 border border-slate-100 dark:border-slate-800 shadow-sm">
              <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-8">Trending Categories</h4>
              <div className="space-y-3">
                 {categories.map(cat => (
                   <button key={cat} onClick={() => setSearch(cat)} className="w-full flex justify-between items-center p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl hover:bg-chinar/5 group transition-all">
                      <span className="text-xs font-black text-slate-600 dark:text-slate-300 group-hover:text-chinar">{cat}</span>
                      <ChevronRight size={16} className="text-slate-300 group-hover:text-chinar" />
                   </button>
                 ))}
              </div>
           </div>
           <div className="bg-chinar text-white rounded-[40px] p-10 shadow-2xl relative overflow-hidden group">
              <Sparkles size={48} className="text-saffron mb-8" />
              <h4 className="text-2xl font-black mb-4 leading-tight">Professional Networking</h4>
              <p className="text-white/70 text-sm font-medium leading-relaxed">Collaborate on large-scale valley projects with other verified professionals.</p>
              <div className="absolute -bottom-10 -right-10 w-48 h-48 bg-white/10 rounded-full blur-[80px] group-hover:scale-150 transition-transform"></div>
           </div>
        </div>
      </div>

      {showAddModal && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-md animate-in fade-in duration-300">
           <div className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-[48px] p-12 shadow-2xl border border-white/10 relative">
              <button onClick={() => setShowAddModal(false)} className="absolute top-8 right-8 text-slate-400 hover:text-white"><X size={24}/></button>
              <h2 className="text-3xl font-black text-center mb-10 tracking-tighter">Start Discussion</h2>
              <div className="space-y-6">
                 <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Topic Title</label>
                    <input 
                      type="text" 
                      value={newPost.title}
                      onChange={e => setNewPost({...newPost, title: e.target.value})}
                      placeholder="What's on your mind?" 
                      className="w-full p-5 bg-slate-50 dark:bg-slate-800 rounded-2xl outline-none font-bold focus:ring-4 focus:ring-chinar/10" 
                    />
                 </div>
                 <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Category</label>
                    <select 
                      value={newPost.category}
                      onChange={e => setNewPost({...newPost, category: e.target.value})}
                      className="w-full p-5 bg-slate-50 dark:bg-slate-800 rounded-2xl outline-none font-bold focus:ring-4 focus:ring-chinar/10"
                    >
                       {categories.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                 </div>
                 <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Insights</label>
                    <textarea 
                      rows={5}
                      value={newPost.content}
                      onChange={e => setNewPost({...newPost, content: e.target.value})}
                      placeholder="Share your experience or ask a question..." 
                      className="w-full p-5 bg-slate-50 dark:bg-slate-800 rounded-2xl outline-none font-medium focus:ring-4 focus:ring-chinar/10 resize-none"
                    />
                 </div>
                 <button onClick={handleCreatePost} className="w-full bg-chinar text-white py-6 rounded-3xl font-black uppercase tracking-widest text-xs shadow-2xl shadow-chinar/20 active:scale-95 transition-all">Publish Topic</button>
              </div>
           </div>
        </div>
      )}
    </div>
  );
};

export default CommunityForum;
