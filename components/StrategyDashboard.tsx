import React from 'react';
const { useState, useMemo, useEffect, useRef } = React;
import { useJobContext } from '../contexts/JobContext';
import { Application, ApplicationStatus, FitDimension } from '../types';
import { extractJobKeywords, calculateQuickFit, extractTextFromPDF, getMotivationalQuote, generateEmailDraft } from '../services/geminiService';
import { Plus, Loader2, Sparkles, Filter, Save, Trash2, Edit2, Calendar, FileText, Clock, Trophy, XCircle, ChevronRight, Upload, Star, AlarmClock, RefreshCw, Quote, ArrowRightCircle, PieChart as PieChartIcon, Activity, Archive, Check, Copy, X, Search, CheckCircle, AlertCircle } from 'lucide-react';
import { ApplicationDetailModal } from './ApplicationDetailModal';
import { ActionCenter } from './ActionCenter';
import { InterviewChatModal } from './InterviewChatModal';

// --- Email Modal ---
const EmailModal = ({ text, onClose }: { text: string, onClose: () => void }) => {
  const [copied, setCopied] = useState(false);
  const handleCopy = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl p-6 relative">
        <button onClick={onClose} className="absolute top-4 right-4 p-1 hover:bg-slate-100 rounded-full"><X className="w-5 h-5 text-slate-500"/></button>
        <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center"><Sparkles className="w-5 h-5 mr-2 text-indigo-500"/> AI Draft</h3>
        <textarea readOnly className="w-full h-64 p-4 bg-slate-50 rounded-xl border border-slate-200 text-sm leading-relaxed mb-4 outline-none resize-none" value={text} />
        <button onClick={handleCopy} className={`w-full py-2.5 rounded-lg font-bold text-white transition-all flex items-center justify-center ${copied ? 'bg-green-600' : 'bg-slate-900 hover:bg-slate-800'}`}>
          {copied ? <><Check className="w-4 h-4 mr-2"/> Copied!</> : <><Copy className="w-4 h-4 mr-2"/> Copy to Clipboard</>}
        </button>
      </div>
    </div>
  );
};

// --- Components for Charts ---

