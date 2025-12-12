import React, { useMemo } from 'react';
import { Application, ApplicationStatus } from '../types';
import { Clock, Mic, Mail, FileText, AlertCircle, CheckCircle, ChevronDown, Trophy, Award, Activity, BarChart2 } from 'lucide-react';
import { useJobContext } from '../contexts/JobContext';

interface ActionCenterProps {
  apps: Application[];
  onAction: (action: 'prep' | 'email' | 'details', app: Application, type?: 'negotiation' | 'follow-up' | 'feedback_request') => void;
}

export const ActionCenter: React.FC<ActionCenterProps> = ({ apps, onAction }) => {
  const { updateStatus } = useJobContext();
  
  const sortedApps = useMemo(() => {
    return [...apps].sort((a, b) => {
      const getPriority = (app: Application) => {
        if (app.status === 'Offer') return 10;
        if (['Final Round', 'Tech Interview', 'Interview', 'HR Call'].includes(app.status)) return 8;
        if (app.status === 'Applied') return 5;
        return 0; 
      };

      const scoreA = getPriority(a);
      const scoreB = getPriority(b);
      
      if (scoreA !== scoreB) return scoreB - scoreA; 
      return new Date(b.lastUpdated).getTime() - new Date(a.lastUpdated).getTime(); 
    });
  }, [apps]);

  const getHealthColor = (lastUpdated: string) => {
    const diff = (new Date().getTime() - new Date(lastUpdated).getTime()) / (1000 * 60 * 60 * 24);
    if (diff < 3) return 'bg-green-500';
    if (diff < 7) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  const timeAgo = (dateString: string) => {
    const diff = Math.floor((new Date().getTime() - new Date(dateString).getTime()) / (1000 * 60 * 60 * 24));
    if (diff === 0) return 'Today';
    if (diff === 1) return 'Yesterday';
    return `${diff}d ago`;
  };

  const getStatusStyle = (status: ApplicationStatus) => {
    switch (status) {
      case 'Offer': return 'bg-green-100 text-green-700 hover:bg-green-200 border-green-200';
      case 'Rejected': 
      case 'Declined': return 'bg-red-100 text-red-700 hover:bg-red-200 border-red-200';
      case 'Interview':
      case 'HR Call':
      case 'Tech Interview':
      case 'Final Round': return 'bg-blue-100 text-blue-700 hover:bg-blue-200 border-blue-200';
      default: return 'bg-slate-100 text-slate-700 hover:bg-slate-200 border-slate-200';
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden flex flex-col h-[600px]">
      <div className="p-4 border-b border-slate-100 bg-white sticky top-0 z-10 flex justify-between items-center">
        <div className="flex flex-col">
          <h3 className="font-bold text-slate-800 flex items-center">
            <AlertCircle className="w-5 h-5 mr-2 text-indigo-600" /> Smart Action Center
          </h3>
          <div className="flex items-center gap-3 mt-1.5 ml-0.5">
            <span className="flex items-center text-[10px] text-slate-500"><div className="w-2 h-2 rounded-full bg-green-500 mr-1"></div> Fresh</span>
            <span className="flex items-center text-[10px] text-slate-500"><div className="w-2 h-2 rounded-full bg-yellow-500 mr-1"></div> Pending</span>
            <span className="flex items-center text-[10px] text-slate-500"><div className="w-2 h-2 rounded-full bg-red-500 mr-1"></div> Stale</span>
            <span className="flex items-center text-[10px] text-slate-500"><div className="w-2 h-2 rounded-full bg-slate-300 mr-1"></div> Ended</span>
          </div>
        </div>
        <span className="text-xs text-slate-400 font-mono self-start mt-1">{apps.length} ITEMS</span>
      </div>

      <div className="overflow-y-auto flex-1 custom-scrollbar">
        {apps.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-slate-400 text-xs">
            <p>No active applications matching your filter.</p>
          </div>
        ) : (
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-500 font-medium text-xs uppercase sticky top-0 z-10">
              <tr>
                <th className="px-4 py-3">Health</th>
                <th className="px-4 py-3">App</th>
                <th className="px-4 py-3">Current Stage</th>
                <th className="px-4 py-3 text-right">Recommended Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {sortedApps.map(app => {
                const isInterview = ['Interview', 'HR Call', 'Tech Interview', 'Final Round'].includes(app.status);
                const isOffer = app.status === 'Offer';
                const isRejected = app.status === 'Rejected';
                const isStale = (new Date().getTime() - new Date(app.lastUpdated).getTime()) / (1000 * 60 * 60 * 24) > 7;
                
                let healthColorClass = getHealthColor(app.lastUpdated);
                if (isOffer || isRejected) healthColorClass = 'bg-slate-300';
                
                const fitScoreColor = app.fitScore >= 90 ? 'bg-green-100 text-green-800' : app.fitScore >= 70 ? 'bg-blue-100 text-blue-800' : 'bg-red-100 text-red-800';

                return (
                  <tr key={app.id} className={`transition-colors group ${isOffer ? 'bg-yellow-50/50 hover:bg-yellow-50' : 'hover:bg-slate-50/50'}`}>
                    <td className="px-4 py-3 w-16 text-center">
                       <div 
                         className={`w-3 h-3 rounded-full mx-auto ${healthColorClass}`} 
                         title={`Last updated: ${timeAgo(app.lastUpdated)}`}
                       />
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-bold text-slate-800 flex items-center">
                        {app.company}
                        {isOffer && <Trophy className="w-3 h-3 text-yellow-500 ml-1.5" />}
                      </div>
                      <div className="text-[10px] text-slate-400 flex items-center gap-2 mt-0.5 relative">
                         <span>{app.role}</span>
                         {/* FIT SCORE BADGE with CSS GROUP HOVER TOOLTIP */}
                         <div className={`flex items-center px-1.5 rounded border border-transparent cursor-help ${fitScoreColor} relative group`}>
                           <Award className="w-3 h-3 mr-1"/> {app.fitScore}
                           
                           {/* Recruiter Scorecard Tooltip - FIXED POSITIONING */}
                           <div className="hidden group-hover:block absolute left-0 top-full mt-2 min-w-[300px] bg-white rounded-xl shadow-xl border border-slate-200 p-4 z-50 animate-in fade-in zoom-in-95 origin-top-left">
                             <div className="flex items-center justify-between mb-2 pb-2 border-b border-slate-100">
                                <h4 className="font-bold text-slate-700 text-xs flex items-center"><BarChart2 className="w-3 h-3 mr-1"/> Recruiter Scorecard</h4>
                                <span className={`text-xs font-bold ${app.fitScore >= 90 ? 'text-green-600' : 'text-slate-500'}`}>{app.fitScore}/100</span>
                             </div>
                             
                             {app.fitAnalysis && app.fitAnalysis.length > 0 ? (
                               <div className="space-y-3">
                                 {app.fitAnalysis.map((dim, idx) => (
                                   <div key={idx}>
                                     <div className="flex justify-between text-[10px] mb-1">
                                       <span className="font-semibold text-slate-600">{dim.category}</span>
                                       <span className="text-slate-400">{dim.score}%</span>
                                     </div>
                                     <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden mb-1">
                                       <div 
                                         className={`h-full rounded-full ${dim.score > 80 ? 'bg-green-500' : dim.score > 50 ? 'bg-yellow-500' : 'bg-red-500'}`} 
                                         style={{ width: `${dim.score}%` }} 
                                       />
                                     </div>
                                     <p className="text-[9px] text-slate-400 leading-tight">{dim.reason}</p>
                                   </div>
                                 ))}
                               </div>
                             ) : (
                               <div className="text-[10px] text-slate-400 italic">
                                 Detailed analysis not available for imported data.
                                 {app.notes && !app.notes.includes("Imported") && <div className="mt-2 pt-2 border-t border-slate-100 not-italic text-slate-600">{app.notes}</div>}
                               </div>
                             )}
                           </div>
                         </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="relative">
                        <select
                          value={app.status}
                          onChange={(e) => updateStatus(app.id, e.target.value as ApplicationStatus)}
                          className={`appearance-none w-full pl-3 pr-8 py-1.5 rounded-full text-xs font-bold border cursor-pointer focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-colors ${getStatusStyle(app.status)}`}
                        >
                          <option value="Applied">Applied</option>
                          <option value="No Answer">No Answer</option>
                          <option value="HR Call">HR Call</option>
                          <option value="Tech Interview">Tech Interview</option>
                          <option value="Final Round">Final Round</option>
                          <option value="Interview">Interview (General)</option>
                          <option value="Offer">Offer</option>
                          <option value="Rejected">Rejected</option>
                          <option value="Declined">Declined</option>
                        </select>
                        <ChevronDown className="w-3 h-3 absolute right-3 top-1/2 transform -translate-y-1/2 pointer-events-none opacity-50" />
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {isInterview ? (
                        <button 
                          onClick={() => onAction('prep', app)}
                          className="inline-flex items-center px-3 py-1.5 bg-indigo-600 text-white rounded-md text-xs font-semibold hover:bg-indigo-700 transition-colors shadow-sm"
                        >
                          <Mic className="w-3 h-3 mr-1.5" /> Prep Now
                        </button>
                      ) : isOffer ? (
                        <button 
                          onClick={() => onAction('email', app, 'negotiation')}
                          className="inline-flex items-center px-3 py-1.5 bg-green-600 text-white rounded-md text-xs font-semibold hover:bg-green-700 transition-colors shadow-sm"
                        >
                          <CheckCircle className="w-3 h-3 mr-1.5" /> Negotiate
                        </button>
                      ) : isRejected ? (
                        <button 
                          onClick={() => onAction('email', app, 'feedback_request')}
                          className="inline-flex items-center px-3 py-1.5 bg-white border border-slate-300 text-slate-500 rounded-md text-xs font-medium hover:text-blue-600 hover:border-blue-400 transition-colors"
                        >
                          <Mail className="w-3 h-3 mr-1.5" /> Ask Feedback
                        </button>
                      ) : isStale ? (
                        <button 
                          onClick={() => onAction('email', app, 'follow-up')}
                          className="inline-flex items-center px-3 py-1.5 bg-white border border-slate-300 text-slate-600 rounded-md text-xs font-medium hover:bg-slate-50 transition-colors"
                        >
                          <Mail className="w-3 h-3 mr-1.5" /> Follow-up
                        </button>
                      ) : (
                        <button 
                          onClick={() => onAction('details', app)}
                          className="inline-flex items-center px-3 py-1.5 text-slate-400 hover:text-indigo-600 transition-colors text-xs font-medium"
                        >
                          <FileText className="w-3 h-3 mr-1.5" /> View Details
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};