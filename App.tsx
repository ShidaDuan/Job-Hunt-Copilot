import React, { useState } from 'react';
import { AppView } from './types';
import { StrategyDashboard } from './components/StrategyDashboard';
import { ResumeMatcher } from './components/ResumeMatcher';
import { AnalyticsPage } from './components/AnalyticsPage';
import { JobProvider, useJobContext } from './contexts/JobContext';
import { HistoryImporter } from './components/HistoryImporter';
import { 
  Briefcase, 
  FileCheck, 
  LayoutDashboard, 
  Menu,
  X,
  Database,
  PieChart
} from 'lucide-react';

const SidebarContent = ({ 
  view, 
  setView, 
  setIsMobileMenuOpen 
}: { 
  view: AppView, 
  setView: (v: AppView) => void,
  setIsMobileMenuOpen: (o: boolean) => void 
}) => {
  const { applications, isDemo } = useJobContext();

  const NavItem = ({ targetView, icon: Icon, label }: { targetView: AppView, icon: any, label: string }) => (
    <button
      onClick={() => {
        setView(targetView);
        setIsMobileMenuOpen(false);
      }}
      className={`w-full flex items-center px-4 py-3 rounded-lg transition-all duration-200 ${
        view === targetView 
          ? 'bg-blue-600 text-white shadow-md' 
          : 'text-slate-400 hover:bg-slate-800 hover:text-white'
      }`}
    >
      <Icon className="w-5 h-5 mr-3" />
      <span className="font-medium">{label}</span>
    </button>
  );

  return (
    <>
      <div className="p-6 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
            <div className="bg-blue-500 p-1.5 rounded-lg">
              <Briefcase className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-xl font-bold tracking-tight">JobHunt<span className="text-blue-400">Copilot</span></h1>
        </div>
        <button onClick={() => setIsMobileMenuOpen(false)} className="md:hidden text-slate-400">
          <X className="w-6 h-6" />
        </button>
      </div>

      <div className="px-4 py-6">
        <div className="bg-slate-800 rounded-lg p-3 flex items-center justify-between border border-slate-700 shadow-sm mb-6">
          <div className="flex items-center text-slate-300">
            <Database className="w-4 h-4 mr-2 text-blue-400" />
            <span className="text-sm font-medium">Total Tracked</span>
          </div>
          <span className="text-white font-bold bg-slate-700 px-2 py-0.5 rounded text-sm border border-slate-600">
            {applications.length}
          </span>
        </div>

        <nav className="space-y-2 mb-6">
          <NavItem targetView={AppView.STRATEGY} icon={LayoutDashboard} label="Strategy Dashboard" />
          <NavItem targetView={AppView.ANALYTICS} icon={PieChart} label="Analytics" />
          <NavItem targetView={AppView.RESUME_MATCHER} icon={FileCheck} label="Resume Matcher" />
        </nav>

        {/* History Importer in Sidebar */}
        <HistoryImporter />
      </div>

      <div className="mt-auto p-4 border-t border-slate-800">
        <div className="bg-slate-800/50 rounded-lg p-4">
          <p className="text-xs text-slate-400 mb-2">Powered by</p>
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-200">
            <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse"></span>
            Gemini 2.5 Pro
          </div>
          {isDemo && (
             <div className="mt-2 text-[10px] text-yellow-500/80 bg-yellow-500/10 px-2 py-1 rounded border border-yellow-500/20">
               Demo Mode Active
             </div>
          )}
        </div>
      </div>
    </>
  );
};

const AppContent: React.FC = () => {
  const [view, setView] = useState<AppView>(AppView.STRATEGY);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden font-sans">
      
      {/* Mobile Menu Overlay */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 bg-black/50 z-20 md:hidden" onClick={() => setIsMobileMenuOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed md:relative z-30 w-72 h-full bg-slate-900 text-white flex flex-col
        transition-transform duration-300 ease-in-out
        ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
      `}>
        <SidebarContent 
          view={view} 
          setView={setView} 
          setIsMobileMenuOpen={setIsMobileMenuOpen} 
        />
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden relative">
        {/* Mobile Header */}
        <header className="md:hidden bg-white border-b border-slate-200 p-4 flex items-center justify-between z-10">
          <div className="font-bold text-slate-800">Job Hunt Copilot</div>
          <button onClick={() => setIsMobileMenuOpen(true)} className="text-slate-600">
            <Menu className="w-6 h-6" />
          </button>
        </header>

        {/* Scrollable Content Area */}
        <div className="flex-1 overflow-y-auto p-4 md:p-8 scroll-smooth">
          <div className="max-w-6xl mx-auto pb-12">
            {view === AppView.STRATEGY && <StrategyDashboard />}
            {view === AppView.ANALYTICS && <AnalyticsPage />}
            {view === AppView.RESUME_MATCHER && <ResumeMatcher />}
          </div>
        </div>
      </main>
    </div>
  );
};

const App: React.FC = () => {
  return (
    <JobProvider>
      <AppContent />
    </JobProvider>
  );
};

export default App;