const DynamicSankey = ({ apps }: { apps: Application[] }) => {
  const total = apps.length || 1;
  const noAnswer = apps.filter(a => a.status === 'No Answer').length;
  const rejected = apps.filter(a => a.status === 'Rejected').length;
  const interviewStage = apps.filter(a => ['Interview', 'HR Call', 'Tech Interview', 'Final Round', 'Offer', 'Declined'].includes(a.status));
  const interviewCount = interviewStage.length;
  const hrCall = apps.filter(a => a.status === 'HR Call').length;
  const techStage = apps.filter(a => ['Tech Interview', 'Final Round', 'Offer', 'Declined'].includes(a.status));
  const techCount = techStage.length;
  const offer = apps.filter(a => a.status === 'Offer' || a.status === 'Declined').length;

  const getW = (count: number) => Math.max(2, (count / total) * 120);

  return (
    <div className="bg-white p-8 rounded-xl shadow-sm border border-slate-100 overflow-hidden relative min-h-[500px]">
      <h3 className="text-lg font-semibold text-slate-800 mb-8">Application Funnel (Live Data)</h3>
      <div className="relative w-full h-[400px] flex justify-between items-center text-xs md:text-sm font-medium px-12">
        <svg className="absolute top-0 left-0 w-full h-full pointer-events-none z-0">
          <defs>
             <linearGradient id="grad1" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stopColor="#94a3b8" stopOpacity={0.4} /><stop offset="100%" stopColor="#ef4444" stopOpacity={0.4} /></linearGradient>
             <linearGradient id="grad2" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stopColor="#94a3b8" stopOpacity={0.4} /><stop offset="100%" stopColor="#f59e0b" stopOpacity={0.4} /></linearGradient>
             <linearGradient id="grad3" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stopColor="#f59e0b" stopOpacity={0.4} /><stop offset="100%" stopColor="#3b82f6" stopOpacity={0.4} /></linearGradient>
             <linearGradient id="grad4" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stopColor="#3b82f6" stopOpacity={0.4} /><stop offset="100%" stopColor="#10b981" stopOpacity={0.6} /></linearGradient>
          </defs>
          <path d="M100,200 C400,200 400,50 700,50" fill="none" stroke="url(#grad2)" strokeWidth={getW(interviewCount)} />
          <path d="M100,200 C400,200 400,250 700,250" fill="none" stroke="url(#grad1)" strokeWidth={getW(rejected)} />
          <path d="M100,200 C400,200 400,400 700,400" fill="none" stroke="#e2e8f0" strokeWidth={getW(noAnswer)} />
          <path d="M700,50 C800,50 800,30 950,30" fill="none" stroke="url(#grad3)" strokeWidth={getW(techCount)} />
          <path d="M700,50 C800,50 800,80 950,80" fill="none" stroke="#d8b4fe" strokeWidth={getW(hrCall)} />
          <path d="M950,30 C1050,30 1050,50 1150,50" fill="none" stroke="url(#grad4)" strokeWidth={getW(offer)} />
        </svg>

        {/* Nodes positioned visually to match paths */}
        <div className="z-10 flex flex-col justify-center h-full">
          <div className="bg-slate-700 text-white py-8 px-6 rounded-lg shadow-lg text-center">
            <span className="text-3xl font-bold">{total}</span><br/>Apps
          </div>
        </div>

        <div className="z-10 flex flex-col justify-between h-full py-12">
          <div className="bg-orange-100 text-orange-800 p-2 rounded w-32 text-center border border-orange-200">{interviewCount} Interview</div>
          <div className="bg-red-100 text-red-800 p-2 rounded w-32 text-center border border-red-200">{rejected} Rejected</div>
          <div className="bg-slate-200 text-slate-600 p-2 rounded w-32 text-center">{noAnswer} No Ans</div>
        </div>

        <div className="z-10 flex flex-col justify-start h-full pt-4 gap-8">
           <div className="bg-blue-100 text-blue-800 p-2 rounded w-32 text-center border border-blue-200">{techCount} Tech</div>
           <div className="bg-purple-100 text-purple-800 p-2 rounded w-32 text-center border border-purple-200">{hrCall} HR Call</div>
        </div>

        <div className="z-10 flex flex-col justify-start h-full pt-8">
           <div className={`py-3 px-5 rounded-full shadow-lg font-bold border-4 transition-all ${offer > 0 ? 'bg-green-500 text-white border-green-200 animate-pulse' : 'bg-slate-100 text-slate-400 border-slate-200'}`}>
             {offer} Offer{offer !== 1 ? 's' : ''}!
           </div>
        </div>
      </div>
    </div>
  );
};

// --- Pipeline Progress Tracker (Left Column) ---

const timeAgo = (dateString: string) => {
  const diff = (new Date().getTime() - new Date(dateString).getTime()) / (1000 * 60 * 60 * 24);
  if (diff < 1) return 'Today';
  if (diff < 2) return '1 day ago';
  if (diff < 7) return `${Math.floor(diff)} days ago`;
  return `${Math.floor(diff / 7)}w ago`;
};

