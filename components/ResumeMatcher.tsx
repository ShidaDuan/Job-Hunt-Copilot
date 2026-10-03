import React from 'react';
const { useState, useRef } = React;
import { 
  analyzeResumeWithJD, 
  tailorResumeSource, 
  extractTextFromPDF, 
  tailorResumeToJD, 
  refineExistingResume,
  Modification 
} from '../services/geminiService';
import { AnalysisResult, TailoredProject, TargetedJob } from '../types';
import { useJobContext } from '../contexts/JobContext';
import { 
  Upload, FileText, Plus, Save, Download, RefreshCw, 
  Sparkles, Trash2, ChevronRight, Edit3, CheckCircle, AlertCircle, Loader2,
  Code, FileCode, Copy, PenTool, Lightbulb, Zap, Rocket, FolderOpen, ChevronDown, ChevronUp, FileType
} from 'lucide-react';

export const ResumeMatcher: React.FC = () => {
  const { setMasterResumeText } = useJobContext();
  const [activeMode, setActiveMode] = useState<'quick' | 'workspace'>('quick');

  // ==================== QUICK MODE STATE ====================
  const [quickTab, setQuickTab] = useState<'pdf' | 'source'>('pdf');
  
  // PDF Scanner State
  const [quickFile, setQuickFile] = useState<File | null>(null);
  const [quickJD, setQuickJD] = useState('');
  const [quickResult, setQuickResult] = useState<AnalysisResult | null>(null);
  const [isQuickFallback, setIsQuickFallback] = useState(false);
  
  // Source Tailor State
  const [sourceCode, setSourceCode] = useState('');
  const [tailoredCode, setTailoredCode] = useState('');
  const [tailoredModifications, setTailoredModifications] = useState<Modification[]>([]);
  const [projectMasterList, setProjectMasterList] = useState(''); 
  const [expandProjects, setExpandProjects] = useState(false);

  // Quick Mode UI State
  const [quickLoading, setQuickLoading] = useState(false);
  const [quickError, setQuickError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // ==================== WORKSPACE MODE STATE ====================
  const [masterResumeContent, setMasterResumeContent] = useState<string>('');
  const [isProcessingMaster, setIsProcessingMaster] = useState(false);
  const [targetedJobs, setTargetedJobs] = useState<TargetedJob[]>([]);
  
  // New Job Input
  const [newJobCompany, setNewJobCompany] = useState('');
  const [newJobRole, setNewJobRole] = useState('');
  const [newJobJD, setNewJobJD] = useState('');

  // Workspace UI State
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [workspaceLoadingAction, setWorkspaceLoadingAction] = useState<string | null>(null);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);
  
  const masterFileInputRef = useRef<HTMLInputElement>(null);
  const jobFileInputRef = useRef<HTMLInputElement>(null);

  // ==================== QUICK MODE HANDLERS ====================
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setQuickFile(e.target.files[0]);
      setQuickError(null);
    }
  };

  const handleAnalyzePDF = async () => {
    if (!quickFile || !quickJD) {
      setQuickError("Please upload a resume and paste a job description.");
      return;
    }
    setQuickLoading(true);
    setQuickError(null);
    setQuickResult(null);
    try {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64String = (reader.result as string).split(',')[1];
        try {
          const { data, isFallback } = await analyzeResumeWithJD(base64String, quickFile.type, quickJD, projectMasterList);
          setQuickResult(data);
          setIsQuickFallback(isFallback);
        } catch (err) {
          setQuickError("Failed to analyze. Please try again.");
        } finally {
          setQuickLoading(false);
        }
      };
      reader.readAsDataURL(quickFile);
    } catch (err) {
      setQuickError("Error reading file.");
      setQuickLoading(false);
    }
  };

  const handleTailorSource = async () => {
    if (!sourceCode || !quickJD) {
      setQuickError("Please paste your Resume Source Code and the Job Description.");
      return;
    }
    setQuickLoading(true);
    setQuickError(null);
    setTailoredCode('');
    setTailoredModifications([]);
    try {
      const { sourceCode: tailored, modifications } = await tailorResumeSource(sourceCode, quickJD, projectMasterList);
      setTailoredCode(tailored);
      setTailoredModifications(modifications);
    } catch (err) {
      setQuickError("Failed to tailor source code.");
    } finally {
      setQuickLoading(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  // ==================== WORKSPACE MODE HANDLERS ====================
  const handleMasterUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsProcessingMaster(true);
    setWorkspaceError(null);
    try {
      let text = '';
      if (file.type === 'application/pdf') {
        const reader = new FileReader();
        reader.onloadend = async () => {
          const base64String = (reader.result as string).split(',')[1];
          try {
            text = await extractTextFromPDF(base64String);
            setMasterResumeContent(text);
            setMasterResumeText(text); // SYNC TO GLOBAL CONTEXT
          } catch (err) {
            setWorkspaceError("Failed to extract text from PDF.");
          } finally {
            setIsProcessingMaster(false);
          }
        };
        reader.readAsDataURL(file);
      } else {
        text = await file.text();
        setMasterResumeContent(text);
        setMasterResumeText(text); // SYNC TO GLOBAL CONTEXT
        setIsProcessingMaster(false);
      }
    } catch (err) {
      setWorkspaceError("Error reading file.");
      setIsProcessingMaster(false);
    }
  };

  const handleAddTargetJob = () => {
    if (!newJobCompany || !newJobRole) return;
    const newJob: TargetedJob = {
      id: crypto.randomUUID(),
      company: newJobCompany,
      role: newJobRole,
      jdText: newJobJD,
      currentResumeContent: masterResumeContent,
      lastModified: new Date().toISOString()
    };
    setTargetedJobs(prev => [newJob, ...prev]);
    setNewJobCompany('');
    setNewJobRole('');
    setNewJobJD('');
    setActiveJobId(newJob.id);
  };

  const handleTailorWorkspace = async (job: TargetedJob) => {
    setWorkspaceLoadingAction(`tailor-${job.id}`);
    try {
      const tailored = await tailorResumeToJD(masterResumeContent || job.currentResumeContent, job.jdText);
      updateJobContent(job.id, tailored);
    } catch (err) {
      setWorkspaceError("Tailoring failed.");
    } finally {
      setWorkspaceLoadingAction(null);
    }
  };

  const handleRefineWorkspace = async (job: TargetedJob) => {
    setWorkspaceLoadingAction(`refine-${job.id}`);
    try {
      const refined = await refineExistingResume(job.currentResumeContent, job.jdText);
      updateJobContent(job.id, refined);
    } catch (err) {
      setWorkspaceError("Refining failed.");
    } finally {
      setWorkspaceLoadingAction(null);
    }
  };

  const handleJobFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, jobId: string) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setWorkspaceLoadingAction(`upload-${jobId}`);
    try {
      if (file.type === 'application/pdf') {
        const reader = new FileReader();
        reader.onloadend = async () => {
          const base64String = (reader.result as string).split(',')[1];
          try {
            const text = await extractTextFromPDF(base64String);
            updateJobContent(jobId, text);
          } catch(err) { setWorkspaceError("Failed to extract."); }
          finally { setWorkspaceLoadingAction(null); }
        };
        reader.readAsDataURL(file);
      } else {
        const text = await file.text();
        updateJobContent(jobId, text);
        setWorkspaceLoadingAction(null);
      }
    } catch (err) {
      setWorkspaceError("Error reading file.");
      setWorkspaceLoadingAction(null);
    }
  };

  const updateJobContent = (id: string, content: string) => {
    setTargetedJobs(prev => prev.map(j => j.id === id ? { ...j, currentResumeContent: content, lastModified: new Date().toISOString() } : j));
  };

  const deleteJob = (id: string) => {
    setTargetedJobs(prev => prev.filter(j => j.id !== id));
    if (activeJobId === id) setActiveJobId(null);
  };

  const downloadResume = (job: TargetedJob) => {
    // REGEX CLEANUP: Ensure strict LaTeX compatibility before download
    let cleanTex = job.currentResumeContent
      .replace(/\*\*(.*?)\*\*/g, "\\textbf{$1}") // Convert markdown bold to LaTeX bold
      .replace(/_(.*?)_/g, "\\textit{$1}");     // Convert underscores to italics

    const element = document.createElement("a");
    const file = new Blob([cleanTex], {type: 'application/x-tex'}); // MIME type for TeX
    element.href = URL.createObjectURL(file);
    element.download = `Resume_${job.company.replace(/\s+/g, '_')}_${job.role.replace(/\s+/g, '_')}.tex`; // Save as .tex
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-fadeIn h-[calc(100vh-100px)] flex flex-col">
      
      {/* Top Navigation */}
      <div className="flex justify-center space-x-4 bg-white p-2 rounded-xl shadow-sm border border-slate-200 shrink-0">
        <button
          onClick={() => setActiveMode('quick')}
          className={`flex items-center px-6 py-2 rounded-lg font-bold transition-all ${
            activeMode === 'quick' 
              ? 'bg-blue-600 text-white shadow-md' 
              : 'text-slate-500 hover:bg-slate-50'
          }`}
        >
          <Zap className="w-5 h-5 mr-2" />
          Quick Scan
        </button>
        <button
          onClick={() => setActiveMode('workspace')}
          className={`flex items-center px-6 py-2 rounded-lg font-bold transition-all ${
            activeMode === 'workspace' 
              ? 'bg-indigo-600 text-white shadow-md' 
              : 'text-slate-500 hover:bg-slate-50'
          }`}
        >
          <Rocket className="w-5 h-5 mr-2" />
          Version Workspace
        </button>
      </div>

      {/* ==================== QUICK SCAN MODE ==================== */}
      {activeMode === 'quick' && (
        <div className="flex-1 overflow-y-auto">
          <div className="max-w-6xl mx-auto space-y-8">
             {/* Sub-Tabs for PDF vs Source */}
             <div className="flex justify-center mb-6">
                <div className="bg-slate-100 p-1 rounded-lg flex items-center">
                  <button
                    onClick={() => { setQuickTab('pdf'); setQuickError(null); }}
                    className={`px-4 py-2 text-sm font-semibold rounded-md flex items-center transition-all ${quickTab === 'pdf' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500'}`}
                  >
                    <FileText className="w-4 h-4 mr-2" /> PDF Analysis
                  </button>
                  <button
                    onClick={() => { setQuickTab('source'); setQuickError(null); }}
                    className={`px-4 py-2 text-sm font-semibold rounded-md flex items-center transition-all ${quickTab === 'source' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500'}`}
                  >
                    <Code className="w-4 h-4 mr-2" /> Source Tailor
                  </button>
                </div>
             </div>

             <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
               {/* LEFT: Inputs */}
               <div className="space-y-6">
                 {/* PDF Upload */}
                 {quickTab === 'pdf' ? (
                   <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                     <label className="block text-sm font-medium text-slate-700 mb-2">1. Upload Resume (PDF)</label>
                     <div 
                       onClick={() => fileInputRef.current?.click()}
                       className="border-2 border-dashed border-slate-300 rounded-lg p-8 text-center cursor-pointer hover:border-blue-400 transition-all"
                     >
                       <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="application/pdf" className="hidden" />
                       {quickFile ? (
                         <div className="text-green-600 flex flex-col items-center">
                           <FileText className="w-10 h-10 mb-2" />
                           <span className="font-semibold">{quickFile.name}</span>
                         </div>
                       ) : (
                         <div className="text-slate-400 flex flex-col items-center">
                           <Upload className="w-10 h-10 mb-2" />
                           <span>Click to upload PDF</span>
                         </div>
                       )}
                     </div>
                   </div>
                 ) : (
                   <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                     <label className="block text-sm font-medium text-slate-700 mb-2">1. Paste Resume Source (LaTeX/Text)</label>
                     <textarea 
                       value={sourceCode}
                       onChange={e => setSourceCode(e.target.value)}
                       className="w-full h-48 p-4 bg-slate-50 border border-slate-300 rounded-lg font-mono text-xs focus:ring-2 focus:ring-indigo-500 outline-none resize-none"
                       placeholder="\documentclass{article}..."
                     />
                   </div>
                 )}

                 {/* JD Input */}
                 <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                   <label className="block text-sm font-medium text-slate-700 mb-2">2. Paste Job Description</label>
                   <textarea 
                     value={quickJD}
                     onChange={e => setQuickJD(e.target.value)}
                     className="w-full h-32 p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm"
                     placeholder="Paste JD here..."
                   />
                 </div>

                 {/* Project Bank */}
                 <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
                   <button 
                     onClick={() => setExpandProjects(!expandProjects)}
                     className="w-full px-6 py-4 flex items-center justify-between text-slate-800 font-medium hover:bg-slate-50"
                   >
                     <div className="flex items-center"><FolderOpen className="w-5 h-5 mr-2 text-indigo-500"/> Project Master List (Optional)</div>
                     {expandProjects ? <ChevronUp className="w-4 h-4"/> : <ChevronDown className="w-4 h-4"/>}
                   </button>
                   {expandProjects && (
                     <div className="p-6 border-t border-slate-200">
                       <textarea 
                         value={projectMasterList}
                         onChange={e => setProjectMasterList(e.target.value)}
                         className="w-full h-32 p-3 bg-slate-50 border border-slate-300 rounded-lg text-sm"
                         placeholder="Paste all your past projects here..."
                       />
                     </div>
                   )}
                 </div>

                 <button
                   onClick={quickTab === 'pdf' ? handleAnalyzePDF : handleTailorSource}
                   disabled={quickLoading}
                   className={`w-full py-3 rounded-lg font-bold text-white shadow-md flex justify-center items-center disabled:opacity-50 ${quickTab === 'pdf' ? 'bg-blue-600 hover:bg-blue-700' : 'bg-indigo-600 hover:bg-indigo-700'}`}
                 >
                   {quickLoading ? <Loader2 className="animate-spin mr-2"/> : (quickTab === 'pdf' ? "Analyze Match" : "Tailor Source Code")}
                 </button>
                 
                 {quickError && (
                   <div className="bg-red-50 text-red-600 p-4 rounded-lg flex items-center text-sm">
                     <AlertCircle className="w-5 h-5 mr-2" /> {quickError}
                   </div>
                 )}
               </div>

               {/* RIGHT: Results */}
               <div className="space-y-6">
                 <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 min-h-[400px] flex flex-col">
                   <h3 className="text-lg font-semibold text-slate-800 mb-4 flex items-center">
                     {quickTab === 'pdf' ? <CheckCircle className="w-5 h-5 mr-2 text-blue-500" /> : <PenTool className="w-5 h-5 mr-2 text-indigo-500" />}
                     {quickTab === 'pdf' ? 'Analysis Results' : 'Tailored Code'}
                   </h3>
                   
                   {/* PDF RESULTS */}
                   {quickTab === 'pdf' && quickResult ? (
                     <div className="space-y-6">
                       <div className="text-center py-6 bg-slate-50 rounded-lg">
                         <div className="text-xs font-bold text-slate-500 uppercase">Match Score</div>
                         <div className="text-5xl font-black text-blue-600 mt-2">{quickResult.score}/100</div>
                       </div>
                       <div>
                         <h4 className="font-semibold text-slate-700 mb-2">Top Improvements</h4>
                         <ul className="space-y-2">
                           {quickResult.improvements?.map((imp: string, i: number) => (
                             <li key={i} className="bg-yellow-50 p-3 rounded border border-yellow-100 text-sm text-slate-700 flex items-start">
                               <span className="bg-yellow-400 text-yellow-900 rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold mr-2 mt-0.5 shrink-0">{i+1}</span>
                               {imp}
                             </li>
                           ))}
                         </ul>
                       </div>
                       {quickResult.tailored_projects && (
                         <div className="mt-4">
                           <h4 className="font-semibold text-slate-700 mb-2">Tailored Content Suggestions</h4>
                           {quickResult.tailored_projects.map((p: TailoredProject, i: number) => (
                             <div key={i} className="bg-blue-50 p-3 rounded border border-blue-100 mb-2">
                               <div className="font-bold text-sm text-blue-900">{p.title}</div>
                               <ul className="list-disc list-inside text-xs text-blue-800 mt-1">
                                 {p.bullet_points.map((bp: string, j: number) => <li key={j}>{bp}</li>)}
                               </ul>
                             </div>
                           ))}
                         </div>
                       )}
                     </div>
                   ) : quickTab === 'pdf' ? (
                     <div className="flex-1 flex flex-col items-center justify-center text-slate-400">
                       <FileText className="w-16 h-16 mb-4 opacity-20" />
                       <p>Results will appear here.</p>
                     </div>
                   ) : null}

                   {/* SOURCE RESULTS */}
                   {quickTab === 'source' && tailoredCode ? (
                     <div className="flex flex-col h-full">
                       {tailoredModifications.length > 0 && (
                         <div className="mb-4 bg-indigo-50 p-4 rounded-lg border border-indigo-100 max-h-40 overflow-y-auto">
                           <h4 className="text-xs font-bold text-indigo-800 uppercase mb-2 flex items-center"><Lightbulb className="w-3 h-3 mr-1"/> Strategy Log</h4>
                           <div className="space-y-2">
                             {tailoredModifications.map((mod, i) => (
                               <div key={i} className="text-xs bg-white p-2 rounded shadow-sm border border-indigo-50">
                                 <span className="font-semibold text-indigo-600">{mod.type}: {mod.item}</span>
                                 <p className="text-slate-600 mt-1">{mod.reason}</p>
                               </div>
                             ))}
                           </div>
                         </div>
                       )}
                       <div className="flex justify-end mb-2">
                         <button onClick={() => copyToClipboard(tailoredCode)} className="text-xs flex items-center text-indigo-600 hover:text-indigo-800 font-medium">
                           <Copy className="w-3 h-3 mr-1"/> Copy Code
                         </button>
                       </div>
                       <textarea readOnly value={tailoredCode} className="flex-1 w-full bg-slate-900 text-slate-300 p-4 rounded-lg font-mono text-xs overflow-auto min-h-[300px]" />
                     </div>
                   ) : quickTab === 'source' ? (
                     <div className="flex-1 flex flex-col items-center justify-center text-slate-400">
                       <Code className="w-16 h-16 mb-4 opacity-20" />
                       <p>Paste source to generate tailored code.</p>
                     </div>
                   ) : null}
                 </div>
               </div>
             </div>
          </div>
        </div>
      )}

      {/* ==================== WORKSPACE MODE ==================== */}
      {activeMode === 'workspace' && (
        <div className="flex-1 flex gap-6 overflow-hidden">
          {/* LEFT COLUMN */}
          <div className="w-1/3 flex flex-col gap-6 h-full overflow-y-auto pr-2 pb-10">
            {/* Master CV */}
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm shrink-0">
              <h3 className="text-lg font-bold text-slate-800 flex items-center mb-4">
                <FileText className="w-5 h-5 mr-2 text-indigo-600" /> Master General CV
              </h3>
              
              {!masterResumeContent ? (
                <div onClick={() => masterFileInputRef.current?.click()} className="border-2 border-dashed border-slate-300 rounded-lg p-8 text-center cursor-pointer hover:bg-slate-50 transition-all">
                  <input type="file" ref={masterFileInputRef} onChange={handleMasterUpload} accept=".pdf,.txt,.md,.tex" className="hidden" />
                  {isProcessingMaster ? <Loader2 className="w-8 h-8 animate-spin text-indigo-500 mx-auto" /> : (
                    <>
                      <Upload className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                      <span className="text-sm text-slate-500">Upload PDF/Text/LaTeX</span>
                    </>
                  )}
                </div>
              ) : (
                <div className="flex flex-col">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-xs text-green-600 font-medium flex items-center"><CheckCircle className="w-3 h-3 mr-1"/> Loaded</span>
                    <button onClick={() => setMasterResumeContent('')} className="text-xs text-slate-400 hover:text-red-500">Clear</button>
                  </div>
                  <textarea value={masterResumeContent} onChange={e => setMasterResumeContent(e.target.value)} className="w-full h-32 p-3 bg-slate-50 border border-slate-200 rounded text-xs font-mono resize-none focus:ring-1 focus:ring-indigo-500 outline-none" />
                </div>
              )}
              <p className="text-xs text-slate-400 mt-2 italic">
                Tip: Paste your Master LaTeX source code directly into the box or upload a PDF to have Gemini convert it to LaTeX for you.
              </p>
            </div>

            {/* Add Job */}
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm shrink-0">
              <h3 className="text-lg font-bold text-slate-800 flex items-center mb-4"><Plus className="w-5 h-5 mr-2 text-blue-600"/> New Target Job</h3>
              <div className="space-y-3">
                <input className="w-full p-2 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-blue-500 outline-none" placeholder="Company" value={newJobCompany} onChange={e => setNewJobCompany(e.target.value)} />
                <input className="w-full p-2 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-blue-500 outline-none" placeholder="Role" value={newJobRole} onChange={e => setNewJobRole(e.target.value)} />
                <textarea className="w-full h-24 p-2 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-blue-500 outline-none resize-none" placeholder="Paste JD..." value={newJobJD} onChange={e => setNewJobJD(e.target.value)} />
                <button onClick={handleAddTargetJob} disabled={!newJobCompany || !newJobRole} className="w-full bg-slate-900 text-white py-2 rounded-lg font-medium hover:bg-slate-800 disabled:opacity-50 transition-colors">Create Job Card</button>
              </div>
            </div>

            {/* List */}
            <div className="space-y-2">
              {targetedJobs.map(job => (
                <div key={job.id} onClick={() => setActiveJobId(job.id)} className={`p-3 rounded-lg border cursor-pointer transition-all flex justify-between items-center ${activeJobId === job.id ? 'bg-blue-50 border-blue-200 shadow-sm' : 'bg-white border-slate-200 hover:border-blue-300'}`}>
                  <div><div className="font-semibold text-sm text-slate-800">{job.company}</div><div className="text-xs text-slate-500">{job.role}</div></div>
                  <ChevronRight className={`w-4 h-4 ${activeJobId === job.id ? 'text-blue-500' : 'text-slate-300'}`} />
                </div>
              ))}
            </div>
          </div>

          {/* RIGHT COLUMN */}
          <div className="w-2/3 bg-slate-100 rounded-xl border border-slate-200 p-6 overflow-y-auto h-full relative">
            {targetedJobs.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-400">
                <Sparkles className="w-16 h-16 mb-4 opacity-20" />
                <p className="text-lg font-medium">Workspace Empty</p>
                <p className="text-sm">Add a target job on the left to start.</p>
              </div>
            ) : (
              targetedJobs.map(job => (
                <div key={job.id} className={`${activeJobId === job.id ? 'block' : 'hidden'} h-full flex flex-col`}>
                  <div className="bg-white p-4 rounded-t-xl border-b border-slate-100 flex justify-between items-center">
                    <div><h2 className="text-xl font-bold text-slate-800">{job.company} - {job.role}</h2><p className="text-xs text-slate-400">Last modified: {new Date(job.lastModified).toLocaleTimeString()}</p></div>
                    <button onClick={() => deleteJob(job.id)} className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded transition-colors"><Trash2 className="w-5 h-5"/></button>
                  </div>
                  <div className="bg-white p-2 border-b border-slate-200 flex gap-2 flex-wrap">
                    <button onClick={() => handleTailorWorkspace(job)} disabled={workspaceLoadingAction === `tailor-${job.id}`} className="flex items-center px-3 py-1.5 bg-indigo-50 text-indigo-700 rounded hover:bg-indigo-100 text-xs font-semibold border border-indigo-200 transition-colors disabled:opacity-50">
                      {workspaceLoadingAction === `tailor-${job.id}` ? <Loader2 className="w-3 h-3 animate-spin mr-1.5" /> : <Sparkles className="w-3 h-3 mr-1.5" />} Generate Draft
                    </button>
                    <button onClick={() => handleRefineWorkspace(job)} disabled={workspaceLoadingAction === `refine-${job.id}`} className="flex items-center px-3 py-1.5 bg-slate-50 text-slate-700 rounded hover:bg-slate-100 text-xs font-semibold border border-slate-200 transition-colors disabled:opacity-50">
                      {workspaceLoadingAction === `refine-${job.id}` ? <Loader2 className="w-3 h-3 animate-spin mr-1.5" /> : <RefreshCw className="w-3 h-3 mr-1.5" />} Re-optimize
                    </button>
                    <div className="w-px h-6 bg-slate-200 mx-1"></div>
                    <button onClick={() => jobFileInputRef.current?.click()} disabled={!!workspaceLoadingAction} className="flex items-center px-3 py-1.5 bg-white text-slate-600 rounded hover:bg-slate-50 text-xs font-medium border border-slate-200 transition-colors">
                      {workspaceLoadingAction === `upload-${job.id}` ? <Loader2 className="w-3 h-3 animate-spin mr-1.5" /> : <Upload className="w-3 h-3 mr-1.5" />} Upload Version
                    </button>
                    <input type="file" ref={jobFileInputRef} className="hidden" accept=".pdf,.txt" onChange={(e) => handleJobFileUpload(e, job.id)} />
                    <button onClick={() => downloadResume(job)} className="flex items-center px-3 py-1.5 bg-white text-slate-600 rounded hover:bg-slate-50 text-xs font-medium border border-slate-200 transition-colors ml-auto"><Download className="w-3 h-3 mr-1.5"/> Download .tex</button>
                  </div>
                  <div className="flex-1 bg-white p-0 rounded-b-xl border border-t-0 border-slate-200 relative flex flex-col">
                    <div className="bg-slate-50 px-4 py-2 border-b border-slate-100 text-xs font-mono text-slate-500 uppercase tracking-wider flex items-center">
                      <FileType className="w-3 h-3 mr-1" /> LaTeX Source Editor
                    </div>
                    <textarea value={job.currentResumeContent} onChange={(e) => updateJobContent(job.id, e.target.value)} className="w-full h-full p-6 font-mono text-sm text-slate-700 resize-none outline-none" placeholder="LaTeX source will appear here..." />
                    <div className="absolute bottom-4 right-4 group">
                      <div className="bg-slate-800 text-white p-2 rounded-full shadow-lg cursor-help"><FileText className="w-5 h-5" /></div>
                      <div className="absolute bottom-full right-0 mb-2 w-80 bg-white p-4 rounded-lg shadow-xl border border-slate-200 text-xs text-slate-600 hidden group-hover:block max-h-60 overflow-y-auto z-10"><h4 className="font-bold mb-2 text-slate-800">Job Description</h4>{job.jdText}</div>
                    </div>
                  </div>
                  {workspaceError && (
                    <div className="absolute bottom-4 left-4 right-4 bg-red-50 border border-red-200 text-red-600 p-3 rounded-lg flex items-center shadow-lg animate-in slide-in-from-bottom-2">
                      <AlertCircle className="w-4 h-4 mr-2" /> {workspaceError}
                      <button onClick={() => setWorkspaceError(null)} className="ml-auto text-xs font-bold hover:underline">Dismiss</button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};