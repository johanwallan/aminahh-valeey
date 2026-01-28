
import React, { useState } from 'react';
import { Star, Edit2, Trash2, X, Check, ShieldAlert } from 'lucide-react';
import { Review, UserRole } from '../types';

interface ReviewItemProps {
  review: Review;
  currentUserId: string | null;
  currentUserRole: UserRole | undefined;
  onUpdate: (id: string, comment: string, rating: number) => void;
  onDelete: (id: string) => void;
}

const ReviewItem: React.FC<ReviewItemProps> = ({ 
  review, 
  currentUserId, 
  currentUserRole,
  onUpdate, 
  onDelete 
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editedComment, setEditedComment] = useState(review.comment);
  const [editedRating, setEditedRating] = useState(review.rating);

  const isOwner = currentUserId === review.reviewerId;
  const isAdmin = currentUserRole === UserRole.ADMIN;
  const canManage = isOwner || isAdmin;

  const handleSave = () => {
    onUpdate(review.id, editedComment, editedRating);
    setIsEditing(false);
  };

  return (
    <div className={`p-6 bg-white rounded-2xl border border-slate-100 shadow-sm transition-all hover:shadow-md ${isAdmin && !isOwner ? 'border-l-4 border-l-red-500' : ''}`}>
      <div className="flex justify-between items-start mb-3">
        <div className="flex items-center gap-1 text-[#F4A460]">
          {!isEditing ? (
            [...Array(5)].map((_, i) => (
              <Star 
                key={i} 
                size={14} 
                fill={i < review.rating ? '#F4A460' : 'none'} 
                stroke={i < review.rating ? '#F4A460' : '#CBD5E1'}
              />
            ))
          ) : (
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button key={star} onClick={() => setEditedRating(star)} className="focus:outline-none">
                  <Star 
                    size={18}
                    fill={star <= editedRating ? '#F4A460' : 'none'}
                    stroke={star <= editedRating ? '#F4A460' : '#CBD5E1'}
                  />
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="flex items-center gap-2">
          {isAdmin && !isOwner && <span className="flex items-center gap-1 text-[10px] font-black text-red-500 uppercase tracking-widest"><ShieldAlert size={12}/> Moderation</span>}
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{review.date}</span>
          {canManage && !isEditing && (
            <div className="flex gap-1 ml-2">
              {isOwner && (
                <button 
                  onClick={() => setIsEditing(true)}
                  className="p-1.5 text-slate-400 hover:text-[#2D5A27] transition-colors"
                  title="Edit Review"
                >
                  <Edit2 size={14} />
                </button>
              )}
              <button 
                onClick={() => {
                  if (window.confirm(isAdmin && !isOwner ? "Moderate this review by removing it?" : "Delete your review permanently?")) {
                    onDelete(review.id);
                  }
                }}
                className="p-1.5 text-slate-400 hover:text-red-500 transition-colors"
                title={isAdmin && !isOwner ? "Moderate / Delete" : "Delete Review"}
              >
                <Trash2 size={14} />
              </button>
            </div>
          )}
        </div>
      </div>

      {isEditing ? (
        <div className="mt-3">
          <textarea
            value={editedComment}
            onChange={(e) => setEditedComment(e.target.value)}
            className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-[#2D5A27]"
            rows={3}
          />
          <div className="flex justify-end gap-2 mt-2">
            <button onClick={() => setIsEditing(false)} className="px-3 py-1.5 text-xs font-bold text-slate-500 hover:bg-slate-200 rounded-lg flex items-center gap-1"><X size={14}/> Cancel</button>
            <button onClick={handleSave} className="px-3 py-1.5 text-xs font-bold text-white bg-[#2D5A27] hover:bg-[#1A3C16] rounded-lg flex items-center gap-1"><Check size={14}/> Save</button>
          </div>
        </div>
      ) : (
        <p className="text-slate-700 font-medium mb-4 leading-relaxed italic">"{review.comment}"</p>
      )}

      <div className="flex items-center justify-between mt-auto pt-3 border-t border-slate-50">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-slate-100 border border-slate-200 overflow-hidden">
            <img src={`https://i.pravatar.cc/100?u=${review.reviewerId}`} alt={review.reviewerName} className="w-full h-full object-cover" />
          </div>
          <span className="text-xs font-black text-slate-900">{review.reviewerName}</span>
        </div>
      </div>
    </div>
  );
};

export default ReviewItem;