const RenderCard: React.FC<{ app: Application; onSelect: (app: Application) => void }> = ({ app, onSelect }) => {
  const isOffer = app.status === 'Offer';
  return (
    <div onClick={() => onSelect(app)} className={`p-4 rounded-lg border shadow-sm transition-all cursor-pointer group relative overflow-hidden ${isOffer ? 'bg-gradient-to-r from-emerald-50 to-yellow-50 border-green-400 shadow-lg shadow-green-100 hover:shadow-xl' : 'bg-white border-slate-200 hover:border-blue-300 hover:shadow-md'} ${app.nextInterview ? 'border-yellow-300 ring-1 ring-yellow-50' : ''}`}>
      {isOffer && <div className="absolute top-0 right-0 bg-gradient-to-l from-yellow-400 to-green-500 text-white text-[10px] font-bold px-3 py-1 rounded-bl-lg shadow-sm flex items-center"><Trophy className="w-3 h-3 mr-1" /> OFFER SECURED</div>}
      <div className="flex justify-between items-center mb-2">
        <div className="flex items-center gap-3 overflow-hidden">
          <div className={`w-10 h-10 rounded-full flex shrink-0 items-center justify-center text-xs font-bold text-white ${app.status === 'Rejected' ? 'bg-red-100 text-red-600' : isOffer ? 'bg-green-600' : 'bg-slate-900'}`}>{app.company.substring(0,2).toUpperCase()}</div>
          <div className="truncate">
            <span className={`font-bold text-sm mr-2 flex items-center ${isOffer ? 'text-green-800' : 'text-slate-700'}`}>{app.company}{app.nextInterview && <Star className="w-3 h-3 text-yellow-500 fill-yellow-500 ml-1.5 animate-pulse" />}</span>
            <span className="text-xs text-slate-500">{app.role}</span>
          </div>
        </div>
        <div className="text-[10px] text-slate-400 whitespace-nowrap mt-4">{timeAgo(app.lastUpdated)}</div>
      </div>

      {/* Countdown Badge */}
      {app.nextInterview && (
          <div className={`text-[10px] font-bold px-2 py-1 rounded mb-3 flex items-center w-full shadow-sm border
            ${app.nextInterview.days === 0 ? 'bg-red-50 text-red-600 border-red-100 animate-pulse' : 
              app.nextInterview.days === 1 ? 'bg-orange-50 text-orange-600 border-orange-100' : 
              'bg-indigo-50 text-indigo-600 border-indigo-100'}`}
          >
            <AlarmClock className="w-3 h-3 mr-1.5" />
            {app.nextInterview.days === 0 ? `🚨 Interview Today! (${app.nextInterview.title})` : 
             app.nextInterview.days === 1 ? `⏰ Tomorrow: ${app.nextInterview.title}` : 
             `📅 In ${app.nextInterview.days} days: ${app.nextInterview.title}`}
          </div>
      )}

      <div className="relative pt-2">
        <div className="flex justify-between text-[10px] font-bold text-slate-400 mb-1 uppercase tracking-wider"><span>Progress</span><span className="flex items-center">{app.roundInfo && <span className="bg-slate-100 px-1 rounded mr-2 text-slate-600 normal-case">{app.roundInfo}</span>}{Math.round(app.pct)}%</span></div>
        <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden w-full"><div className={`h-full rounded-full ${app.barColor} transition-all duration-700 relative`} style={{ width: `${app.pct}%` }}>{isOffer && <div className="absolute inset-0 bg-white/30 animate-pulse"></div>}<div className="w-full h-full opacity-20 bg-[linear-gradient(45deg,rgba(255,255,255,.15)_25%,transparent_25%,transparent_50%,rgba(255,255,255,.15)_50%,rgba(255,255,255,.15)_75%,transparent_75%,transparent)] bg-[length:1rem_1rem]"></div></div></div>
      </div>
    </div>
  );
};

