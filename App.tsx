
import React, { useState, useEffect, useRef } from 'react';
import { gemini } from './services/geminiService';
import { MaintenanceDiagnosis, ChatMessage } from './types';
import { 
  Wrench, 
  Search, 
  History, 
  Plus, 
  Send,
  Loader2,
  ExternalLink,
  ShieldAlert,
  HelpCircle,
  Settings,
  User,
  ChevronDown,
  ChevronUp,
  AlertCircle,
  Zap,
  DollarSign,
  FileText
} from 'lucide-react';

const App: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [chat, setChat] = useState<any>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [expandedType, setExpandedType] = useState<'causes' | 'solutions' | null>(null);
  
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const startNewSession = async () => {
      const newChat = gemini.createDiagnosticChat();
      setChat(newChat);
      
      setMessages([{
        id: '1',
        role: 'model',
        text: "Hello. I'm the Maintenance Intelligence Module. Describe any issue with your home systems or appliances, and I'll identify the root cause for you.",
        timestamp: new Date()
      }]);
    };
    startNewSession();
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading, expandedId, expandedType]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || !chat || loading) return;

    const userText = input.trim();
    setInput('');
    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      text: userText,
      timestamp: new Date()
    };
    setMessages(prev => [...prev, userMsg]);
    setLoading(true);

    try {
      const response = await chat.sendMessage({ message: userText });
      const diagnosis = gemini.parseDiagnosis(response);
      
      const modelMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: response.text,
        diagnosis: diagnosis,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, modelMsg]);
    } catch (error) {
      console.error(error);
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        role: 'model',
        text: "Maintenance module connectivity error. Please retry.",
        timestamp: new Date()
      }]);
    } finally {
      setLoading(false);
    }
  };

  const toggleExpand = (id: string, type: 'causes' | 'solutions') => {
    if (expandedId === id && expandedType === type) {
      setExpandedId(null);
      setExpandedType(null);
    } else {
      setExpandedId(id);
      setExpandedType(type);
    }
  };

  const DiagnosticDetails = ({ msg }: { msg: ChatMessage }) => {
    if (!msg.diagnosis || expandedId !== msg.id) return null;

    return (
      <div className="mt-4 p-5 bg-white border border-slate-200 rounded-2xl shadow-xl shadow-slate-200/40 animate-in zoom-in-95 duration-200">
        {expandedType === 'causes' && (
          <div className="space-y-4">
            <h4 className="flex items-center gap-2 font-black text-slate-800 text-xs uppercase tracking-widest">
              Probable Causes
            </h4>
            <div className="space-y-3">
              {msg.diagnosis.causes.map((cause, idx) => (
                <div key={idx} className="flex gap-3 items-start group">
                  <div className="w-6 h-6 rounded-lg bg-slate-50 flex items-center justify-center text-[10px] font-bold text-slate-400 shrink-0 group-hover:bg-amber-100 group-hover:text-amber-700 transition-colors">
                    {idx + 1}
                  </div>
                  <p className="text-sm text-slate-600 leading-relaxed pt-0.5">{cause}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {expandedType === 'solutions' && (
          <div className="space-y-4">
            <h4 className="flex items-center gap-2 font-black text-slate-800 text-xs uppercase tracking-widest">
              Actionable Solutions
            </h4>
            <div className="space-y-4">
              {msg.diagnosis.solutions.map((sol, idx) => (
                <div key={idx} className="bg-slate-50 p-4 rounded-xl space-y-2 border border-slate-100">
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Step {idx + 1}</span>
                    <div className="flex gap-2">
                      <span className="flex items-center gap-1 text-[9px] font-black bg-white border border-slate-200 px-2 py-0.5 rounded-full text-slate-500 uppercase">
                        {sol.difficulty}
                      </span>
                      <span className="flex items-center gap-1 text-[9px] font-black bg-white border border-slate-200 px-2 py-0.5 rounded-full text-blue-600 uppercase">
                        {sol.cost}
                      </span>
                    </div>
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed font-medium">{sol.steps}</p>
                </div>
              ))}
            </div>
            
            {msg.diagnosis.proTip && (
              <div className="bg-blue-600 p-4 rounded-xl text-white shadow-lg shadow-blue-200">
                <p className="text-[9px] font-black uppercase tracking-[0.2em] mb-1 opacity-70">Preventative Pro-Tip</p>
                <p className="text-sm font-medium leading-snug">{msg.diagnosis.proTip}</p>
              </div>
            )}
          </div>
        )}

        {/* Sources footer in details */}
        {msg.diagnosis.sources.length > 0 && (
          <div className="mt-6 pt-4 border-t border-slate-100 flex flex-wrap gap-2">
            {msg.diagnosis.sources.map((s, idx) => s.web && (
              <a key={idx} href={s.web.uri} target="_blank" className="text-[10px] bg-slate-50 hover:bg-slate-100 px-2 py-1 rounded-md text-slate-400 flex items-center gap-1 transition-all">
                {s.web.title} <ExternalLink className="w-2.5 h-2.5" />
              </a>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex overflow-hidden">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-72 bg-white border-r border-slate-200 flex-col shrink-0">
        <div className="p-8 flex items-center gap-3">
          <div className="bg-blue-600 p-2.5 rounded-2xl shadow-xl shadow-blue-500/20">
            <Wrench className="w-6 h-6 text-white" />
          </div>
          <span className="text-slate-900 font-black text-2xl tracking-tighter">MIM</span>
        </div>
        
        <nav className="flex-1 px-6 space-y-2 mt-4">
          <div className="text-[10px] font-black text-slate-300 uppercase tracking-[0.3em] px-3 mb-4">Operations</div>
          <button className="w-full flex items-center gap-3 px-4 py-3 bg-blue-50 text-blue-700 rounded-2xl text-sm font-bold shadow-sm transition-all active:scale-95">
            <History className="w-4 h-4" /> Current Diagnostic
          </button>
          <button onClick={() => window.location.reload()} className="w-full flex items-center gap-3 px-4 py-3 text-slate-400 hover:bg-slate-50 hover:text-slate-600 rounded-2xl text-sm font-semibold transition-all">
            <Plus className="w-4 h-4" /> New Case Session
          </button>
        </nav>

        <div className="p-8 mt-auto">
          <div className="bg-slate-900 p-5 rounded-[2rem] text-white shadow-2xl shadow-slate-900/20">
            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">Diagnostic Engine</p>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold">v2.5 Stable</span>
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
            </div>
          </div>
        </div>
      </aside>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col relative h-screen">
        <header className="h-20 bg-white/80 backdrop-blur-xl border-b border-slate-100 flex items-center justify-between px-8 md:px-12 shrink-0 z-10">
          <div className="flex items-center gap-3">
            <div className="w-2.5 h-2.5 bg-green-500 rounded-full shadow-[0_0_12px_rgba(34,197,94,0.5)]" />
            <div>
              <h2 className="text-xs font-black text-slate-900 uppercase tracking-widest">Active Intelligence</h2>
              <p className="text-[9px] font-bold text-slate-400 uppercase">Secure Node Connected</p>
            </div>
          </div>
          <div className="flex items-center gap-6">
            <HelpCircle className="w-5 h-5 text-slate-300 cursor-pointer hover:text-blue-600 transition-colors" />
            <div className="h-8 w-[1px] bg-slate-100" />
            <div className="flex items-center gap-3">
              <div className="text-right hidden sm:block">
                <p className="text-xs font-bold text-slate-800 leading-none">Maintenance AI</p>
                <p className="text-[9px] font-bold text-slate-400">ADMIN</p>
              </div>
              <div className="w-10 h-10 rounded-2xl bg-slate-50 flex items-center justify-center border border-slate-100 shadow-sm">
                <User className="w-5 h-5 text-slate-400" />
              </div>
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto bg-[#FBFBFC] p-6 md:p-12 space-y-12 custom-scrollbar">
          <div className="max-w-3xl mx-auto w-full space-y-10">
            {messages.map((msg) => (
              <div key={msg.id} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                <div className={`max-w-[90%] md:max-w-[85%] group`}>
                  {/* Message Bubble */}
                  <div className={`p-6 md:p-8 rounded-[2.5rem] shadow-sm leading-relaxed text-sm md:text-base transition-all ${
                    msg.role === 'user' 
                    ? 'bg-blue-600 text-white rounded-tr-none shadow-blue-200/40' 
                    : 'bg-white text-slate-800 border border-slate-100 rounded-tl-none hover:shadow-md'
                  }`}>
                    {msg.diagnosis ? msg.diagnosis.summary : msg.text}
                  </div>

                  {/* Safety Warning */}
                  {msg.diagnosis?.isSafetyWarning && (
                    <div className="mt-5 flex items-center gap-4 p-5 bg-red-50 border border-red-100 rounded-3xl text-red-700 shadow-sm">
                      <ShieldAlert className="w-6 h-6 shrink-0 text-red-500" />
                      <div>
                        <p className="text-[10px] font-black uppercase tracking-widest mb-1">Hazard Warning</p>
                        <p className="text-xs font-bold leading-tight">Professional inspection required. Utilities may need shutdown.</p>
                      </div>
                    </div>
                  )}

                  {/* Dynamic Action Buttons */}
                  {msg.diagnosis && (
                    <div className="mt-4 flex gap-3 flex-wrap">
                      <button 
                        onClick={() => toggleExpand(msg.id, 'causes')}
                        className={`flex items-center gap-2.5 px-6 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all border ${
                          expandedId === msg.id && expandedType === 'causes' 
                          ? 'bg-slate-900 text-white border-slate-900 shadow-xl' 
                          : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        <AlertCircle className="w-3.5 h-3.5" /> Probable Causes
                        {expandedId === msg.id && expandedType === 'causes' ? <ChevronUp className="w-3.5 h-3.5 ml-1" /> : <ChevronDown className="w-3.5 h-3.5 ml-1" />}
                      </button>
                      <button 
                        onClick={() => toggleExpand(msg.id, 'solutions')}
                        className={`flex items-center gap-2.5 px-6 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all border ${
                          expandedId === msg.id && expandedType === 'solutions' 
                          ? 'bg-blue-600 text-white border-blue-600 shadow-xl shadow-blue-200' 
                          : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        <Wrench className="w-3.5 h-3.5" /> Actionable Solutions
                        {expandedId === msg.id && expandedType === 'solutions' ? <ChevronUp className="w-3.5 h-3.5 ml-1" /> : <ChevronDown className="w-3.5 h-3.5 ml-1" />}
                      </button>
                    </div>
                  )}

                  {/* Expanded Detail Panel */}
                  <DiagnosticDetails msg={msg} />

                  <div className={`text-[10px] mt-3 text-slate-300 font-black uppercase tracking-widest ${msg.role === 'user' ? 'text-right mr-4' : 'text-left ml-4'}`}>
                    {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              </div>
            ))}
            
            {loading && (
              <div className="flex justify-start">
                <div className="bg-white border border-slate-100 p-6 rounded-[2.5rem] rounded-tl-none shadow-sm flex items-center gap-4">
                  <div className="flex gap-1.5">
                    <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                  <span className="text-[10px] font-black text-slate-300 uppercase tracking-[0.2em]">Analyzing Faults...</span>
                </div>
              </div>
            )}
            <div ref={scrollRef} />
          </div>
        </div>

        {/* Input Area */}
        <div className="p-8 md:p-12 bg-white/50 backdrop-blur-xl border-t border-slate-100 shrink-0">
          <div className="max-w-3xl mx-auto">
            <form onSubmit={handleSendMessage} className="relative group">
              <input 
                type="text" 
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Describe the issue (e.g. 'faucet sputtering', 'strange rattling sound')..."
                className="w-full bg-white border-slate-200 border-2 focus:border-blue-500 rounded-[2.5rem] px-8 md:px-10 py-6 text-sm md:text-base outline-none transition-all pr-24 md:pr-32 shadow-sm focus:shadow-xl focus:shadow-blue-500/5 placeholder:text-slate-300"
                disabled={loading}
              />
              <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-3">
                <button 
                  type="submit" 
                  disabled={loading || !input.trim()}
                  className="bg-blue-600 text-white w-14 h-14 rounded-[1.5rem] shadow-xl shadow-blue-500/30 hover:bg-blue-700 disabled:bg-slate-200 disabled:shadow-none transition-all flex items-center justify-center shrink-0 active:scale-90"
                >
                  {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : <Send className="w-6 h-6" />}
                </button>
              </div>
            </form>
            <div className="flex justify-center mt-6 gap-8 opacity-40 grayscale hover:opacity-100 hover:grayscale-0 transition-all duration-500">
               <div className="flex items-center gap-2 text-[9px] font-black text-slate-500 uppercase tracking-widest">
                 <ShieldAlert className="w-3 h-3 text-red-500" /> Risk Analysis
               </div>
               <div className="flex items-center gap-2 text-[9px] font-black text-slate-500 uppercase tracking-widest">
                 <DollarSign className="w-3 h-3 text-green-600" /> Cost Estimation
               </div>
               <div className="flex items-center gap-2 text-[9px] font-black text-slate-500 uppercase tracking-widest">
                 <Zap className="w-3 h-3 text-amber-500" /> Efficiency Logic
               </div>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #f1f5f9;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #e2e8f0;
        }
        @keyframes zoom-in-95 {
          from { opacity: 0; transform: scale(0.98); }
          to { opacity: 1; transform: scale(1); }
        }
        .animate-in {
          animation-duration: 0.25s;
          animation-fill-mode: both;
        }
        .zoom-in-95 {
          animation-name: zoom-in-95;
        }
      `}</style>
    </div>
  );
};

export default App;
