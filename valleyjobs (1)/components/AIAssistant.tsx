
import React, { useState, useRef, useEffect } from 'react';
import { Sparkles, Send, X, Bot, Globe, ExternalLink, Volume2, AudioLines, Image as ImageIcon } from 'lucide-react';
import { geminiService } from '../services/geminiService';

const AIAssistant: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<{ role: 'ai' | 'user', content: string, grounding?: any[], image?: string | null }[]>([
    { role: 'ai', content: 'Assalamu Alaikum! I am your **Real-Time Valley Assistant**. \n\nI can now search the web for actual job listings and news in Kashmir. \n\nI can also **generate professional images** for your business. Just ask me to "draw a pashmina store logo" or "show me a creative office in Srinagar"!' }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSpeakingId, setIsSpeakingId] = useState<number | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const assistantRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, isLoading]);

  // Click outside listener
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (assistantRef.current && !assistantRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;
    
    const userMsg = input;
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    setIsLoading(true);

    const result = await geminiService.getAIAssistantResponse(userMsg);
    setMessages(prev => [...prev, { 
      role: 'ai', 
      content: result.text || "I'm sorry, I'm having trouble connecting to the live data.",
      grounding: result.grounding,
      image: result.image
    }]);
    setIsLoading(false);
  };

  const handleSpeak = async (index: number, text: string) => {
    if (isSpeakingId !== null) return;
    setIsSpeakingId(index);
    const cleanText = text.replace(/\*\*/g, '');
    await geminiService.textToSpeech(cleanText, 'Zephyr');
    setIsSpeakingId(null);
  };

  return (
    <>
      <button 
        onClick={() => setIsOpen(true)}
        className="fixed bottom-24 right-6 md:bottom-12 md:right-12 w-16 h-16 bg-chinar text-white rounded-3xl shadow-[0_20px_40px_-10px_rgba(45,90,39,0.5)] flex items-center justify-center hover:scale-110 active:scale-95 transition-all z-40 border-4 border-white dark:border-slate-800 animate-float"
      >
        <Sparkles size={28} />
      </button>

      {isOpen && (
        <div 
          ref={assistantRef}
          className="fixed bottom-28 right-6 md:bottom-32 md:right-12 w-[calc(100vw-3rem)] md:w-[450px] h-[650px] bg-white dark:bg-slate-900 rounded-[40px] shadow-2xl z-[200] flex flex-col border border-slate-200 dark:border-slate-800 overflow-hidden animate-in fade-in slide-in-from-bottom-8 duration-500"
        >
          <div className="p-8 kashmiri-gradient text-white flex justify-between items-center shrink-0">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center"><Bot size={28} /></div>
              <div>
                <h3 className="font-black text-lg leading-none">Real-Time Assistant</h3>
                <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-80 mt-1.5 flex items-center gap-1">
                   <Globe size={10}/> Powered by Google Search
                </p>
              </div>
            </div>
            <button 
              onClick={(e) => { e.stopPropagation(); setIsOpen(false); }} 
              className="p-2.5 bg-white/10 hover:bg-white/20 rounded-xl transition-all border border-white/20"
              aria-label="Close Assistant"
            >
              <X size={20} strokeWidth={3} />
            </button>
          </div>

          <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50 dark:bg-slate-950/50">
            {messages.map((m, i) => (
              <div key={i} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
                <div className={`max-w-[85%] space-y-3`}>
                  <div className={`relative p-5 rounded-[28px] text-sm shadow-sm font-medium leading-relaxed ${
                    m.role === 'user' ? 'bg-chinar text-white rounded-tr-none' : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-tl-none border border-slate-100 dark:border-slate-700'
                  }`}>
                    {m.content.split('**').map((part, index) => index % 2 === 1 ? <strong key={index} className="text-chinar dark:text-saffron font-black">{part}</strong> : part)}
                    
                    {m.role === 'ai' && (
                      <button 
                        onClick={() => handleSpeak(i, m.content)}
                        className={`absolute -bottom-2 -right-2 p-2 rounded-full shadow-lg transition-all ${isSpeakingId === i ? 'bg-saffron text-white scale-110' : 'bg-white dark:bg-slate-700 text-slate-400 hover:text-chinar'}`}
                      >
                        {isSpeakingId === i ? <AudioLines size={14} className="animate-pulse" /> : <Volume2 size={14} />}
                      </button>
                    )}
                  </div>

                  {m.image && (
                    <div className="mt-4 rounded-[28px] overflow-hidden border-4 border-white dark:border-slate-800 shadow-xl animate-in zoom-in duration-500">
                      <img src={m.image} alt="AI Generated" className="w-full h-auto" />
                      <div className="bg-white/90 dark:bg-slate-900/90 p-3 flex items-center gap-2 border-t border-slate-100 dark:border-slate-800">
                         <ImageIcon size={14} className="text-chinar" />
                         <span className="text-[9px] font-black uppercase tracking-widest text-slate-500">AI Creative Visual</span>
                      </div>
                    </div>
                  )}
                  
                  {m.grounding && m.grounding.length > 0 && (
                    <div className="flex flex-wrap gap-2 px-1">
                      {m.grounding.map((chunk, idx) => chunk.web && (
                        <a 
                          key={idx} 
                          href={chunk.web.uri} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="flex items-center gap-1.5 bg-white dark:bg-slate-800 px-3 py-1.5 rounded-full text-[9px] font-black text-chinar dark:text-saffron border border-slate-100 dark:border-slate-700 hover:shadow-md transition-all uppercase tracking-widest"
                        >
                          <ExternalLink size={10}/> {chunk.web.title || 'Source'}
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="flex justify-start">
                <div className="bg-white dark:bg-slate-800 p-4 rounded-full flex gap-2">
                  <div className="w-2 h-2 bg-chinar/30 rounded-full animate-bounce"></div>
                  <div className="w-2 h-2 bg-chinar/30 rounded-full animate-bounce delay-100"></div>
                  <div className="w-2 h-2 bg-chinar/30 rounded-full animate-bounce delay-200"></div>
                </div>
              </div>
            )}
          </div>

          <div className="p-6 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 shrink-0">
            <div className="flex items-center gap-3 bg-slate-50 dark:bg-slate-800 p-3 rounded-2xl border border-slate-100 dark:border-slate-700">
              <input 
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                placeholder="Search real-time jobs or draw an image..." 
                className="flex-1 bg-transparent border-none outline-none text-sm px-2 font-medium"
              />
              <button 
                onClick={handleSend}
                disabled={isLoading || !input.trim()}
                className="p-3 bg-chinar text-white rounded-xl hover:bg-chinar/90 transition-all shadow-lg shadow-chinar/20 disabled:opacity-30"
              ><Send size={18} /></button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default AIAssistant;
