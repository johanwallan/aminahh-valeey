
import React, { useState } from 'react';
import { X, ArrowRight, Briefcase, MapPin, IndianRupee, Clock, CheckCircle, Sparkles, LayoutGrid } from 'lucide-react';
import { District } from '../types';
import { DISTRICTS } from '../constants';

interface JobPostingWizardProps {
  onClose: () => void;
  onSubmit: (jobData: any) => void;
}

const TEMPLATES = [
  {
    id: 'ecom',
    title: 'E-commerce for Pashmina Store',
    description: 'Looking for a Shopify expert to build a professional store for authentic pashmina and shawl exports. Needs payment gateway integration and high-quality product pages.',
    category: 'Development',
    budget: 35000,
    deadline: new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0]
  },
  {
    id: 'photo',
    title: 'Handicraft Catalog Photography',
    description: 'Require professional studio photography for a catalog of wood-carved walnut furniture. Needs clean white backgrounds and detail shots.',
    category: 'Photography',
    budget: 15000,
    deadline: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0]
  },
  {
    id: 'seo',
    title: 'SEO for Saffron Brand',
    description: 'Need an SEO expert to rank our saffron export business on the first page of Google for international keywords.',
    category: 'Marketing',
    budget: 20000,
    deadline: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0]
  }
];

