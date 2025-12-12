import React, { useState, useMemo } from 'react';
import { Application, InterviewRound, ApplicationStatus } from '../types';
import { useJobContext } from '../contexts/JobContext';
import { X, FileText, Briefcase, Calendar, Award, Map, Settings, Trash2, Plus, ChevronDown, ChevronRight, CheckCircle, Clock, Circle, Lightbulb } from 'lucide-react';

interface ApplicationDetailModalProps {
  app: Application;
  onClose: () => void;
}

export const ApplicationDetailModal: React.FC<ApplicationDetailModalProps> = ({ app, onClose }) => {
  const { applications, updateRound, addRound, deleteRound, updateStatus } = useJobContext();
  const [activeTab, setActiveTab] = useState<'overview' | 'roadmap'>('overview');
  const [expandedRoundId, setExpandedRoundId] = useState<string | null>(null);

  // Use live data from context to ensure UI updates on state changes
  const liveApp = useMemo(() => applications.find(a => a.id === app.id) || app, [applications, app]);

  const toggleRound = (id: string) => {
    setExpandedRoundId(expandedRoundId === id ? null : id);
  };

  const getProgress = () => {
    if (!liveApp.interviewRounds || liveApp.interviewRounds.length === 0) return 0;
    const completed = liveApp.interviewRounds.filter(r => r.status === 'Completed').length;
    return Math.round((completed / liveApp.interviewRounds.length) * 100);
  };

  const handleRoundUpdate = (roundId: string, updates: Partial<InterviewRound>) => {
    updateRound(liveApp.id, roundId, updates);

    // AUTO-PROMOTION LOGIC
    if (updates.status === 'Scheduled' || updates.status === 'Completed') {
      const currentStatus = liveApp.status;
      const isInactive = ['No Answer', 'Rejected', 'Applied', 'Declined'].includes(currentStatus);
      
      if (isInactive) {
        // Infer new status based on round index if possible, otherwise default to 'Interview'
        const roundIndex = liveApp.interviewRounds.findIndex(r => r.id === roundId);
        let newStatus: ApplicationStatus = 'Interview';

        if (roundIndex === 0) newStatus = 'HR Call';
        else if (roundIndex === 1) newStatus = 'Tech Interview';
        else if (roundIndex >= 2) newStatus = 'Final Round';
        
        // Only update if we are "upgrading" the status to active
        updateStatus(liveApp.id, newStatus);
      }
    }
  };

  const completedCount = liveApp.interviewRounds?.filter(r => r.status === 'Completed').length || 0;
  const totalCount = liveApp.interviewRounds?.length || 0;

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white w-full max-w-5xl h-[85vh] rounded-2xl shadow-2xl overflow-hidden flex flex-col">
        
        {/* Header */}
        <div className="bg-slate-900 text-white p-6 shrink-0">
          <div className="flex justify-between items-start mb-4">
            <div>
              <div className="flex items-center gap-3 mb-1">
                <h2 className="text-2xl font-bold">{liveApp.role}</h2>
                <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                  liveApp.status === 'Offer' ? 'bg-green-500' : 
                  liveApp.status === 'Rejected' ? 'bg-red-500' : 'bg-blue-500'
                }`}>
                  {liveApp.status}
                </span>
              </div>
              <div className="flex items-center text-slate-400 text-sm gap-4">
                <span className="flex items-center"><Briefcase className="w-4 h-4 mr-1.5"/> {liveApp.company}</span>
                <span className="flex items-center"><Calendar className="w-4 h-4 mr-1.5"/> Applied: {liveApp.dateApplied}</span>
                <span className="flex items-center"><Award className="w-4 h-4 mr-1.5"/> Fit Score: {liveApp.fitScore}/100</span>
              </div>
            </div>
            <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-colors">
              <X className="w-6 h-6" />
            </button>
          </div>

          {/* Tabs */}
          <div className="flex gap-4 border-b border-slate-700">
            <button 
              onClick={() => setActiveTab('overview')}
              className={`pb-2 px-1 text-sm font-medium transition-colors ${activeTab === 'overview' ? 'text-white border-b-2 border-white' : 'text-slate-400 hover:text-slate-200'}`}
            >
              Overview & Analysis
            </button>
            <button 
              onClick={() => setActiveTab('roadmap')}
              className={`pb-2 px-1 text-sm font-medium transition-colors ${activeTab === 'roadmap' ? 'text-white border-b-2 border-white' : 'text-slate-400 hover:text-slate-200'}`}
            >
              🗺️ Interview Roadmap
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="flex flex-1 overflow-hidden bg-slate-50">
          
          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="flex w-full h-full">
              {/* Left: Job Description */}
              <div className="w-1/2 p-6 border-r border-slate-200 overflow-y-auto bg-white">
                <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-4 flex items-center">
                  <Briefcase className="w-4 h-4 mr-2" /> Job Description
                </h3>
                <div className="prose prose-sm prose-slate max-w-none text-slate-700 whitespace-pre-wrap font-mono text-xs leading-relaxed">
                  {liveApp.jdText || "No Job Description provided."}
                </div>
              </div>

              {/* Right: Submitted CV/Resume Content */}
              <div className="w-1/2 p-6 overflow-y-auto bg-slate-50">
                <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-4 flex items-center">
                  <FileText className="w-4 h-4 mr-2" /> Submitted CV Context
                </h3>
                <div className="prose prose-sm prose-slate max-w-none text-slate-700 whitespace-pre-wrap font-mono text-xs leading-relaxed">
                  {liveApp.cvText || liveApp.notes || "No specific CV content tracked for this application."}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: INTERVIEW ROADMAP */}
          {activeTab === 'roadmap' && (
            <div className="w-full h-full flex flex-col p-6 overflow-hidden">
              
              {/* Roadmap Header/Config */}
              <div className="flex justify-between items-center mb-6 shrink-0 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                <div>
                  <h3 className="text-lg font-bold text-slate-800 flex items-center">
                    <Map className="w-5 h-5 mr-2 text-indigo-600" /> Interview Process
                  </h3>
                  <div className="flex items-center mt-1 gap-3">
                    <div className="w-32 h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-green-500" style={{ width: `${getProgress()}%` }} />
                    </div>
                    <span className="text-xs text-slate-500 font-medium">
                      Progress: {completedCount}/{totalCount} Rounds Completed
                    </span>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button 
                    onClick={() => addRound(liveApp.id)}
                    className="flex items-center px-3 py-1.5 bg-indigo-50 text-indigo-600 rounded-lg text-xs font-semibold hover:bg-indigo-100 transition-colors border border-indigo-200"
                  >
                    <Plus className="w-3 h-3 mr-1.5" /> Add Round
                  </button>
                </div>
              </div>

              {/* Rounds List */}
              <div className="flex-1 overflow-y-auto space-y-3 custom-scrollbar pr-2">
                {(!liveApp.interviewRounds || liveApp.interviewRounds.length === 0) ? (
                  <div className="text-center py-12 text-slate-400">
                    <p>No rounds configured.</p>
                    <button onClick={() => addRound(liveApp.id)} className="mt-2 text-indigo-500 underline text-sm">Add First Round</button>
                  </div>
                ) : (
                  liveApp.interviewRounds.map((round, idx) => (
                    <div key={round.id} className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden transition-all">
                      {/* Round Header */}
                      <div 
                        onClick={() => toggleRound(round.id)}
                        className={`p-4 flex items-center justify-between cursor-pointer hover:bg-slate-50 ${expandedRoundId === round.id ? 'bg-slate-50 border-b border-slate-100' : ''}`}
                      >
                        <div className="flex items-center gap-3">
                          <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                            round.status === 'Completed' ? 'bg-green-100 text-green-700' :
                            round.status === 'Scheduled' ? 'bg-blue-100 text-blue-700' :
                            'bg-slate-100 text-slate-500'
                          }`}>
                            {idx + 1}
                          </div>
                          <div>
                            <div className="font-semibold text-sm text-slate-800">{round.title || `Round ${idx + 1}`}</div>
                            <div className="text-xs text-slate-400 flex items-center mt-0.5">
                              {round.date ? (
                                <><Calendar className="w-3 h-3 mr-1"/> {round.date}</>
                              ) : (
                                <span className="italic">No date set</span>
                              )}
                              <span className="mx-2">•</span>
                              <span className={`${
                                round.status === 'Completed' ? 'text-green-600' :
                                round.status === 'Scheduled' ? 'text-blue-600' :
                                'text-slate-400'
                              }`}>{round.status}</span>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {expandedRoundId === round.id ? <ChevronDown className="w-4 h-4 text-slate-400"/> : <ChevronRight className="w-4 h-4 text-slate-400"/>}
                        </div>
                      </div>

                      {/* Expanded Details */}
                      {expandedRoundId === round.id && (
                        <div className="p-4 bg-slate-50/50 space-y-4 animate-fadeIn">
                          {/* Config Row */}
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div>
                              <label className="block text-xs font-semibold text-slate-500 mb-1">Round Title</label>
                              <input 
                                value={round.title}
                                onChange={(e) => handleRoundUpdate(round.id, { title: e.target.value })}
                                className="w-full p-2 text-sm border border-slate-300 rounded focus:ring-2 focus:ring-indigo-500 outline-none"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-slate-500 mb-1">Date</label>
                              <input 
                                type="date"
                                value={round.date}
                                onChange={(e) => handleRoundUpdate(round.id, { date: e.target.value })}
                                className="w-full p-2 text-sm border border-slate-300 rounded focus:ring-2 focus:ring-indigo-500 outline-none"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-slate-500 mb-1">Status</label>
                              <select 
                                value={round.status}
                                onChange={(e) => handleRoundUpdate(round.id, { status: e.target.value as any })}
                                className="w-full p-2 text-sm border border-slate-300 rounded focus:ring-2 focus:ring-indigo-500 outline-none bg-white"
                              >
                                <option value="Pending">Pending</option>
                                <option value="Scheduled">Scheduled</option>
                                <option value="Completed">Completed</option>
                                <option value="Skipped">Skipped</option>
                              </select>
                            </div>
                          </div>

                          {/* Notes Row */}
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                              <label className="block text-xs font-semibold text-indigo-600 mb-1 flex items-center">
                                <FileText className="w-3 h-3 mr-1" /> 📝 Prep Notes
                              </label>
                              <textarea 
                                value={round.prepNotes}
                                onChange={(e) => handleRoundUpdate(round.id, { prepNotes: e.target.value })}
                                className="w-full h-32 p-3 text-xs border border-slate-300 rounded focus:ring-2 focus:ring-indigo-500 outline-none resize-none"
                                placeholder="What to study? Questions to ask?"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-green-600 mb-1 flex items-center">
                                <Lightbulb className="w-3 h-3 mr-1" /> 💡 Post-Interview Feedback
                              </label>
                              <textarea 
                                value={round.feedbackNotes}
                                onChange={(e) => handleRoundUpdate(round.id, { feedbackNotes: e.target.value })}
                                className="w-full h-32 p-3 text-xs border border-slate-300 rounded focus:ring-2 focus:ring-green-500 outline-none resize-none"
                                placeholder="What went well? What didn't?"
                              />
                            </div>
                          </div>

                          {/* Footer Actions */}
                          <div className="flex justify-end pt-2">
                            <button 
                              onClick={() => deleteRound(liveApp.id, round.id)}
                              className="text-xs text-red-400 hover:text-red-600 flex items-center"
                            >
                              <Trash2 className="w-3 h-3 mr-1" /> Remove Round
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 flex justify-between items-center shrink-0 text-xs text-slate-500">
          <span>Application ID: {liveApp.id}</span>
          <div className="flex gap-2">
             {liveApp.keywords.map(k => (
               <span key={k} className="bg-white border border-slate-200 px-2 py-1 rounded shadow-sm">{k}</span>
             ))}
          </div>
        </div>

      </div>
    </div>
  );
};