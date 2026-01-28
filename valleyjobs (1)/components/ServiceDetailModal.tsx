
import React, { useState } from 'react';
import { 
  X, 
  IndianRupee, 
  Clock, 
  CheckCircle2, 
  ShieldCheck, 
  Star, 
  ChevronLeft, 
  ChevronRight, 
  Zap,
  Package,
  Calendar,
  Layers,
  Info
} from 'lucide-react';
import { ServiceListing } from '../types';

interface ServiceDetailModalProps {
  service: ServiceListing;
  onClose: () => void;
  onHire: (service: ServiceListing) => void;
}

const ServiceDetailModal: React.FC<ServiceDetailModalProps> = ({ service, onClose, onHire }) => {
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [showBreakdown, setShowBreakdown] = useState(false);
  const thumbnails = service.thumbnails || [];

  const nextImage = () => {
    setActiveImageIndex((prev) => (prev + 1) % thumbnails.length);
  };

  const prevImage = () => {
    setActiveImageIndex((prev) => (prev - 1 + thumbnails.length) % thumbnails.length);
  };

  const commission = service.price * 0.05;
  const netEarnings = service.price - commission;

  return (
    <div className="fixed inset-0 z-[160] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xl animate-in fade-in duration-300">
      <div className="bg-white dark:bg-slate-900 w-full max-w-5xl rounded-[48px] shadow-2xl overflow-hidden relative flex flex-col md:flex-row max-h-[90vh] border border-white/10 animate-in zoom-in-95 duration-300">
        <button 
          onClick={onClose} 
          className="absolute top-6 right-6 z-20 p-3 bg-white/10 hover:bg-white/20 dark:bg-slate-800/50 dark:hover:bg-slate-700 text-slate-500 dark:text-white rounded-2xl transition-all border border-white/10 backdrop-blur-md"
        >
          <X size={20} strokeWidth={3} />
        </button>

        {/* Visual Showcase - Left Side */}
        <div className="md:w-1/2 relative bg-slate-100 dark:bg-slate-800 overflow-hidden flex items-center justify-center">
          {thumbnails.length > 0 ? (
            <>
              <img 
                src={thumbnails[activeImageIndex]} 
                alt={service.title} 
                className="w-full h-full object-cover transition-opacity duration-500"
              />
              {thumbnails.length > 1 && (
                <>
                  <button 
                    onClick={prevImage}
                    className="absolute left-4 top-1/2 -translate-y-1/2 p-4 bg-black/30 hover:bg-black/50 text-white rounded-2xl backdrop-blur-md transition-all border border-white/10"
                  >
                    <ChevronLeft size={24} />
                  </button>
                  <button 
                    onClick={nextImage}
                    className="absolute right-4 top-1/2 -translate-y-1/2 p-4 bg-black/30 hover:bg-black/50 text-white rounded-2xl backdrop-blur-md transition-all border border-white/10"
                  >
                    <ChevronRight size={24} />
                  </button>
                  {/* Indicators */}
                  <div className="absolute bottom-8 left-0 right-0 flex justify-center gap-2">
                    {thumbnails.map((_, i) => (
                      <div 
                        key={i} 
                        className={`h-1.5 rounded-full transition-all duration-300 ${activeImageIndex === i ? 'w-8 bg-chinar' : 'w-2 bg-white/40'}`}
                      />
                    ))}
                  </div>
                </>
              )}
            </>
          ) : (
            <div className="flex flex-col items-center text-slate-400 p-12 text-center">
              <Package size={64} strokeWidth={1} className="mb-4 opacity-20" />
              <p className="font-bold text-sm uppercase tracking-widest">No visual preview</p>
            </div>
          )}
        </div>

        {/* Content & Action - Right Side */}
        <div className="md:w-1/2 flex flex-col p-8 md:p-12 overflow-y-auto scrollbar-hide">
          <div className="mb-8">
            <div className="flex items-center gap-2 mb-3">
              <span className="bg-chinar/10 text-chinar dark:text-saffron px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest border border-chinar/10">
                {service.category}
              </span>
              <div className="flex items-center gap-1.5 text-xs text-slate-500 font-bold ml-auto">
                <Star size={14} className="text-saffron fill-saffron" />
                <span className="font-black text-slate-900 dark:text-white">{service.rating || 5.0}</span>
                <span className="opacity-40">({service.reviewCount || 0} reviews)</span>
              </div>
            </div>
            <h2 className="text-3xl md:text-4xl font-black text-slate-900 dark:text-white leading-tight tracking-tight mb-4">
              {service.title}
            </h2>
            <div className="flex items-center gap-3">
              <img src={`https://i.pravatar.cc/150?u=${service.freelancerId}`} className="w-10 h-10 rounded-xl border-2 border-slate-50 dark:border-slate-800" alt={service.freelancerName} />
              <div>
                <p className="text-xs font-black text-slate-900 dark:text-white leading-none">{service.freelancerName}</p>
                <p className="text-[10px] text-slate-400 font-bold mt-1 uppercase tracking-widest">Kashmiri Expert</p>
              </div>
            </div>
          </div>

          <div className="space-y-8 flex-1">
            <section>
              <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-4">Service Description</h3>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
                {service.description || "This professional offers top-tier services tailored to the specific needs of the valley. Connect for custom requirements."}
              </p>
            </section>

            <div className="grid grid-cols-2 gap-6">
              <div className="bg-slate-50 dark:bg-slate-800/50 p-6 rounded-3xl border border-slate-100 dark:border-slate-800">
                <Clock size={20} className="text-chinar mb-3" />
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Delivery Time</p>
                <p className="text-lg font-black text-slate-900 dark:text-white">{service.deliveryTime || '3-5 Days'}</p>
              </div>
              <div className="bg-slate-50 dark:bg-slate-800/50 p-6 rounded-3xl border border-slate-100 dark:border-slate-800">
                <Layers size={20} className="text-saffron mb-3" />
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Revisions</p>
                <p className="text-lg font-black text-slate-900 dark:text-white">{service.revisions !== undefined ? service.revisions : 'Unlimited'}</p>
              </div>
            </div>

            <div className="bg-chinar/5 dark:bg-chinar/10 border border-chinar/20 p-6 rounded-[32px] flex items-start gap-4">
              <ShieldCheck className="text-chinar shrink-0" size={24} />
              <div>
                <p className="text-xs font-black text-chinar uppercase tracking-widest mb-1">Secure Escrow Protected</p>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed font-medium">
                  Your payment is held safely by ValleyJobs and only released when you approve the final delivery.
                </p>
              </div>
            </div>
          </div>

          {/* Pricing & Checkout */}
          <div className="mt-12 pt-8 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between gap-8 mb-6">
              <div className="relative group">
                <div className="flex flex-col">
                  <div className="flex items-center gap-1">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Total Investment</p>
                    <button 
                      onMouseEnter={() => setShowBreakdown(true)} 
                      onMouseLeave={() => setShowBreakdown(false)}
                      className="text-slate-300 hover:text-chinar transition-colors"
                    >
                      <Info size={12} />
                    </button>
                  </div>
                  <div className="flex items-center gap-1 font-black text-chinar dark:text-saffron">
                    <IndianRupee size={24} strokeWidth={3} />
                    <span className="text-4xl leading-none tracking-tighter">{service.price.toLocaleString()}</span>
                  </div>
                </div>

                {showBreakdown && (
                  <div className="absolute bottom-full left-0 mb-4 w-64 bg-white dark:bg-slate-800 p-5 rounded-3xl shadow-2xl border border-slate-100 dark:border-slate-700 z-[170] animate-in fade-in slide-in-from-bottom-2">
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-3">Pricing Transparency</p>
                    <div className="space-y-2">
                      <div className="flex justify-between text-xs font-bold text-slate-500">
                        <span>Professional Fee</span>
                        <span>₹{netEarnings.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between text-xs font-bold text-chinar">
                        <span>ValleyJobs Fee (5%)</span>
                        <span>₹{commission.toLocaleString()}</span>
                      </div>
                      <div className="pt-2 border-t border-slate-100 dark:border-slate-700 flex justify-between text-xs font-black text-slate-900 dark:text-white">
                        <span>Total (Incl. Tax)</span>
                        <span>₹{service.price.toLocaleString()}</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
              <button 
                onClick={() => onHire(service)}
                className="flex-1 bg-chinar text-white px-10 py-5 rounded-[24px] font-black uppercase tracking-widest text-xs shadow-2xl shadow-chinar/30 hover:bg-chinar/90 transition-all hover:-translate-y-1 active:scale-95 flex items-center justify-center gap-3"
              >
                Start Order <Zap size={18} fill="currentColor" />
              </button>
            </div>
            <p className="text-[9px] text-center text-slate-400 font-bold uppercase tracking-widest">
              5% Platform Commission applied to support local infrastructure.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ServiceDetailModal;
