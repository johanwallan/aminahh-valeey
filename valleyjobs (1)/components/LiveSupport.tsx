
import React, { useState, useRef, useEffect } from 'react';
import { GoogleGenAI, Modality, LiveServerMessage } from '@google/genai';
import { Mic, MicOff, X, ShieldCheck, Zap, MessageSquareQuote } from 'lucide-react';

interface LiveSupportProps {
  onClose: () => void;
}

// Manual encoding/decoding functions as required by GenAI guidelines
function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

function encode(bytes: Uint8Array) {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

const LiveSupport: React.FC<LiveSupportProps> = ({ onClose }) => {
  const [isActive, setIsActive] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [transcription, setTranscription] = useState<{ user: string; ai: string }>({ user: '', ai: '' });
  
  const audioContextRef = useRef<AudioContext | null>(null);
  const inputContextRef = useRef<AudioContext | null>(null);
  const nextStartTimeRef = useRef(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const sessionPromiseRef = useRef<Promise<any> | null>(null);

  // Auto-cleanup on unmount
  useEffect(() => {
    return () => stopSession();
  }, []);

  const startSession = async () => {
    try {
      setIsConnecting(true);
      setError(null);
      
      // CRITICAL: Initialize and resume AudioContexts immediately in the click handler
      const outputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      const inputAudioContext = new AudioContext({ sampleRate: 16000 });
      
      await outputAudioContext.resume();
      await inputAudioContext.resume();
      
      audioContextRef.current = outputAudioContext;
      inputContextRef.current = inputAudioContext;

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-12-2025',
        callbacks: {
          onopen: () => {
            setIsActive(true);
            setIsConnecting(false);
            
            const source = inputAudioContext.createMediaStreamSource(stream);
            const scriptProcessor = inputAudioContext.createScriptProcessor(4096, 1, 1);
            
            scriptProcessor.onaudioprocess = (audioProcessingEvent) => {
              const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
              const l = inputData.length;
              const int16 = new Int16Array(l);
              for (let i = 0; i < l; i++) {
                int16[i] = inputData[i] * 32768;
              }
              
              const pcmBlob = {
                data: encode(new Uint8Array(int16.buffer)),
                mimeType: 'audio/pcm;rate=16000',
              };
              
              // Rely on sessionPromise resolving to send data
              sessionPromise.then((session) => {
                session.sendRealtimeInput({ media: pcmBlob });
              });
            };
            
            source.connect(scriptProcessor);
            scriptProcessor.connect(inputAudioContext.destination);
          },
          onmessage: async (message: LiveServerMessage) => {
            // Handle Transcriptions
            if (message.serverContent?.inputTranscription) {
              setTranscription(prev => ({ ...prev, user: message.serverContent!.inputTranscription!.text }));
            }
            if (message.serverContent?.outputTranscription) {
              setTranscription(prev => ({ ...prev, ai: prev.ai + message.serverContent!.outputTranscription!.text }));
            }
            if (message.serverContent?.turnComplete) {
              // Reset AI transcription on turn complete but keep a brief history if desired
              // For simplicity here, we keep it till the next chunk
            }

            // Handle Audio Data
            const base64EncodedAudioString = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
            if (base64EncodedAudioString && audioContextRef.current) {
              const ctx = audioContextRef.current;
              nextStartTimeRef.current = Math.max(nextStartTimeRef.current, ctx.currentTime);
              
              const audioBuffer = await decodeAudioData(
                decode(base64EncodedAudioString),
                ctx,
                24000,
                1
              );
              
              const source = ctx.createBufferSource();
              source.buffer = audioBuffer;
              source.connect(ctx.destination);
              source.addEventListener('ended', () => {
                sourcesRef.current.delete(source);
              });
              
              source.start(nextStartTimeRef.current);
              nextStartTimeRef.current = nextStartTimeRef.current + audioBuffer.duration;
              sourcesRef.current.add(source);
            }
            
            if (message.serverContent?.interrupted) {
              for (const source of sourcesRef.current.values()) {
                try { source.stop(); } catch (e) {}
              }
              sourcesRef.current.clear();
              nextStartTimeRef.current = 0;
              setTranscription(prev => ({ ...prev, ai: '(Interrupted)' }));
            }
          },
          onerror: (e) => {
            console.error('Gemini Live error:', e);
            setError("Connection lost. Please try again.");
            stopSession();
          },
          onclose: () => {
            setIsActive(false);
            setIsConnecting(false);
          }
        },
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: { 
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } } 
          },
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          systemInstruction: "You are the ValleyJobs Live Support Expert. You speak with a warm Kashmiri accent. Help the user with jobs, safety, and escrow. Keep responses concise and friendly."
        }
      });
      
      sessionPromiseRef.current = sessionPromise;
    } catch (err) {
      console.error('Failed to start Live Support session:', err);
      setError("Microphone access is required for Live Support.");
      setIsConnecting(false);
    }
  };

  const stopSession = () => {
    if (sessionPromiseRef.current) {
      sessionPromiseRef.current.then(session => session.close());
      sessionPromiseRef.current = null;
    }
    
    setIsActive(false);
    setIsConnecting(false);

    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
    if (inputContextRef.current) {
      inputContextRef.current.close();
      inputContextRef.current = null;
    }

    for (const source of sourcesRef.current.values()) {
      try { source.stop(); } catch (e) {}
    }
    sourcesRef.current.clear();
    nextStartTimeRef.current = 0;
    setTranscription({ user: '', ai: '' });
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xl animate-in fade-in duration-300">
      <div className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-[48px] shadow-2xl overflow-hidden relative border border-white/10 flex flex-col">
        <button onClick={onClose} className="absolute top-8 right-8 text-slate-400 hover:text-white z-20 p-2 hover:bg-white/10 rounded-full transition-all">
          <X size={24} />
        </button>

        <div className="kashmiri-gradient p-10 text-center text-white relative shrink-0">
          <div className="w-20 h-20 bg-white/20 rounded-[28px] flex items-center justify-center mx-auto mb-6 shadow-2xl animate-float">
             <Mic size={40} className={isActive ? 'text-saffron' : 'text-white'} />
          </div>
          <h2 className="text-2xl font-black tracking-tight leading-tight">Valley Voice Support</h2>
          <p className="text-white/70 mt-1 text-sm font-medium">Real-time guidance with local expertise.</p>
          
          {isActive && (
            <div className="mt-8 flex justify-center gap-1.5 h-6 items-center">
              {[...Array(8)].map((_, i) => (
                <div key={i} className="w-1 bg-saffron rounded-full animate-bounce" style={{ animationDelay: `${i * 0.1}s`, height: `${20 + Math.random() * 80}%` }}></div>
              ))}
            </div>
          )}
        </div>

        <div className="p-10 text-center flex-1 overflow-y-auto scrollbar-hide">
          {error && <p className="text-red-500 mb-6 font-bold text-sm bg-red-50 dark:bg-red-900/10 p-4 rounded-2xl">{error}</p>}
          
          <div className="space-y-6">
            {!isActive && (
              <div className="bg-slate-50 dark:bg-slate-800/50 p-6 rounded-3xl border border-slate-100 dark:border-slate-800 text-left">
                <div className="flex items-center gap-3 mb-3 text-chinar dark:text-saffron">
                    <ShieldCheck size={18}/>
                    <span className="text-[10px] font-black uppercase tracking-widest">End-to-End Encryption</span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium leading-relaxed">Identity verified. Speak about pashmina exports, digital services, or secure payments. Funds remain in escrow until work is approved.</p>
              </div>
            )}

            {isActive && (
              <div className="space-y-4 animate-in fade-in duration-500">
                <div className="bg-slate-100 dark:bg-slate-800/80 p-5 rounded-3xl text-left border border-slate-200 dark:border-slate-700">
                  <div className="flex items-center gap-2 mb-2 text-chinar">
                    <MessageSquareQuote size={14} />
                    <span className="text-[9px] font-black uppercase tracking-widest">AI Caption</span>
                  </div>
                  <p className="text-sm font-bold text-slate-700 dark:text-slate-200 leading-relaxed italic">
                    {transcription.ai || "Connecting with Valley Expert..."}
                  </p>
                </div>

                <div className="bg-chinar/5 dark:bg-chinar/20 p-5 rounded-3xl text-left border border-chinar/10">
                  <div className="flex items-center gap-2 mb-2 text-slate-400">
                    <Mic size={14} />
                    <span className="text-[9px] font-black uppercase tracking-widest">Your Input</span>
                  </div>
                  <p className="text-sm font-bold text-slate-500 dark:text-slate-400 leading-relaxed">
                    {transcription.user || "Listening for your voice..."}
                  </p>
                </div>
              </div>
            )}

            <div className="pt-4">
              {!isActive ? (
                <button 
                  onClick={startSession}
                  disabled={isConnecting}
                  className="w-full bg-chinar text-white py-6 rounded-[24px] font-black text-lg hover:bg-chinar/90 transition-all flex items-center justify-center gap-4 shadow-2xl shadow-chinar/20 disabled:opacity-50 active:scale-95"
                >
                  {isConnecting ? 'Establishing Link...' : 'Start Voice Chat'} <Zap size={24} fill="white"/>
                </button>
              ) : (
                <button 
                  onClick={stopSession}
                  className="w-full bg-red-500 text-white py-6 rounded-[24px] font-black text-lg hover:bg-red-600 transition-all flex items-center justify-center gap-4 shadow-2xl shadow-red-500/20 active:scale-95"
                >
                  Disconnect <MicOff size={24}/>
                </button>
              )}
            </div>
          </div>
          
          <p className="mt-10 text-[9px] font-black text-slate-400 uppercase tracking-[0.2em]">Secure Native Gateway • Srinagar Hub</p>
        </div>
      </div>
    </div>
  );
};

export default LiveSupport;
