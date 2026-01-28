
import React from 'react';
import { Star, IndianRupee, Heart, Edit3, Image as ImageIcon, ShieldCheck } from 'lucide-react';
import { ServiceListing } from '../types';

interface ServiceCardProps {
  service: ServiceListing;
  canEdit?: boolean;
  onEdit?: (service: ServiceListing) => void;
  onClick?: () => void;
}

const ServiceCard: React.FC<ServiceCardProps> = ({ service, canEdit, onEdit, onClick }) => {
  const thumbnails = service.thumbnails || [];
  const mainImage = thumbnails.length > 0 
    ? thumbnails[0] 
    : 'https://picsum.photos/seed/placeholder/400/300';

  return (
    <div 
      className="bg-white dark:bg-slate-900 rounded-[32px] border border-slate-200 dark:border-slate-800 overflow-hidden hover:shadow-2xl hover:shadow-chinar/10 transition-all cursor-pointer group relative flex flex-col h-full"
      onClick={onClick}
    >
      <div className="relative h-48 sm:h-56 overflow-hidden shrink-0">
        <img 
          src={mainImage} 
          alt={service.title} 
          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
        />
        
        {/* Gallery Badge */}
        {thumbnails.length > 1 && (
          <div className="absolute top-4 left-4 bg-black/60 backdrop-blur-md px-2 py-1 rounded-lg text-[10px] text-white font-black flex items-center gap-1.5 border border-white/20">
            <ImageIcon size={10} />
            {thumbnails.length} Visuals
          </div>
        )}

        <div className="absolute top-4 right-4 flex flex-col gap-2">
          <button className="p-3 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md rounded-2xl text-slate-600 dark:text-slate-400 hover:text-red-500 transition-colors shadow-xl">
            <Heart size={18} />
          </button>
          
          {canEdit && (
            <button 
              onClick={(e) => {
                e.stopPropagation();
                onEdit?.(service);
              }}
              className="p-3 bg-chinar text-white rounded-2xl hover:bg-chinar/90 transition-all shadow-xl shadow-chinar/20 transform hover:scale-110"
              title="Edit Service"
            >
              <Edit3 size={18} />
            </button>
          )}
        </div>

        <div className="absolute bottom-4 left-4 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md px-3 py-1.5 rounded-xl text-[9px] font-black text-chinar dark:text-saffron shadow-sm uppercase tracking-widest border border-chinar/10">
          {service.category}
        </div>
      </div>
      
      <div className="p-6 flex flex-col flex-1">
        <div className="flex items-center gap-3 mb-4">
          <img src={`https://i.pravatar.cc/150?u=${service.freelancerId}`} alt={service.freelancerName} className="w-8 h-8 rounded-xl border-2 border-slate-50 dark:border-slate-800" />
          <div className="flex items-center gap-1">
            <span className="text-xs font-black text-slate-700 dark:text-slate-300">{service.freelancerName}</span>
            <ShieldCheck size={12} className="text-chinar" />
          </div>
          {service.rating >= 4.9 && (
            <div className="bg-saffron text-white text-[8px] px-2 py-1 rounded-lg font-black ml-auto uppercase tracking-widest shadow-lg shadow-saffron/20">Pro</div>
          )}
        </div>
        
        <h3 className="font-black text-sm text-slate-900 dark:text-white leading-tight mb-3 line-clamp-2 group-hover:text-chinar transition-colors">
          {service.title}
        </h3>
        
        <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mb-6 font-bold">
          <Star size={14} className="text-saffron fill-saffron" />
          <span className="font-black text-slate-900 dark:text-white">{service.rating}</span>
          <span className="opacity-40 font-medium">({service.reviewCount} reviews)</span>
        </div>
        
        <div className="mt-auto pt-5 border-t border-slate-50 dark:border-slate-800 flex justify-between items-center">
          <div className="flex flex-col">
            <span className="text-[8px] text-slate-400 dark:text-slate-500 uppercase tracking-widest font-black">Starting Price</span>
            <div className="flex items-center gap-0.5 font-black text-chinar dark:text-saffron mt-0.5">
              <IndianRupee size={16} strokeWidth={3} />
              <span className="text-2xl leading-none tracking-tighter">{service.price.toLocaleString()}</span>
            </div>
          </div>
          <div className="bg-slate-50 dark:bg-slate-800 p-2 rounded-xl text-slate-400 hover:text-chinar transition-colors">
             <Edit3 size={14}/>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ServiceCard;
