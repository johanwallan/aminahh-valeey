
import React, { useState, useMemo } from 'react';
import { X, Star, Check, Sparkles, ThumbsUp } from 'lucide-react';
import { Order, Review, User } from '../types';
import { db } from '../services/database';

interface ReviewModalProps {
  order: Order;
  reviewerId: string;
  reviewerName: string;
  isReviewingClient: boolean;
  onClose: () => void;
  onSubmit: (targetUserId: string, review: Review) => void;
}

const ReviewModal: React.FC<ReviewModalProps> = ({ 
  order, 
  reviewerId, 
  reviewerName, 
  isReviewingClient, 
  onClose, 
  onSubmit 
}) => {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [endorsedSkills, setEndorsedSkills] = useState<string[]>([]);
  const [targetUser, setTargetUser] = useState<User | null>(null);

  const targetUserId = isReviewingClient ? order.clientId : order.freelancerId;

  React.useEffect(() => {
    db.getUser(targetUserId).then(u => setTargetUser(u));
  }, [targetUserId]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    const newReview: Review = {
      id: 'REV-' + Date.now(),
      reviewerId,
      reviewerName,
      rating,
      comment,
      date: 'Just now',
      endorsedSkills: !isReviewingClient ? endorsedSkills : []
    };

    setTimeout(() => {
      onSubmit(targetUserId, newReview);
      onClose();
    }, 1000);
  };

  const toggleSkill = (skill: string) => {
    setEndorsedSkills(prev => 
      prev.includes(skill) ? prev.filter(s => s !== skill) : [...prev, skill]
    );
  };

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
      <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-[40px] shadow-2xl overflow-hidden relative border border-slate-100 dark:border-slate-800 flex flex-col max-h-[90vh]">
        <button onClick={onClose} className="absolute top-8 right-8 text-slate-400 hover:text-slate-600 p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-all z-20">
          <X size={24} />
        </button>

        <div className="kashmiri-gradient p-10 text-white text-center shrink-0">
          <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Star size={32} className="text-saffron fill-saffron" />
          </div>
          <h2 className="text-2xl font-black">Professional Review</h2>
          <p className="text-white/70 mt-1 text-sm font-medium">Rate your experience with {targetUser?.name || 'the professional'}.</p>
        </div>

        <form onSubmit={handleSubmit} className="p-10 space-y-8 overflow-y-auto scrollbar-hide">
          <div className="text-center">
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Rating Experience</label>
            <div className="flex justify-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className="p-1 transition-transform active:scale-90"
                >
                  <Star 
                    size={36} 
                    fill={star <= rating ? '#F4A460' : 'none'} 
                    stroke={star <= rating ? '#F4A460' : '#CBD5E1'}
                    className="transition-colors duration-300"
                  />
                </button>
              ))}
            </div>
            <p className="mt-3 text-sm font-black text-chinar dark:text-saffron uppercase tracking-widest">
              {rating === 5 ? 'Excellent' : rating === 4 ? 'Very Good' : rating === 3 ? 'Good' : rating === 2 ? 'Fair' : 'Poor'}
            </p>
          </div>

          {!isReviewingClient && targetUser?.skills && targetUser.skills.length > 0 && (
             <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Endorse Expertise</label>
                <div className="flex flex-wrap gap-2">
                   {targetUser.skills.map(skill => (
                      <button
                        key={skill}
                        type="button"
                        onClick={() => toggleSkill(skill)}
                        className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all border-2 ${endorsedSkills.includes(skill) ? 'border-chinar bg-chinar/5 text-chinar' : 'border-slate-100 text-slate-400'}`}
                      >
                         <ThumbsUp size={12} fill={endorsedSkills.includes(skill) ? 'currentColor' : 'none'} />
                         {skill}
                      </button>
                   ))}
                </div>
             </div>
          )}

          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Professional Feedback</label>
            <textarea
              required
              rows={4}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Tell us about the communication, quality, and professionalism..."
              className="w-full p-5 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 outline-none focus:ring-4 focus:ring-chinar/10 font-medium text-slate-700 dark:text-slate-300 transition-all resize-none"
            />
          </div>

          <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl flex items-center gap-3 border border-dashed border-slate-200 dark:border-slate-700">
             <Sparkles size={16} className="text-chinar" />
             <p className="text-[10px] font-bold text-slate-500 uppercase tracking-tight">Your review helps maintain the valley's professional standards.</p>
          </div>

          <button 
            type="submit" 
            disabled={isSubmitting}
            className="w-full bg-chinar text-white py-5 rounded-2xl font-black hover:bg-chinar/90 transition-all shadow-xl shadow-chinar/20 flex items-center justify-center gap-3 disabled:opacity-50"
          >
            {isSubmitting ? 'Submitting...' : 'Post Review'} <Check size={20} />
          </button>
        </form>
      </div>
    </div>
  );
};

export default ReviewModal;