const PipelineProgress = ({ apps, onSelect, filterQuery }: { apps: Application[], onSelect: (app: Application) => void, filterQuery: string }) => {
  const [activeTab, setActiveTab] = useState<'active' | 'archived'>('active');

  const getNextInterview = (app: Application) => {
    if (!app.interviewRounds) return null;
    if (['Rejected', 'Declined'].includes(app.status)) return null;

    const upcoming = app.interviewRounds.find(r => r.status === 'Scheduled' && r.date);
    if (!upcoming) return null;
    
    const today = new Date();
    today.setHours(0,0,0,0);
    const [y, m, d] = upcoming.date.split('-').map(Number);
    const target = new Date(y, m - 1, d); 
    target.setHours(0, 0, 0, 0);

    const diffTime = target.getTime() - today.getTime();
    const daysRemaining = Math.round(diffTime / (1000 * 60 * 60 * 24));
    
    if (daysRemaining < 0) return null; 

    return {
      days: daysRemaining,
      title: upcoming.title,
      date: upcoming.date
    };
  };

  const { active, inactive } = useMemo(() => {
    const processed = apps.map(app => {
      let pct = 0;
      let barColor = 'bg-slate-200';
      let roundInfo = '';
      
      if (app.interviewRounds && app.interviewRounds.length > 0) {
        const completed = app.interviewRounds.filter(r => r.status === 'Completed').length;
        const total = app.interviewRounds.length;
        pct = (completed / total) * 100;
        roundInfo = `${completed}/${total} Rnds`;
        if (pct === 0 && app.status !== 'Applied') pct = 5;
        
        if (app.status === 'Offer') barColor = 'bg-green-500';
        else if (app.status === 'Rejected') barColor = 'bg-red-500';
        else barColor = 'bg-blue-500';
      } else {
         switch(app.status) {
          case 'Offer': pct = 100; barColor = 'bg-green-500'; break;
          case 'Final Round': pct = 90; barColor = 'bg-blue-600'; break;
          case 'Tech Interview': pct = 60; barColor = 'bg-blue-500'; break;
          case 'HR Call': pct = 30; barColor = 'bg-blue-400'; break;
          case 'Interview': pct = 20; barColor = 'bg-blue-300'; break;
          default: pct = 10; barColor = 'bg-slate-300';
        }
      }
      return { ...app, pct, barColor, roundInfo, nextInterview: getNextInterview(app) };
    });

    const filtered = processed.filter(app => {
       if (!filterQuery) return true;
       const q = filterQuery.toLowerCase();
       return app.company.toLowerCase().includes(q) || app.role.toLowerCase().includes(q) || app.category.toLowerCase().includes(q);
    });

    const active = filtered
      .filter(a => {
        const isDead = ['Rejected', 'Declined', 'No Answer'].includes(a.status);
        if (isDead) return false;
        const hasActiveRound = a.interviewRounds?.some(r => r.status === 'Scheduled' || r.status === 'Pending');
        return hasActiveRound || true;
      })
      .sort((a, b) => {
        if (a.status === 'Offer' && b.status !== 'Offer') return -1;
        if (b.status === 'Offer' && a.status !== 'Offer') return 1;
        
        // Priority Sorting: Upcoming Interviews First
        if (a.nextInterview && !b.nextInterview) return -1;
        if (!a.nextInterview && b.nextInterview) return 1;
        if (a.nextInterview && b.nextInterview) return a.nextInterview.days - b.nextInterview.days;

        if (b.pct !== a.pct) return b.pct - a.pct;
        return new Date(b.lastUpdated).getTime() - new Date(a.lastUpdated).getTime();
      });

    const inactive = filtered
      .filter(a => ['Rejected', 'Declined', 'No Answer'].includes(a.status))
      .sort((a, b) => new Date(b.lastUpdated).getTime() - new Date(a.lastUpdated).getTime());

    return { active, inactive };
  }, [apps, filterQuery]);

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden flex flex-col h-[600px]">
      <div className="p-4 border-b border-slate-100 bg-white sticky top-0 z-10">
        <div className="flex justify-between items-center mb-4"><h3 className="font-bold text-slate-800 flex items-center"><Trophy className="w-5 h-5 mr-2 text-yellow-500" /> Pipeline Progress</h3></div>
        <div className="flex p-1 bg-slate-100 rounded-lg">
          <button onClick={() => setActiveTab('active')} className={`flex-1 py-1.5 text-xs font-bold rounded-md flex items-center justify-center transition-all ${activeTab === 'active' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>🔥 Active ({active.length})</button>
          <button onClick={() => setActiveTab('archived')} className={`flex-1 py-1.5 text-xs font-bold rounded-md flex items-center justify-center transition-all ${activeTab === 'archived' ? 'bg-white text-slate-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>🧊 Archived ({inactive.length})</button>
        </div>
      </div>
      <div className="overflow-y-auto p-4 space-y-4 custom-scrollbar bg-slate-50/30 flex-1">
        {activeTab === 'active' ? (active.length > 0 ? active.map(app => <RenderCard key={app.id} app={app} onSelect={onSelect} />) : <div className="text-center py-12 text-slate-400 text-xs border border-dashed border-slate-200 rounded-lg">No active interviews matching '{filterQuery}'.</div>) : (inactive.length > 0 ? inactive.map(app => <RenderCard key={app.id} app={app} onSelect={onSelect} />) : <div className="text-center py-12 text-slate-400 text-xs">No archived applications matching '{filterQuery}'.</div>)}
      </div>
    </div>
  );
};

// --- Motivation Banner ---

const MotivationBanner = () => {
  const [quote, setQuote] = useState("Loading your daily boost...");
  const [loading, setLoading] = useState(false);

  const fetchQuote = async () => {
    setLoading(true);
    const q = await getMotivationalQuote();
    setQuote(q);
    setLoading(false);
  };

  useEffect(() => {
    fetchQuote();
  }, []);

  return (
    <div className="bg-gradient-to-r from-blue-50 to-indigo-50 px-6 py-4 rounded-lg flex items-center justify-between border border-indigo-100 shadow-sm transition-all hover:shadow-md mt-4 md:mt-0">
      <div className="flex items-center">
        <Quote className="w-5 h-5 text-indigo-400 mr-3 mb-3 flex-shrink-0 opacity-50" />
        <p className="text-slate-700 italic font-serif text-sm md:text-base pr-4 leading-relaxed">
          "{quote}"
        </p>
      </div>
      <button onClick={fetchQuote} disabled={loading} className="p-2 text-indigo-400 hover:text-indigo-600 hover:bg-white rounded-full transition-all flex-shrink-0">
        <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
      </button>
    </div>
  );
};

// --- Application Logger & Manager ---

const ApplicationLogger = () => {
  const { addApplication, masterResumeText } = useJobContext();
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  const [form, setForm] = useState({
    company: '',
    role: '',
    category: 'Backend' as any,
    jdText: ''
  });

  const [specificResumeText, setSpecificResumeText] = useState('');
  const [specificResumeName, setSpecificResumeName] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleResumeUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);

    // Robust Promise-based File Reading to prevent crashes
    const readFile = (f: File): Promise<string> => {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(f);
      });
    };

    try {
      if (file.type === 'application/pdf') {
        const base64String = (await readFile(file)).split(',')[1];
        const text = await extractTextFromPDF(base64String);
        setSpecificResumeText(text);
        setSpecificResumeName(file.name);
      } else {
        // Fallback for text based files
        const text = await file.text();
        setSpecificResumeText(text);
        setSpecificResumeName(file.name);
      }
    } catch (err) {
      console.error(err);
      setError("Failed to process file. Please try a smaller PDF or check format.");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!specificResumeText && !form.jdText) {
        setError("Both Resume and Job Description are required for scoring.");
        return;
    }

    setLoading(true);
    setSuccess(null);
    setError(null);

    let fitScore = 0;
    let missingSkills: string[] = [];
    let matchReason = "";
    let fitAnalysis: FitDimension[] = [];

    try {
      // Always calculate fit score with new expert logic
      const result = await calculateQuickFit(specificResumeText, form.jdText);
      fitScore = result.score;
      missingSkills = result.missing_skills;
      matchReason = result.key_match_reason;
      fitAnalysis = result.fitAnalysis || [];
    } catch (err) {
      console.error("Scoring failed:", err);
      fitScore = 0;
      setError("AI Scoring failed. Application saved with default score.");
    }

    addApplication({
      company: form.company,
      role: form.role,
      category: form.category,
      status: 'Applied',
      keywords: missingSkills, 
      notes: `Match Reason: ${matchReason}\nMissing: ${missingSkills.join(', ')}`,
      jdText: form.jdText,
      fitScore: fitScore || 0,
      fitAnalysis: fitAnalysis,
      cvText: specificResumeText 
    });

    setLoading(false);
    setSuccess(`Application tracked! Score: ${fitScore}/100`);
    
    // Reset Form
    setForm({ company: '', role: '', category: 'Backend', jdText: '' });
    setSpecificResumeText('');
    setSpecificResumeName('');
    setTimeout(() => setSuccess(null), 4000);
  };

  const isFormValid = form.company && form.role && form.jdText && specificResumeText;

  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
      <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center justify-between">
        <span className="flex items-center"><Plus className="w-5 h-5 mr-2 text-blue-600" /> Log Application</span>
      </h3>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Company</label>
          <input required className="w-full p-2 border border-slate-300 rounded focus:ring-2 focus:ring-blue-500 outline-none" value={form.company} onChange={e => setForm({...form, company: e.target.value})} placeholder="e.g. Google" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Role</label>
            <input required className="w-full p-2 border border-slate-300 rounded focus:ring-2 focus:ring-blue-500 outline-none" value={form.role} onChange={e => setForm({...form, role: e.target.value})} placeholder="e.g. Senior MLE" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Category</label>
            <select className="w-full p-2 border border-slate-300 rounded focus:ring-2 focus:ring-blue-500 outline-none bg-white" value={form.category} onChange={e => setForm({...form, category: e.target.value as any})}>
              <option>MLE</option><option>Data Scientist</option><option>Backend</option><option>Frontend</option><option>Product Manager</option>
            </select>
          </div>
        </div>
        
        {/* CV Upload Section */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Resume for this Job <span className="text-red-500">*</span></label>
          <div 
            onClick={() => fileInputRef.current?.click()}
            className={`border border-dashed rounded p-3 text-center cursor-pointer transition-colors ${specificResumeText ? 'border-green-300 bg-green-50' : 'border-slate-300 hover:bg-slate-50'}`}
          >
            <input type="file" ref={fileInputRef} className="hidden" accept=".pdf,.txt" onChange={handleResumeUpload} />
            {specificResumeText ? (
              <div className="flex items-center justify-center text-xs text-green-700 font-medium">
                <CheckCircle className="w-3 h-3 mr-1.5" />
                {specificResumeName} (Loaded)
              </div>
            ) : (
              <div className="flex items-center justify-center text-xs text-slate-400">
                <Upload className="w-3 h-3 mr-1.5" /> Upload PDF for Scoring (Required)
              </div>
            )}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Job Description <span className="text-red-500">*</span></label>
          <textarea className="w-full h-24 p-2 border border-slate-300 rounded focus:ring-2 focus:ring-blue-500 outline-none text-sm" value={form.jdText} onChange={e => setForm({...form, jdText: e.target.value})} placeholder="Paste JD..." />
        </div>
        
        <button 
          type="submit" 
          disabled={loading || !isFormValid} 
          className={`w-full text-white py-2 rounded-lg font-medium transition-colors flex justify-center items-center ${isFormValid ? 'bg-slate-900 hover:bg-slate-800' : 'bg-slate-300 cursor-not-allowed'}`}
        >
          {loading ? <Loader2 className="animate-spin mr-2" /> : <Sparkles className="w-4 h-4 mr-2 text-yellow-400" />} 
          {loading ? 'Analyzing...' : isFormValid ? 'Log & Score' : 'Please Upload CV & JD'}
        </button>
        
        {success && <div className="bg-green-50 text-green-700 p-3 rounded text-sm text-center animate-fadeIn">{success}</div>}
        {error && <div className="bg-red-50 text-red-700 p-3 rounded text-xs text-center animate-fadeIn border border-red-200">{error}</div>}
      </form>
    </div>
  );
};