const JobPostingWizard: React.FC<JobPostingWizardProps> = ({ onClose, onSubmit }) => {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    budget: '',
    deadline: '',
    category: 'Development',
    location: 'Srinagar'
  });

  const categories = ['Development', 'Design', 'Writing', 'Artisans', 'Photography', 'Marketing'];

  const validate = () => {
    if (step === 1 && !formData.title.trim()) return false;
    if (step === 2 && (!formData.description.trim() || !formData.deadline)) return false;
    if (step === 3 && (parseInt(formData.budget) <= 0 || isNaN(parseInt(formData.budget)))) return false;
    return true;
  };

  const handleNext = () => {
    if (!validate()) {
      alert("Please fill out all required fields.");
      return;
    }
    if (step < 3) setStep(step + 1);
    else onSubmit(formData);
  };

  const applyTemplate = (template: typeof TEMPLATES[0]) => {
    setFormData({
      ...formData,
      title: template.title,
      description: template.description,
      budget: template.budget.toString(),
      deadline: template.deadline,
      category: template.category
    });
    setStep(2);
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
      <div className="bg-white dark:bg-slate-900 w-full max-w-2xl rounded-[40px] shadow-2xl overflow-hidden relative animate-in zoom-in duration-300 max-h-[90vh] flex flex-col">
        <button onClick={onClose} className="absolute top-8 right-8 text-slate-400 hover:text-slate-600 dark:hover:text-white p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-all z-20"><X size={24}/></button>
        
        <div className="kashmiri-gradient p-12 text-white relative shrink-0">
          <div className="flex items-center gap-4 mb-4">
             {[1, 2, 3].map(i => (
               <div key={i} className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold border-2 transition-all ${step >= i ? 'bg-white text-chinar border-white' : 'border-white/20 text-white/40'}`}>{i}</div>
             ))}
          </div>
          <h2 className="text-4xl font-black tracking-tight">Post your opportunity.</h2>
          <p className="text-white/70 mt-2 font-medium italic">Connecting you with the heart of Kashmir's workforce.</p>
        </div>

        <div className="p-12 space-y-8 overflow-y-auto scrollbar-hide">
          {step === 1 && (
            <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4">
              <div>
                <div className="flex justify-between items-center mb-4">
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest">Start with a Template</label>
                  <Sparkles size={16} className="text-saffron animate-pulse" />
                </div>
                <div className="grid grid-cols-1 gap-4">
                  {TEMPLATES.map(t => (
                    <button 
                      key={t.id}
                      onClick={() => applyTemplate(t)}
                      className="p-5 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-700 text-left hover:border-chinar hover:bg-chinar/5 transition-all group"
                    >
                      <div className="flex justify-between items-center mb-1">
                        <span className="font-black text-slate-800 dark:text-white group-hover:text-chinar transition-colors">{t.title}</span>
                        <ArrowRight size={14} className="text-slate-300 group-hover:text-chinar" />
                      </div>
                      <p className="text-xs text-slate-400 font-medium line-clamp-1">{t.description}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="relative">
                <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-100 dark:border-slate-800"></div></div>
                <div className="relative flex justify-center text-[10px] font-black uppercase tracking-widest text-slate-300"><span className="px-4 bg-white dark:bg-slate-900">Or Start Fresh</span></div>
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Job Title</label>
                <input 
                  type="text" 
                  autoFocus
                  value={formData.title}
                  onChange={e => setFormData({...formData, title: e.target.value})}
                  placeholder="e.g. Pashmina E-commerce Store Development" 
                  className="w-full p-5 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 outline-none focus:ring-4 focus:ring-chinar/10 text-lg font-bold text-slate-800 dark:text-white transition-all" 
                />
              </div>
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Category</label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {categories.map(c => (
                    <button 
                      key={c}
                      type="button"
                      onClick={() => setFormData({...formData, category: c})}
                      className={`p-4 rounded-xl font-bold text-xs transition-all border-2 ${formData.category === c ? 'border-chinar bg-chinar/5 text-chinar' : 'border-slate-100 dark:border-slate-800 text-slate-400 hover:border-slate-200'}`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Project Description</label>
                <textarea 
                  rows={4}
                  value={formData.description}
                  onChange={e => setFormData({...formData, description: e.target.value})}
                  placeholder="Describe the scope, requirements, and deliverables..." 
                  className="w-full p-5 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 outline-none focus:ring-4 focus:ring-chinar/10 font-medium text-slate-700 dark:text-slate-300"
                />
              </div>
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Location</label>
                  <select 
                    value={formData.location}
                    onChange={e => setFormData({...formData, location: e.target.value})}
                    className="w-full p-5 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 outline-none font-bold text-slate-800 dark:text-white"
                  >
                    {DISTRICTS.map(d => <option key={d}>{d}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Deadline</label>
                  <input 
                    type="date"
                    value={formData.deadline}
                    onChange={e => setFormData({...formData, deadline: e.target.value})}
                    className="w-full p-5 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 outline-none font-bold text-slate-800 dark:text-white" 
                  />
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
              <div className="text-center py-6">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Set your budget (INR)</p>
                <div className="flex items-center justify-center gap-4 text-5xl font-black text-chinar dark:text-saffron">
                  <IndianRupee size={40} strokeWidth={3} />
                  <input 
                    type="number"
                    autoFocus
                    value={formData.budget}
                    onChange={e => setFormData({...formData, budget: e.target.value})}
                    className="w-48 bg-transparent border-b-4 border-chinar dark:border-saffron outline-none text-center py-2" 
                    placeholder="0"
                  />
                </div>
              </div>
              <div className="bg-orange-50 dark:bg-orange-900/10 p-6 rounded-3xl flex items-start gap-4 border border-orange-100 dark:border-orange-900/20">
                <CheckCircle className="text-chinar dark:text-saffron shrink-0" size={24} />
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed font-medium">
                  ValleyJobs secures your project with **Escrow**. Funds are only released when you approve the work. A 5% platform fee will be applied on release.
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="p-12 border-t border-slate-100 dark:border-slate-800 flex gap-4 shrink-0">
          {step > 1 && (
            <button 
              onClick={() => setStep(step - 1)}
              className="flex-1 p-5 rounded-2xl font-black text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all uppercase tracking-widest text-[10px]"
            >
              Back
            </button>
          )}
          <button 
            onClick={handleNext}
            className="flex-[2] bg-chinar text-white p-5 rounded-2xl font-black hover:bg-chinar/90 transition-all shadow-xl shadow-chinar/20 flex items-center justify-center gap-3 uppercase tracking-widest text-xs active:scale-95"
          >
            {step === 3 ? 'Launch Opportunity' : 'Continue'} <ArrowRight size={20}/>
          </button>
        </div>
      </div>
    </div>
  );
};

export default JobPostingWizard;
