
import React, { useState, useEffect, useRef } from 'react';
import { 
  Send, 
  Image, 
  MapPin, 
  X, 
  MoreVertical, 
  Globe, 
  ShieldAlert, 
  Sparkles, 
  Languages, 
  Volume2, 
  AudioLines, 
  Mic, 
  Square, 
  Play, 
  Pause,
  Trash2,
  Navigation
} from 'lucide-react';
import { Message, User } from '../types';
import { geminiService } from '../services/geminiService';

interface ChatRoomProps {
  currentUser: User;
  receiver: User;
  onClose: () => void;
}

const ChatRoom: React.FC<ChatRoomProps> = ({ currentUser, receiver, onClose }) => {
  const [messages, setMessages] = useState<Message[]>([
    { id: '1', senderId: receiver.id, receiverId: currentUser.id, content: "As-salamu alaykum! Thank you for the order. I will start the work right away.", timestamp: Date.now() - 3600000, type: 'text' }
  ]);
  const [input, setInput] = useState('');
  const [isTranslating, setIsTranslating] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [playingAudioId, setPlayingAudioId] = useState<string | null>(null);
  const [isSharingLocation, setIsSharingLocation] = useState(false);
  
  const scrollRef = useRef<HTMLDivElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    updateSuggestions();
  }, [messages]);

  useEffect(() => {
    if (isRecording) {
      timerRef.current = window.setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
      setRecordingTime(0);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRecording]);

  const updateSuggestions = async () => {
    const history = messages.slice(-3).map(m => `${m.senderId === currentUser.id ? 'Me' : 'Them'}: ${m.content}`).join('\n');
    const sugs = await geminiService.suggestReplies(history);
    setSuggestions(sugs);
  };

  const handleSend = async (textOverride?: string, type: 'text' | 'audio' | 'location' = 'text', locationData?: { lat: number, lng: number }) => {
    const text = textOverride || input;
    if (!text.trim() && type === 'text') return;
    
    let fraudCheck = { isFraud: false };
    if (type === 'text') {
      fraudCheck = await geminiService.detectFraud(text);
    }
    
    const newMsg: Message = {
      id: Date.now().toString(),
      senderId: currentUser.id,
      receiverId: receiver.id,
      content: text,
      timestamp: Date.now(),
      type: type,
      isFraud: fraudCheck.isFraud,
      locationData
    };
    
    setMessages(prev => [...prev, newMsg]);
    setInput('');
    if (fraudCheck.isFraud) {
      alert("WARNING: Our AI detected a potential off-platform payment request. For your safety, always use ValleyJobs Escrow.");
    }
  };

  const shareLocation = () => {
    setIsSharingLocation(true);
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser");
      setIsSharingLocation(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        handleSend(`Shared my location`, 'location', { lat: latitude, lng: longitude });
        setIsSharingLocation(false);
      },
      () => {
        alert("Unable to retrieve your location");
        setIsSharingLocation(false);
      }
    );
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = () => {
          const base64Audio = reader.result as string;
          handleSend(base64Audio, 'audio');
        };
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (err) {
      console.error("Recording error:", err);
      alert("Please allow microphone access to send voice notes.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const translateMessage = async (msgId: string) => {
    setIsTranslating(true);
    const msg = messages.find(m => m.id === msgId);
    if (msg) {
      const translated = await geminiService.translateChat(msg.content, 'Urdu');
      setMessages(prev => prev.map(m => m.id === msgId ? { ...m, translatedContent: translated } : m));
    }
    setIsTranslating(false);
  };

  const handleSpeak = async (msgId: string, text: string) => {
    if (speakingMsgId !== null) return;
    setSpeakingMsgId(msgId);
    await geminiService.textToSpeech(text, 'Kore');
    setSpeakingMsgId(null);
  };

  const playAudio = (msgId: string, url: string) => {
    if (playingAudioId === msgId) {
      audioRef.current?.pause();
      setPlayingAudioId(null);
      return;
    }

    if (audioRef.current) {
      audioRef.current.pause();
    }

    const audio = new Audio(url);
    audioRef.current = audio;
    audio.onended = () => setPlayingAudioId(null);
    audio.play();
    setPlayingAudioId(msgId);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="fixed inset-0 z-[120] md:inset-auto md:bottom-24 md:right-8 md:w-[450px] md:h-[650px] bg-white dark:bg-slate-900 md:rounded-[40px] shadow-2xl flex flex-col border border-slate-200 dark:border-slate-800 overflow-hidden animate-in slide-in-from-bottom-8">
      {/* Header */}
      <div className="p-6 kashmiri-gradient text-white flex justify-between items-center shrink-0">
        <div className="flex items-center gap-4">
          <div className="relative">
             <img src={receiver.avatar} className="w-12 h-12 rounded-2xl border-2 border-white/20" />
             <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 border-2 border-chinar rounded-full"></div>
          </div>
          <div>
            <h3 className="font-black text-sm leading-none">{receiver.name}</h3>
            <p className="text-[10px] font-black uppercase tracking-widest opacity-70 mt-1.5 flex items-center gap-1">
               <ShieldAlert size={10}/> Secure Escrow Active
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
           <button 
             onClick={shareLocation} 
             disabled={isSharingLocation}
             className="p-2 hover:bg-white/20 rounded-xl transition-all"
             title="Share Real-time Location"
           >
             <Navigation size={20} className={isSharingLocation ? 'animate-pulse text-saffron' : ''} />
           </button>
           <button onClick={onClose} className="p-2 hover:bg-white/20 rounded-xl transition-all"><X size={20}/></button>
        </div>
      </div>

      {/* Messages Area */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50 dark:bg-slate-950/50">
        <div className="text-center">
          <span className="text-[9px] bg-white dark:bg-slate-800 text-slate-400 dark:text-slate-500 px-4 py-1.5 rounded-full font-black uppercase tracking-widest border border-slate-100 dark:border-slate-800">
            Kashmir Professional Gateway
          </span>
        </div>
        
        {messages.map(m => {
          const isOwn = m.senderId === currentUser.id;
          return (
            <div key={m.id} className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[85%] group`}>
                <div className={`relative p-4 rounded-[24px] shadow-sm text-sm font-medium ${isOwn ? 'bg-chinar text-white rounded-tr-none' : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-100 dark:border-slate-700 rounded-tl-none'}`}>
                  {m.type === 'location' ? (
                    <div className="flex flex-col gap-3 min-w-[200px]">
                      <div className="flex items-center gap-2 text-xs font-black uppercase tracking-widest">
                        <MapPin size={16} className={isOwn ? 'text-white' : 'text-chinar'} /> 
                        Shared Location
                      </div>
                      <div className="h-24 bg-slate-200 dark:bg-slate-700 rounded-xl flex items-center justify-center border border-black/10">
                        <p className="text-[10px] font-black uppercase tracking-tighter opacity-40">Map Preview Locked</p>
                      </div>
                      <a 
                        href={`https://www.google.com/maps?q=${m.locationData?.lat},${m.locationData?.lng}`}
                        target="_blank"
                        rel="noreferrer"
                        className={`text-center py-2 rounded-lg text-[10px] font-black uppercase tracking-widest ${isOwn ? 'bg-white/20 text-white' : 'bg-chinar text-white'}`}
                      >
                        Open in Google Maps
                      </a>
                    </div>
                  ) : m.type === 'audio' ? (
                    <div className="flex items-center gap-3 py-1 pr-2">
                      <button 
                        onClick={() => playAudio(m.id, m.content)}
                        className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${isOwn ? 'bg-white text-chinar' : 'bg-chinar text-white'}`}
                      >
                        {playingAudioId === m.id ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" className="ml-1" />}
                      </button>
                      <div className="flex flex-col gap-1 flex-1 min-w-[120px]">
                        <div className="flex items-center gap-1">
                          {[...Array(12)].map((_, i) => (
                            <div key={i} className={`h-4 w-1 rounded-full ${isOwn ? 'bg-white/30' : 'bg-chinar/30'} ${playingAudioId === m.id ? 'animate-pulse' : ''}`} style={{ height: `${20 + Math.random() * 80}%` }}></div>
                          ))}
                        </div>
                        <span className={`text-[8px] font-black uppercase tracking-widest ${isOwn ? 'text-white/60' : 'text-slate-400'}`}>Voice Note</span>
                      </div>
                    </div>
                  ) : (
                    <p>{m.content}</p>
                  )}
                  
                  {m.translatedContent && (
                    <div className="mt-3 pt-3 border-t border-black/10 dark:border-white/10 flex flex-col gap-2">
                      <p className="urdu-text text-lg">
                        {m.translatedContent}
                      </p>
                      <button 
                        onClick={() => handleSpeak(m.id + '-trans', m.translatedContent!)}
                        className={`self-end p-2 rounded-lg transition-all ${speakingMsgId === m.id + '-trans' ? 'bg-saffron text-white scale-110' : 'bg-slate-100 dark:bg-slate-700 text-slate-400 hover:text-chinar'}`}
                      >
                        {speakingMsgId === m.id + '-trans' ? <AudioLines size={12} className="animate-pulse" /> : <Volume2 size={12} />}
                      </button>
                    </div>
                  )}

                  {m.type === 'text' && !m.translatedContent && (
                    <button 
                      onClick={() => handleSpeak(m.id, m.content)}
                      className={`absolute -bottom-2 ${isOwn ? '-left-2' : '-right-2'} p-2 rounded-full shadow-md transition-all ${speakingMsgId === m.id ? 'bg-saffron text-white scale-110' : 'bg-white dark:bg-slate-700 text-slate-400 hover:text-chinar opacity-0 group-hover:opacity-100'}`}
                    >
                      {speakingMsgId === m.id ? <AudioLines size={12} className="animate-pulse" /> : <Volume2 size={12} />}
                    </button>
                  )}

                  {m.isFraud && (
                    <div className="mt-3 bg-red-500/10 text-red-500 p-2 rounded-lg flex items-center gap-2 text-[10px] font-black uppercase">
                       <ShieldAlert size={14}/> Fraud Warning
                    </div>
                  )}
                </div>
                <div className={`flex items-center gap-2 mt-1.5 ${isOwn ? 'justify-end' : 'justify-start'}`}>
                  <span className="text-[9px] font-black text-slate-400 uppercase">{new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  {!isOwn && m.type === 'text' && (
                    <button 
                      onClick={() => translateMessage(m.id)}
                      className="text-chinar dark:text-saffron opacity-0 group-hover:opacity-100 transition-opacity text-[10px] font-black uppercase flex items-center gap-1"
                    >
                      <Languages size={10}/> Translate
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Input Section */}
      <div className="p-6 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 shrink-0">
        {!isRecording && suggestions.length > 0 && (
          <div className="flex gap-2 overflow-x-auto pb-4 scrollbar-hide">
            {suggestions.map((s, idx) => (
              <button 
                key={idx}
                onClick={() => handleSend(s)}
                className="whitespace-nowrap bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 px-4 py-2 rounded-xl text-xs font-bold hover:bg-chinar/10 hover:text-chinar transition-all flex items-center gap-1.5"
              >
                <Sparkles size={12}/> {s}
              </button>
            ))}
          </div>
        )}

        {isRecording ? (
          <div className="flex items-center gap-4 bg-red-50 dark:bg-red-900/10 p-4 rounded-2xl border border-red-100 animate-pulse">
            <div className="flex items-center gap-3 flex-1">
              <div className="w-2 h-2 bg-red-500 rounded-full animate-ping"></div>
              <span className="text-red-500 font-black tracking-widest text-xs uppercase">Recording... {formatTime(recordingTime)}</span>
            </div>
            <button 
              onClick={stopRecording}
              className="p-3 bg-red-500 text-white rounded-xl hover:bg-red-600 transition-all shadow-lg"
            >
              <Square size={20} fill="currentColor" />
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-3 bg-slate-50 dark:bg-slate-800 p-3 rounded-2xl border border-slate-100 dark:border-slate-700">
            <button 
              onClick={startRecording}
              className="p-2 text-slate-400 hover:text-chinar transition-colors"
              title="Send Voice Note"
            >
              <Mic size={20} />
            </button>
            <input 
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSend()}
              placeholder="Write professionally..." 
              className="flex-1 bg-transparent border-none outline-none text-sm px-2 text-slate-700 dark:text-white font-medium" 
            />
            <button 
              onClick={() => handleSend()}
              disabled={!input.trim()}
              className="p-3 bg-chinar text-white rounded-xl hover:bg-chinar/90 transition-all shadow-lg shadow-chinar/20 disabled:opacity-30"
            >
              <Send size={20} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default ChatRoom;