export const StrategyDashboard: React.FC = () => {
  const { applications } = useJobContext();
  const [selectedApp, setSelectedApp] = useState<Application | null>(null);
  const [emailModal, setEmailModal] = useState<{ isOpen: boolean, text: string }>({ isOpen: false, text: '' });
  const [chatModalApp, setChatModalApp] = useState<Application | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // DATA SYNC for Action Center
  const activeApps = useMemo(() => {
    return applications
      .filter(a => {
        if (searchQuery) {
          const q = searchQuery.toLowerCase();
          const match = a.company.toLowerCase().includes(q) || a.role.toLowerCase().includes(q) || a.category.toLowerCase().includes(q);
          if (!match) return false;
        }
        const isDead = ['Rejected', 'Declined', 'No Answer'].includes(a.status);
        const hasActiveRound = a.interviewRounds?.some(r => r.status === 'Scheduled' || r.status === 'Pending');
        
        if (hasActiveRound) return true;
        return !isDead;
      })
      .sort((a, b) => {
        const statusPriority: Record<string, number> = { 'Offer': 0, 'Final Round': 1, 'Tech Interview': 2, 'HR Call': 3, 'Interview': 4, 'Applied': 5 };
        const scoreA = statusPriority[a.status] ?? 99;
        const scoreB = statusPriority[b.status] ?? 99;
        if (scoreA !== scoreB) return scoreA - scoreB;
        return new Date(b.lastUpdated).getTime() - new Date(a.lastUpdated).getTime();
      });
  }, [applications, searchQuery]);

  const handleAction = async (action: 'prep' | 'email' | 'details', app: Application, type?: 'negotiation' | 'follow-up' | 'feedback_request') => {
    if (action === 'prep') {
      setChatModalApp(app);
    } else if (action === 'email' && type) {
      const draft = await generateEmailDraft(type, app.company, app.role);
      setEmailModal({ isOpen: true, text: draft });
    } else {
      setSelectedApp(app);
    }
  };

  return (
    <div className="space-y-8 animate-fadeIn relative">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center">
        <div><h2 className="text-2xl font-bold text-slate-800">Strategy Dashboard</h2><p className="text-slate-500">Live analytics and application tracking.</p></div>
        <MotivationBanner />
      </div>
      
      {/* AnalyticsPanel Removed - Moved to dedicated Analytics Page */}

      <div className="bg-white/70 backdrop-blur-md p-3 rounded-xl border border-slate-200 shadow-sm flex items-center sticky top-0 z-20">
        <Search className="w-5 h-5 text-slate-400 ml-2" />
        <input className="w-full bg-transparent p-2 outline-none text-slate-700 placeholder-slate-400 font-medium" placeholder="Filter by Company, Role, or Category..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
      </div>

      <div className="w-full">
        <DynamicSankey apps={applications} />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
        <div className="h-[600px] flex flex-col">
           <PipelineProgress apps={applications} onSelect={setSelectedApp} filterQuery={searchQuery} />
        </div>
        <div className="h-[600px] flex flex-col">
           <ActionCenter apps={activeApps} onAction={handleAction} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8">
        <ApplicationLogger />
      </div>

      {selectedApp && <ApplicationDetailModal app={selectedApp} onClose={() => setSelectedApp(null)} />}
      {chatModalApp && <InterviewChatModal app={chatModalApp} onClose={() => setChatModalApp(null)} stageOverride={chatModalApp.interviewRounds?.find(r => r.status === 'Scheduled')?.title} />}
      {emailModal.isOpen && <EmailModal text={emailModal.text} onClose={() => setEmailModal({ ...emailModal, isOpen: false })} />}
    </div>
  );
};