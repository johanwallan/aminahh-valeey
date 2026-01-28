
import React, { useState, useRef, useEffect } from 'react';
import { X, Save, IndianRupee, Clock, Layout, Image as ImageIcon, Upload, Trash2, Search, ChevronDown, Check, RotateCcw, Sparkles, ChevronLeft, ChevronRight, FileUp, Plus, Tag, ShieldCheck, Info, Wand2 } from 'lucide-react';
import { ServiceListing } from '../types';
import { geminiService } from '../services/geminiService';

interface EditServiceModalProps {
  service: ServiceListing;
  onClose: () => void;
  onSave: (updatedService: ServiceListing) => void;
}

const EditServiceModal: React.FC<EditServiceModalProps> = ({ service, onClose, onSave }) => {
  const [formData, setFormData] = useState<ServiceListing>({ 
    ...service, 
    thumbnails: service.thumbnails || [],
    tags: service.tags || []
  });
  const [activeTab, setActiveTab] = useState<'details' | 'pricing'>('details');
  const [isUploading, setIsUploading] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [previewIndex, setPreviewIndex] = useState(0);

  // Category Searchable Dropdown State
  const [isCategoryOpen, setIsCategoryOpen] = useState(false);
  const [categorySearch, setCategorySearch] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Tags State
  const [tagInput, setTagInput] = useState('');
  const [isTagsOpen, setIsTagsOpen] = useState(false);
  const tagsDropdownRef = useRef<HTMLDivElement>(null);

  const categories = [
    'Textile Design', 
    'Digital Design', 
    'Photography', 
    'Development', 
    'Writing', 
    'Marketing',
    'Artisan Crafts',
    'Hand Embroidery',
    'Wood Carving',
    'Papier Mâché',
    'Legal Services',
    'Consulting',
    'Translation',
    'Handicraft Export',
    'E-commerce'
  ];

  const suggestedTags = [
    'Handmade', 'Pashmina', 'Digital', 'Local', 'Fast Delivery', 
    'Authentic', 'Srinagar', 'Kashmiri', 'Modern', 'Traditional', 
    'Custom', 'Kani', 'Sozni', 'Premium', 'Eco-friendly'
  ];

  const filteredCategories = categories.filter(c => 
    c.toLowerCase().includes(categorySearch.toLowerCase())
  );

  const filteredSuggestedTags = suggestedTags.filter(t => 
    t.toLowerCase().includes(tagInput.toLowerCase()) && 
    !formData.tags?.includes(t)
  );

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsCategoryOpen(false);
      }
      if (tagsDropdownRef.current && !tagsDropdownRef.current.contains(event.target as Node)) {
        setIsTagsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleInputChange = (field: keyof ServiceListing, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleAddTag = (tag: string) => {
    const trimmedTag = tag.trim();
    if (!trimmedTag) return;
    
    if (formData.tags && formData.tags.length >= 5) {
      alert("Maximum 5 tags allowed.");
      return;
    }
    
    if (formData.tags?.includes(trimmedTag)) {
      setTagInput('');
      return;
    }

    setFormData(prev => ({
      ...prev,
      tags: [...(prev.tags || []), trimmedTag]
    }));
    setTagInput('');
    setIsTagsOpen(false);
  };

  const removeTag = (tagToRemove: string) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags?.filter(t => t !== tagToRemove)
    }));
  };

  const processFiles = (files: FileList) => {
    if (formData.thumbnails.length >= 5) {
      alert("You can only upload up to 5 images.");
      return;
    }

    const filesArray = Array.from(files).slice(0, 5 - formData.thumbnails.length);
    setIsUploading(true);

    const uploadPromises = filesArray.map(file => {
      return new Promise<string>((resolve, reject) => {
        if (!file.type.startsWith('image/')) {
          reject(new Error(`File "${file.name}" is not an image.`));
          return;
        }
        if (file.size > 2 * 1024 * 1024) {
          reject(new Error(`File "${file.name}" exceeds 2MB limit.`));
          return;
        }

        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.onerror = () => reject(new Error(`Error reading "${file.name}"`));
        reader.readAsDataURL(file);
      });
    });

    Promise.all(uploadPromises)
      .then(newUrls => {
        setFormData(prev => {
          const updatedThumbnails = [...prev.thumbnails, ...newUrls];
          if (prev.thumbnails.length === 0) setPreviewIndex(0);
          return { ...prev, thumbnails: updatedThumbnails };
        });
      })
      .catch(err => alert(err.message))
      .finally(() => setIsUploading(false));
  };

  const handleGenerateImage = async () => {
    if (!formData.title.trim()) {
      alert("Please enter a service title first so the AI can visualize it.");
      return;
    }
    
    setIsGenerating(true);
    const imageUrl = await geminiService.generateImage(`A professional service listing thumbnail for: ${formData.title}. Style: Clean, high-quality professional photography.`);
    
    if (imageUrl) {
      setFormData(prev => ({
        ...prev,
        thumbnails: [...prev.thumbnails, imageUrl]
      }));
      setPreviewIndex(formData.thumbnails.length);
    } else {
      alert("AI Image generation failed. Please try again or upload manually.");
    }
    setIsGenerating(false);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) processFiles(e.target.files);
    e.target.value = '';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFiles(e.dataTransfer.files);
    }
  };

  const triggerUpload = () => {
    fileInputRef.current?.click();
  };

  const removeImage = (index: number) => {
    setFormData(prev => {
      const updated = prev.thumbnails.filter((_, i) => i !== index);
      if (previewIndex >= updated.length) {
        setPreviewIndex(Math.max(0, updated.length - 1));
      }
      return { ...prev, thumbnails: updated };
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      alert("Please provide a service title.");
      return;
    }
    if (formData.thumbnails.length === 0) {
      alert("Please upload or generate at least one image for your service.");
      return;
    }
    if (formData.price <= 0) {
      alert("Please set a valid price.");
      return;
    }
    onSave(formData);
  };

  const commission = formData.price * 0.05;
  const netEarnings = formData.price - commission;

  return (
    <div className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-md">
      <div className="bg-white dark:bg-slate-900 w-full max-w-5xl rounded-[40px] shadow-2xl overflow-hidden relative flex flex-col max-h-[95vh] animate-in zoom-in duration-300 border border-white/10">
        <button 
          onClick={onClose} 
          className="absolute top-8 right-8 text-slate-400 hover:text-slate-600 dark:hover:text-white z-20 p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-all"
        >
          <X size={24} />
        </button>

        {/* Header */}
        <div className="kashmiri-gradient p-10 text-white shrink-0">
          <div className="flex items-center gap-3 mb-2">
            <Layout size={20} className="text-saffron" />
            <span className="text-xs font-black uppercase tracking-[0.3em]">Service Configuration</span>
          </div>
          <h2 className="text-4xl font-black tracking-tight">Refine Your Listing</h2>
          <p className="text-white/70 mt-1 font-medium italic">High-quality visuals and clear terms win more clients in the valley.</p>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-100 dark:border-slate-800 px-10 shrink-0 bg-slate-50/50 dark:bg-slate-900">
          <button 
            type="button"
            onClick={() => setActiveTab('details')}
            className={`py-5 px-8 text-[10px] font-black uppercase tracking-widest border-b-4 transition-all ${activeTab === 'details' ? 'border-chinar text-chinar dark:text-saffron' : 'border-transparent text-slate-400'}`}
          >
            Visuals & Details
          </button>
          <button 
            type="button"
            onClick={() => setActiveTab('pricing')}
            className={`py-5 px-8 text-[10px] font-black uppercase tracking-widest border-b-4 transition-all ${activeTab === 'pricing' ? 'border-chinar text-chinar dark:text-saffron' : 'border-transparent text-slate-400'}`}
          >
            Pricing & Terms
          </button>
        </div>

        {/* Form Content */}
        <div className="p-10 overflow-y-auto flex-1 scrollbar-hide">
          <form id="edit-service-form" onSubmit={handleSubmit} className="space-y-12">
            {activeTab === 'details' ? (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 animate-in fade-in slide-in-from-bottom-4 duration-300">
                
                {/* Visuals Sidebar - Gallery Management */}
                <div className="lg:col-span-5 space-y-8">
                  <div className="relative">
                    <div className="flex justify-between items-center mb-4">
                      <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest">Service Showcase</label>
                      <span className={`text-[10px] font-black uppercase tracking-widest ${formData.thumbnails.length >= 5 ? 'text-red-500' : 'text-chinar dark:text-saffron'}`}>
                        {formData.thumbnails.length} / 5 Visuals
                      </span>
                    </div>

                    <input 
                      type="file" 
                      ref={fileInputRef} 
                      onChange={handleImageUpload} 
                      accept="image/*" 
                      multiple 
                      className="hidden" 
                    />
                    
                    {/* Main Navigable Carousel Preview */}
                    <div 
                      onDragOver={handleDragOver}
                      onDragLeave={handleDragLeave}
                      onDrop={handleDrop}
                      className={`relative w-full aspect-[4/3] rounded-[40px] overflow-hidden bg-slate-100 dark:bg-slate-800 border-4 transition-all duration-500 group ${isDragging ? 'border-chinar scale-[1.02] bg-chinar/5 shadow-2xl' : 'border-slate-100 dark:border-slate-800'}`}
                    >
                      {formData.thumbnails.length > 0 ? (
                        <>
                          <img 
                            src={formData.thumbnails[previewIndex]} 
                            className={`w-full h-full object-cover transition-all duration-700 ${isDragging ? 'opacity-30 blur-md scale-110' : ''}`} 
                            alt="Service Preview"
                          />
                          
                          {/* Carousel Navigation */}
                          {!isDragging && formData.thumbnails.length > 1 && (
                            <div className="absolute inset-0 flex items-center justify-between p-4 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button 
                                type="button"
                                onClick={(e) => { e.stopPropagation(); setPreviewIndex((prev) => (prev - 1 + formData.thumbnails.length) % formData.thumbnails.length); }}
                                className="p-4 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md rounded-2xl text-slate-600 dark:text-slate-400 hover:text-chinar transition-all shadow-xl border border-white/20"
                              >
                                <ChevronLeft size={24} />
                              </button>
                              <button 
                                type="button"
                                onClick={(e) => { e.stopPropagation(); setPreviewIndex((prev) => (prev + 1) % formData.thumbnails.length); }}
                                className="p-4 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md rounded-2xl text-slate-600 dark:text-slate-400 hover:text-chinar transition-all shadow-xl border border-white/20"
                              >
                                <ChevronRight size={24} />
                              </button>
                            </div>
                          )}

                          {/* Primary Image Badge */}
                          {previewIndex === 0 && (
                            <div className="absolute top-6 left-6 bg-chinar text-white px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest shadow-xl flex items-center gap-2">
                               <ShieldCheck size={12}/> Cover Photo
                            </div>
                          )}
                        </>
                      ) : (
                        <div className="absolute inset-0 flex flex-col items-center justify-center p-12 text-center cursor-pointer" onClick={triggerUpload}>
                          <div className="w-20 h-20 bg-slate-200 dark:bg-slate-700 rounded-[32px] flex items-center justify-center mb-6 text-slate-400 shadow-inner">
                             <FileUp size={40} />
                          </div>
                          <p className="text-sm font-black text-slate-600 dark:text-slate-300 uppercase tracking-widest">Upload Your Gallery</p>
                          <p className="text-[10px] text-slate-400 mt-2 font-medium">Drag & drop up to 5 high-res images of your work.</p>
                        </div>
                      )}
                      
                      {(isUploading || isGenerating) && (
                        <div className="absolute inset-0 bg-white/80 dark:bg-slate-950/80 backdrop-blur-md flex flex-col items-center justify-center">
                           <div className="w-12 h-12 border-4 border-chinar border-t-transparent rounded-full animate-spin mb-4"></div>
                           <p className="text-[10px] font-black uppercase tracking-widest text-chinar">{isGenerating ? 'AI Visualizing...' : 'Processing Visuals...'}</p>
                        </div>
                      )}
                    </div>

                    {/* Thumbnail Management Gallery */}
                    <div className="grid grid-cols-5 gap-3 mt-6">
                       {formData.thumbnails.map((url, i) => (
                         <div 
                           key={i} 
                           className={`relative aspect-square rounded-2xl overflow-hidden border-4 transition-all cursor-pointer group/thumb ${previewIndex === i ? 'border-chinar shadow-lg scale-105' : 'border-slate-50 dark:border-slate-800 hover:border-chinar/30'}`} 
                           onClick={() => setPreviewIndex(i)}
                         >
                           <img src={url} className="w-full h-full object-cover" alt={`Gallery ${i}`} />
                           <button 
                             type="button"
                             onClick={(e) => { e.stopPropagation(); removeImage(i); }}
                             className="absolute top-1 right-1 p-1.5 bg-red-500 text-white rounded-lg shadow-xl opacity-0 group-hover/thumb:opacity-100 transition-opacity hover:bg-red-600"
                           >
                             <Trash2 size={12} />
                           </button>
                           {i === 0 && <div className="absolute bottom-0 inset-x-0 h-1 bg-chinar"></div>}
                         </div>
                       ))}
                       {formData.thumbnails.length < 5 && (
                         <button 
                           type="button"
                           onClick={triggerUpload}
                           className="aspect-square rounded-2xl border-4 border-dashed border-slate-100 dark:border-slate-800 flex flex-col items-center justify-center text-slate-300 hover:text-chinar hover:border-chinar/30 hover:bg-chinar/5 transition-all bg-slate-50 dark:bg-slate-900"
                         >
                           <Plus size={24} />
                           <span className="text-[7px] font-black uppercase tracking-tighter mt-1">Add More</span>
                         </button>
                       )}
                    </div>

                    <div className="mt-6">
                      <button 
                        type="button"
                        disabled={isGenerating || formData.thumbnails.length >= 5}
                        onClick={handleGenerateImage}
                        className="w-full bg-slate-900 text-white p-4 rounded-2xl font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-3 shadow-xl hover:bg-chinar transition-all disabled:opacity-50"
                      >
                        <Wand2 size={16} className={isGenerating ? 'animate-spin' : ''} />
                        {isGenerating ? 'Generating...' : 'Generate with AI'}
                      </button>
                    </div>
                  </div>

                  <div className="bg-slate-50 dark:bg-slate-800/50 p-6 rounded-[32px] border border-slate-100 dark:border-slate-800">
                     <div className="flex items-center gap-3 mb-3">
                       <ImageIcon className="text-chinar" size={18} />
                       <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Visual Quality Tip</span>
                     </div>
                     <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed font-medium">
                       Services with at least 3 high-quality visuals of past work receive 4x more engagement. Use our AI tool to visualize your expertise instantly.
                     </p>
                  </div>
                </div>

                {/* Main Details Section */}
                <div className="lg:col-span-7 space-y-10">
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Professional Listing Title</label>
                    <input 
                      type="text" 
                      value={formData.title}
                      onChange={e => handleInputChange('title', e.target.value)}
                      placeholder="e.g. Masterful Kani Pattern Design for Premium Pashmina" 
                      className="w-full p-6 bg-slate-50 dark:bg-slate-800 rounded-[28px] border border-slate-100 dark:border-slate-700 outline-none focus:ring-4 focus:ring-chinar/10 font-bold text-lg text-slate-800 dark:text-white transition-all shadow-inner" 
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="relative" ref={dropdownRef}>
                      <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Business Category</label>
                      <div 
                        onClick={() => setIsCategoryOpen(!isCategoryOpen)}
                        className={`w-full p-5 bg-slate-50 dark:bg-slate-800 rounded-2xl border flex justify-between items-center cursor-pointer transition-all ${isCategoryOpen ? 'border-chinar ring-4 ring-chinar/5' : 'border-slate-100 dark:border-slate-700 hover:border-chinar shadow-inner'}`}
                      >
                        <span className="font-bold text-slate-800 dark:text-white">{formData.category}</span>
                        <ChevronDown size={20} className={`text-slate-400 transition-transform ${isCategoryOpen ? 'rotate-180' : ''}`} />
                      </div>

                      {isCategoryOpen && (
                        <div className="absolute top-full left-0 right-0 mt-3 bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-100 dark:border-slate-800 z-[150] overflow-hidden animate-in fade-in slide-in-from-top-4">
                          <div className="p-4 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800">
                            <div className="relative">
                              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                              <input 
                                autoFocus
                                type="text" 
                                placeholder="Search..."
                                value={categorySearch}
                                onChange={e => setCategorySearch(e.target.value)}
                                className="w-full pl-12 pr-4 py-3 bg-white dark:bg-slate-800 rounded-xl text-sm font-bold outline-none border border-slate-100 dark:border-slate-700"
                              />
                            </div>
                          </div>
                          <div className="max-h-56 overflow-y-auto p-2 scrollbar-hide">
                            {filteredCategories.map(cat => (
                              <button 
                                key={cat}
                                type="button"
                                onClick={() => { handleInputChange('category', cat); setIsCategoryOpen(false); }}
                                className={`w-full text-left px-5 py-3 rounded-xl text-[11px] font-black uppercase tracking-widest transition-all ${formData.category === cat ? 'bg-chinar/10 text-chinar' : 'text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800'}`}
                              >
                                {cat}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="relative" ref={tagsDropdownRef}>
                      <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Search Keywords (Tags)</label>
                      <div className="relative">
                        <Tag className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={16} />
                        <input 
                          type="text" 
                          value={tagInput}
                          onFocus={() => setIsTagsOpen(true)}
                          onChange={e => setTagInput(e.target.value)}
                          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); handleAddTag(tagInput); } }}
                          placeholder="Add skill tags..." 
                          className="w-full pl-12 pr-6 py-5 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 outline-none focus:ring-4 focus:ring-chinar/10 font-bold text-sm shadow-inner" 
                        />
                      </div>
                      
                      <div className="flex flex-wrap gap-2 mt-3">
                        {formData.tags?.map(tag => (
                          <span key={tag} className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 px-3 py-1.5 rounded-xl border border-slate-200 text-[9px] font-black uppercase tracking-widest text-slate-600 dark:text-slate-300">
                            {tag}
                            <button type="button" onClick={() => removeTag(tag)} className="hover:text-red-500"><X size={10} /></button>
                          </span>
                        ))}
                      </div>

                      {isTagsOpen && (tagInput || filteredSuggestedTags.length > 0) && (
                        <div className="absolute bottom-full left-0 right-0 mb-3 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-100 dark:border-slate-800 z-[150] overflow-hidden">
                           <div className="max-h-40 overflow-y-auto p-2 scrollbar-hide">
                             {filteredSuggestedTags.map(tag => (
                               <button key={tag} type="button" onClick={() => handleAddTag(tag)} className="w-full text-left px-4 py-2.5 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 text-[10px] font-black uppercase tracking-widest text-slate-500 transition-all">{tag}</button>
                             ))}
                           </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Service Scope & Details</label>
                    <textarea 
                      rows={6}
                      value={formData.description}
                      onChange={e => handleInputChange('description', e.target.value)}
                      placeholder="Be specific about your deliverables, techniques used, and how you ensure quality for your Kashmiri clients..." 
                      className="w-full p-6 bg-slate-50 dark:bg-slate-800 rounded-[32px] border border-slate-100 dark:border-slate-700 outline-none focus:ring-4 focus:ring-chinar/10 font-medium text-slate-700 dark:text-slate-300 transition-all resize-none leading-relaxed shadow-inner"
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="max-w-2xl mx-auto space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-500">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Escrow Base Price (INR)</label>
                    <div className="flex flex-col gap-4 p-10 bg-chinar/5 dark:bg-saffron/5 rounded-[40px] border-2 border-chinar/10 border-dashed hover:border-chinar transition-all">
                      <div className="flex items-center gap-4">
                        <IndianRupee size={48} className="text-chinar dark:text-saffron" strokeWidth={3} />
                        <input 
                          type="number" 
                          value={formData.price}
                          onChange={e => handleInputChange('price', Math.max(0, parseInt(e.target.value) || 0))}
                          className="w-full bg-transparent text-5xl font-black text-chinar dark:text-saffron outline-none" 
                          placeholder="0"
                        />
                      </div>
                      <div className="pt-6 border-t border-chinar/10">
                        <div className="flex justify-between items-center mb-2">
                           <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Platform Fee (5%)</span>
                           <span className="text-xs font-bold text-red-400">- ₹{commission.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between items-center">
                           <span className="text-[10px] font-black text-chinar dark:text-saffron uppercase tracking-widest">Your Net Payout</span>
                           <span className="text-xl font-black text-chinar dark:text-saffron">₹{netEarnings.toLocaleString()}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Target Delivery Window</label>
                    <div className="flex items-center gap-6 p-10 bg-slate-50 dark:bg-slate-800 rounded-[40px] border-2 border-slate-100 dark:border-slate-800">
                      <Clock size={48} className="text-slate-400" />
                      <div className="flex-1">
                        <select 
                          value={formData.deliveryTime}
                          onChange={e => handleInputChange('deliveryTime', e.target.value)}
                          className="w-full bg-transparent text-3xl font-black text-slate-800 dark:text-white outline-none appearance-none cursor-pointer"
                        >
                          {[1, 2, 3, 5, 7, 10, 14, 21, 30].map(days => (
                            <option key={days} value={`${days} Days`}>{days} {days === 1 ? 'Day' : 'Days'}</option>
                          ))}
                        </select>
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Calendar Days</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-orange-50 dark:bg-orange-950/20 p-10 rounded-[48px] border border-orange-100 dark:border-orange-900/30 flex gap-8 items-center">
                  <div className="w-20 h-20 bg-orange-500 text-white rounded-[32px] flex items-center justify-center shrink-0 shadow-2xl shadow-orange-500/20">
                    <Sparkles size={40} />
                  </div>
                  <div>
                    <h4 className="font-black text-slate-900 dark:text-white uppercase tracking-wider text-sm mb-2">Transparency & Commission</h4>
                    <p className="text-xs text-slate-600 dark:text-slate-400 font-medium leading-relaxed">
                      ValleyJobs charges a fixed 5% platform commission on all released payments. This supports our Srinagar-based operations, local support, and secure cloud infrastructure.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </form>
        </div>

        {/* Action Footer */}
        <div className="p-10 border-t border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/80 backdrop-blur-md flex gap-4 shrink-0">
          <button 
            type="button"
            onClick={onClose}
            className="flex-1 px-8 py-5 rounded-[24px] font-black text-slate-400 hover:text-slate-600 dark:hover:text-white transition-all uppercase tracking-widest text-[10px] hover:bg-slate-200 dark:hover:bg-slate-800"
          >
            Cancel Edits
          </button>
          <button 
            type="submit"
            form="edit-service-form"
            className="flex-[2] bg-chinar text-white px-8 py-5 rounded-[24px] font-black hover:bg-chinar/90 transition-all shadow-2xl shadow-chinar/30 flex items-center justify-center gap-3 uppercase tracking-widest text-xs active:scale-95"
          >
            <Save size={20} /> Publish Service Updates
          </button>
        </div>
      </div>
    </div>
  );
};

export default EditServiceModal;
