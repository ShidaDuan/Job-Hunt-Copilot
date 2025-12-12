import React from 'react';
const { useState, useEffect, useRef } = React;
import { Application, ChatMessage } from '../types';
import { sendChatMessage } from '../services/geminiService';
import { useJobContext } from '../contexts/JobContext';
import { X, Send, User, Bot, Loader2, Sparkles, Globe } from 'lucide-react';

interface InterviewChatModalProps {
  app: Application;
  onClose: () => void;
  // Optional: Allow overriding the stage if opened from a specific context
  stageOverride?: string;
}

export const InterviewChatModal: React.FC<InterviewChatModalProps> = ({ app, onClose, stageOverride }) => {
  const { saveChatHistory } = useJobContext();
  const [messages, setMessages] = useState<ChatMessage[]>(app.chatHistory || []);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [initLoading, setInitLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Determine stage to use
  const currentStage = stageOverride || app.status || "General Interview";

  // Initialize Chat if empty
  useEffect(() => {
    if (messages.length === 0) {
      const initChat = async () => {
        setInitLoading(true);
        const context = {
          company: app.company,
          role: app.role,
          jd: app.jdText || "",
          cv: app.cvText || app.notes || "",
          currentStage: currentStage
        };
        
        try {
          const response = await sendChatMessage([], "", context);
          const initialMsg: ChatMessage = { role: 'model', text: response };
          setMessages([initialMsg]);
          saveChatHistory(app.id, [initialMsg]);
        } catch (e) {
            console.error(e);
        } finally {
          setInitLoading(false);
        }
      };
      initChat();
    }
  }, [app.id]); 

  // Auto-scroll
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading, initLoading]);

  const handleSend = async () => {
    if (!input.trim()) return;
    
    const userMsg: ChatMessage = { role: 'user', text: input };
    const newHistory = [...messages, userMsg];
    setMessages(newHistory);
    saveChatHistory(app.id, newHistory); 
    
    setInput('');
    setLoading(true);

    const context = {
        company: app.company,
        role: app.role,
        jd: app.jdText || "",
        cv: app.cvText || "",
        currentStage: currentStage
    };

    try {
      const response = await sendChatMessage(messages, input, context);
      
      const botMsg: ChatMessage = { role: 'model', text: response };
      const finalHistory = [...newHistory, botMsg];
      setMessages(finalHistory);
      saveChatHistory(app.id, finalHistory);
      
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white w-full max-w-3xl h-[80vh] rounded-2xl shadow-2xl overflow-hidden flex flex-col">
        
        {/* Header */}
        <div className="bg-indigo-600 text-white p-4 flex justify-between items-center shrink-0">
          <div>
            <h3 className="font-bold flex items-center text-lg">
              <Bot className="w-6 h-6 mr-2" /> AI Coach: {app.company}
            </h3>
            <div className="flex items-center text-xs text-indigo-200 mt-1">
               <span className="bg-indigo-500/50 px-2 py-0.5 rounded mr-2">{app.role}</span>
               <span className="flex items-center bg-indigo-800/50 px-2 py-0.5 rounded mr-2 border border-indigo-400/30">{currentStage} Prep</span>
               <span className="flex items-center"><Globe className="w-3 h-3 mr-1"/> Web-Grounded</span>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Chat Area */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50">
          {initLoading && (
             <div className="flex justify-center items-center h-full flex-col text-slate-400">
                <Loader2 className="w-8 h-8 animate-spin text-indigo-500 mb-2" />
                <p className="text-sm">Analyzing JD & searching for {currentStage} questions...</p>
             </div>
          )}
          
          {!initLoading && messages.map((msg, idx) => (
            <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[85%] rounded-2xl p-4 text-sm shadow-sm leading-relaxed whitespace-pre-wrap ${
                msg.role === 'user' 
                  ? 'bg-indigo-600 text-white rounded-tr-none' 
                  : 'bg-white text-slate-700 border border-slate-200 rounded-tl-none'
              }`}>
                {msg.role === 'model' ? (
                   <div>
                     {/* Highlight Model Answer sections for visibility */}
                     {msg.text.split(/(🌟 MODEL ANSWER:|🔍 CRITIQUE:|➡️ NEXT QUESTION:)/g).map((part, i) => {
                        if (part.includes("MODEL ANSWER")) return <span key={i} className="block font-bold text-indigo-600 mt-3 mb-1"><Sparkles className="w-3 h-3 inline mr-1"/> MODEL ANSWER:</span>;
                        if (part.includes("CRITIQUE")) return <span key={i} className="block font-bold text-amber-600 mt-3 mb-1">🔍 CRITIQUE:</span>;
                        if (part.includes("NEXT QUESTION")) return <span key={i} className="block font-bold text-slate-800 mt-4 mb-1">➡️ NEXT QUESTION:</span>;
                        return <span key={i}>{part}</span>;
                     })}
                   </div>
                ) : (
                   msg.text
                )}
              </div>
            </div>
          ))}
          
          {loading && !initLoading && (
             <div className="flex justify-start">
               <div className="bg-white p-4 rounded-2xl rounded-tl-none border border-slate-200 shadow-sm flex items-center gap-2">
                 <Loader2 className="w-4 h-4 animate-spin text-indigo-500" />
                 <span className="text-xs text-slate-400">Coach is analyzing...</span>
               </div>
             </div>
          )}
        </div>

        {/* Input Area */}
        <div className="p-4 bg-white border-t border-slate-200 flex gap-3 items-center">
          <input 
            className="flex-1 p-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-sm bg-slate-50 focus:bg-white transition-colors"
            placeholder="Type your answer here..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            disabled={loading || initLoading}
          />
          <button 
            onClick={handleSend}
            disabled={loading || initLoading || !input.trim()}
            className="p-3 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 disabled:opacity-50 transition-colors shadow-sm"
          >
            <Send className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};