import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Application, ApplicationStatus, JobCategory, InterviewRound, ChatMessage, FitDimension } from '../types';

interface JobContextType {
  applications: Application[];
  isDemo: boolean;
  addApplication: (app: Omit<Application, 'id' | 'dateApplied' | 'lastUpdated' | 'interviewRounds' | 'chatHistory'>) => void;
  bulkAddApplications: (apps: Omit<Application, 'id' | 'lastUpdated' | 'interviewRounds' | 'chatHistory'>[]) => void;
  updateStatus: (id: string, status: ApplicationStatus, notes?: string) => void;
  deleteApplication: (id: string) => void;
  
  // Master Resume Global State
  masterResumeText: string;
  setMasterResumeText: (text: string) => void;

  // Interview Roadmap Logic
  updateRound: (appId: string, roundId: string, updates: Partial<InterviewRound>) => void;
  setApplicationRounds: (appId: string, rounds: InterviewRound[]) => void;
  addRound: (appId: string) => void;
  deleteRound: (appId: string, roundId: string) => void;

  // Chat Persistence
  saveChatHistory: (appId: string, history: ChatMessage[]) => void;
}

const JobContext = createContext<JobContextType | undefined>(undefined);

export const useJobContext = () => {
  const context = useContext(JobContext);
  if (!context) {
    throw new Error('useJobContext must be used within a JobProvider');
  }
  return context;
};

// --- CONTENT TEMPLATES ---
const REALISTIC_JDS: Record<JobCategory, string> = {
  'MLE': `**Role:** Senior Machine Learning Engineer\n**Team:** AI Platform\n\nWe are seeking an experienced MLE to design and deploy large-scale foundation models.\n\n**Responsibilities:**\n- Build and optimize training pipelines for LLMs using PyTorch and JAX.\n- Deploy models to production using Triton Inference Server and Kubernetes.\n- Optimize inference latency using quantization and kernel fusion (CUDA).\n- Collaborate with researchers to productize SOTA algorithms.\n\n**Requirements:**\n- 5+ years of experience in ML infrastructure.\n- Deep knowledge of Transformers, Attention mechanisms, and Diffusion models.\n- Proficiency in Python, C++, and GPU profiling tools.`,
  'Data Scientist': `**Role:** Data Scientist, Product Analytics\n**Team:** Growth\n\nJoin our Growth team to uncover insights that drive user retention and engagement.\n\n**Responsibilities:**\n- Design and analyze A/B tests to optimize product features.\n- Build predictive models for user churn and lifetime value (LTV).\n- Create automated dashboards using Tableau/Looker and DBT.\n- Communicate findings to executive leadership.\n\n**Requirements:**\n- Strong SQL skills (Window functions, CTEs).\n- Experience with Python (Pandas, Scikit-learn) or R.\n- Statistics background (Hypothesis testing, Bayesian inference).`,
  'Backend': `**Role:** Staff Backend Engineer\n**Team:** Core Infrastructure\n\nWe are looking for a backend expert to scale our microservices architecture to support 10M+ concurrent users.\n\n**Responsibilities:**\n- Architect and implement high-throughput services using Go (Golang) and gRPC.\n- Manage distributed data stores (Cassandra, PostgreSQL, Redis).\n- Ensure system reliability (SRE principles) and define SLOs/SLIs.\n- Mentor junior engineers and drive code quality standards.\n\n**Requirements:**\n- Extensive experience with distributed systems and concurrency.\n- Knowledge of cloud platforms (AWS/GCP) and container orchestration (Kubernetes).`,
  'Frontend': `**Role:** Senior Frontend Engineer\n**Team:** Design Systems\n\nHelp us build the next generation of our design system and component library.\n\n**Responsibilities:**\n- Develop reusable, accessible UI components using React, TypeScript, and Tailwind CSS.\n- Optimize frontend performance (Web Vitals, Code Splitting).\n- Collaborate with designers on Figma prototypes.\n- Ensure cross-browser compatibility and responsive design.\n\n**Requirements:**\n- Expert in modern JavaScript/TypeScript and the React ecosystem.\n- Experience with SSR frameworks (Next.js) and state management (Redux/Zustand).\n- Passion for UI/UX details and pixel-perfect implementation.`,
  'Product Manager': `**Role:** Group Product Manager\n**Team:** AI Applications\n\nLead the roadmap for our new suite of Generative AI tools for enterprise customers.\n\n**Responsibilities:**\n- Define product vision and strategy based on market research and user feedback.\n- Prioritize the backlog and work closely with Engineering and Design.\n- define GTM strategy with Marketing and Sales.\n- Track KPIs and iterate on features post-launch.\n\n**Requirements:**\n- 4+ years of PM experience in B2B SaaS or AI products.\n- Strong technical fluency to communicate with MLEs and Engineers.\n- Data-driven decision making mindset.`
};

const REALISTIC_CVS = {
  strong: `**SUMMARY**\nSenior Engineer with 6 years of experience building scalable systems at high-growth startups. Proven track record of reducing latency by 40% and leading teams of 5+.\n\n**EXPERIENCE**\n*Senior Software Engineer | Tech Corp (2020 - Present)*\n- Architected a real-time event processing pipeline handling 50k events/sec using Kafka and Flink.\n- Optimized database queries reducing costs by $20k/month.\n- Mentored 3 junior engineers to promotion.\n\n**SKILLS**\nPython, Go, Kubernetes, AWS, System Design.`,
  weak: `**OBJECTIVE**\nMotivated junior developer looking for an entry-level role to learn and grow.\n\n**EXPERIENCE**\n*Intern | Local Web Agency (Summer 2023)*\n- Helped update the company website using WordPress and HTML.\n- Fixed bugs in the contact form.\n\n**PROJECTS**\n- To-Do List App: Built a simple app using React.\n\n**SKILLS**\nJavaScript, HTML, CSS, React.`
};

const CATEGORY_KEYWORDS: Record<JobCategory, string[]> = {
  'MLE': ['PyTorch', 'CUDA', 'LLM', 'Transformers', 'Python'],
  'Data Scientist': ['SQL', 'Pandas', 'A/B Testing', 'Statistics', 'Python'],
  'Backend': ['Go', 'Kubernetes', 'Microservices', 'PostgreSQL', 'AWS'],
  'Frontend': ['React', 'TypeScript', 'Next.js', 'Tailwind', 'CSS'],
  'Product Manager': ['Roadmap', 'Strategy', 'Agile', 'User Research', 'KPIs']
};

const getRandomDate = (daysBack: number) => {
  const date = new Date();
  date.setDate(date.getDate() - Math.floor(Math.random() * daysBack));
  return date.toISOString().split('T')[0];
};

const generateRoundsForStatus = (status: ApplicationStatus, startDate: string): InterviewRound[] => {
  const roundTemplates = [
    { title: "HR Screen", interval: 2 },
    { title: "Technical Screen", interval: 5 },
    { title: "System Design", interval: 10 },
    { title: "Behavioral / Hiring Manager", interval: 14 }
  ];

  let roundsToShow = 0;
  if (status === 'Applied' || status === 'No Answer') roundsToShow = 0;
  else if (status === 'HR Call') roundsToShow = 1;
  else if (status === 'Tech Interview') roundsToShow = 2;
  else if (status === 'Final Round') roundsToShow = 3;
  else if (status === 'Offer') roundsToShow = 4;
  else if (status === 'Rejected') roundsToShow = Math.floor(Math.random() * 3) + 1;

  const rounds: InterviewRound[] = [];
  const baseDate = new Date(startDate);

  for (let i = 0; i < 4; i++) {
    const roundDate = new Date(baseDate);
    roundDate.setDate(baseDate.getDate() + roundTemplates[i].interval);
    
    let roundStatus: InterviewRound['status'] = 'Pending';
    let feedback = "";
    
    if (i < roundsToShow) {
      roundStatus = 'Completed';
      feedback = "Pass. Strong signals on communication.";
    } else if (i === roundsToShow && status !== 'Rejected' && status !== 'Offer' && status !== 'Declined') {
      roundStatus = 'Scheduled';
    } else if (i === roundsToShow && status === 'Rejected') {
      roundStatus = 'Completed';
      feedback = "Rejected after this round.";
    }

    rounds.push({
      id: `rnd-${crypto.randomUUID()}`,
      roundNumber: i + 1,
      title: roundTemplates[i].title,
      status: roundStatus,
      date: roundDate.toISOString().split('T')[0],
      prepNotes: i === roundsToShow ? "Focus on STAR method." : "",
      feedbackNotes: feedback
    });
  }
  return rounds;
};

const generateMockFitAnalysis = (score: number): FitDimension[] => {
  const variance = () => Math.floor(Math.random() * 20) - 10;
  return [
    { category: 'Hard Skills', score: Math.min(100, Math.max(0, score + variance())), reason: 'Based on keyword matching' },
    { category: 'Experience Depth', score: Math.min(100, Math.max(0, score + variance())), reason: 'Years of experience analysis' },
    { category: 'Domain Fit', score: Math.min(100, Math.max(0, score + variance())), reason: 'Industry alignment' },
    { category: 'Project Impact', score: Math.min(100, Math.max(0, score + variance())), reason: 'Quantifiable results found' }
  ];
};

const generateDummyData = (): Application[] => {
  const apps: Application[] = [];
  const categories: JobCategory[] = ['MLE', 'Data Scientist', 'Backend', 'Frontend', 'Product Manager'];
  const companies = ['Google', 'Meta', 'Amazon', 'Netflix', 'Apple', 'Uber', 'Airbnb', 'Stripe', 'Databricks', 'OpenAI', 'Anthropic', 'Scale AI', 'Startup Inc', 'Hedge Fund X'];

  const TOTAL_APPS = 300;
  const OFFERS = 2;
  const FINAL_ROUNDS = 5;
  const INTERVIEWS = 20;
  const REJECTED = 150;
  const NO_ANSWER = TOTAL_APPS - (OFFERS + FINAL_ROUNDS + INTERVIEWS + REJECTED);

  let counters = { 'Offer': 0, 'Final Round': 0, 'Interview': 0, 'Rejected': 0, 'No Answer': 0 };

  for (let i = 0; i < TOTAL_APPS; i++) {
    const category = categories[Math.floor(Math.random() * categories.length)];
    let status: ApplicationStatus = 'Applied';
    
    if (counters['Offer'] < OFFERS) { status = 'Offer'; counters['Offer']++; }
    else if (counters['Final Round'] < FINAL_ROUNDS) { status = 'Final Round'; counters['Final Round']++; }
    else if (counters['Interview'] < INTERVIEWS) { status = Math.random() > 0.5 ? 'Tech Interview' : 'HR Call'; counters['Interview']++; }
    else if (counters['Rejected'] < REJECTED) { status = 'Rejected'; counters['Rejected']++; }
    else { status = 'No Answer'; counters['No Answer']++; }

    let baseScore = 60 + Math.floor(Math.random() * 30);
    if (status === 'Offer' || status === 'Final Round') baseScore = 85 + Math.floor(Math.random() * 15);
    if (status === 'Tech Interview') baseScore = 75 + Math.floor(Math.random() * 15);
    if ((status === 'Rejected' || status === 'No Answer') && Math.random() > 0.9) baseScore = 90 + Math.floor(Math.random() * 10);

    const dateApplied = getRandomDate(180);
    let lastUpdated = dateApplied;
    if (status !== 'No Answer') {
        const d = new Date(dateApplied);
        d.setDate(d.getDate() + 14);
        lastUpdated = d.toISOString().split('T')[0];
    }

    const jdContent = REALISTIC_JDS[category];
    const cvContent = baseScore > 80 ? REALISTIC_CVS.strong : REALISTIC_CVS.weak;
    const keywords = CATEGORY_KEYWORDS[category];
    const rounds = generateRoundsForStatus(status, dateApplied);
    const fitAnalysis = generateMockFitAnalysis(baseScore);

    apps.push({
      id: `sim-${i}`,
      company: companies[Math.floor(Math.random() * companies.length)],
      role: `Senior ${category}`,
      category: category,
      status: status,
      dateApplied: dateApplied,
      lastUpdated: lastUpdated,
      keywords: keywords,
      notes: 'Generated via Moneyball Algorithm (Hell Mode)',
      fitScore: baseScore,
      fitAnalysis: fitAnalysis,
      jdText: jdContent,
      cvText: cvContent,
      interviewRounds: rounds,
      chatHistory: [] // Initialize chat history
    });
  }
  return apps.sort((a, b) => new Date(b.dateApplied).getTime() - new Date(a.dateApplied).getTime());
};

export const JobProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [applications, setApplications] = useState<Application[]>([]);
  const [isDemo, setIsDemo] = useState(true);
  const [masterResumeText, setMasterResumeText] = useState('');

  useEffect(() => {
    setApplications(generateDummyData());
    setIsDemo(true);
  }, []);

  const addApplication = (newApp: Omit<Application, 'id' | 'dateApplied' | 'lastUpdated' | 'interviewRounds' | 'chatHistory'>) => {
    const defaultRounds: InterviewRound[] = [
      { id: crypto.randomUUID(), roundNumber: 1, title: 'HR Screen', status: 'Pending', date: '', prepNotes: '', feedbackNotes: '' },
      { id: crypto.randomUUID(), roundNumber: 2, title: 'Technical Screen', status: 'Pending', date: '', prepNotes: '', feedbackNotes: '' },
      { id: crypto.randomUUID(), roundNumber: 3, title: 'Onsite / Final', status: 'Pending', date: '', prepNotes: '', feedbackNotes: '' },
    ];
    
    // SAFETY: Fallback for category if missing or invalid
    const validCategories = ['MLE', 'Data Scientist', 'Backend', 'Frontend', 'Product Manager'];
    const safeCategory = validCategories.includes(newApp.category) ? newApp.category : 'Backend';

    const app: Application = {
      ...newApp,
      id: crypto.randomUUID(),
      // SAFETY DEFAULTS:
      category: safeCategory,
      fitScore: typeof newApp.fitScore === 'number' ? newApp.fitScore : 0, // Ensure numeric
      status: newApp.status || 'Applied',
      dateApplied: new Date().toISOString().split('T')[0],
      lastUpdated: new Date().toISOString().split('T')[0],
      keywords: newApp.keywords || [],
      interviewRounds: defaultRounds,
      chatHistory: []
    };
    setApplications(prev => [app, ...prev]);
  };

  const bulkAddApplications = (newApps: Omit<Application, 'id' | 'lastUpdated' | 'interviewRounds' | 'chatHistory'>[]) => {
    const processedApps: Application[] = newApps.map(app => ({
      ...app,
      id: crypto.randomUUID(),
      lastUpdated: app.dateApplied,
      category: app.category || 'Backend',
      fitScore: app.fitScore || 0,
      interviewRounds: [],
      chatHistory: []
    }));
    if (isDemo) { setApplications(processedApps); setIsDemo(false); }
    else { setApplications(prev => [...processedApps, ...prev]); }
  };

  const updateStatus = (id: string, status: ApplicationStatus, notes?: string) => {
    setApplications(prev => prev.map(app => 
      app.id === id ? { ...app, status, notes: notes || app.notes, lastUpdated: new Date().toISOString().split('T')[0] } : app
    ));
  };

  const deleteApplication = (id: string) => {
    setApplications(prev => prev.filter(app => app.id !== id));
  };

  const updateRound = (appId: string, roundId: string, updates: Partial<InterviewRound>) => {
    setApplications(prev => prev.map(app => {
      if (app.id !== appId) return app;
      const updatedRounds = app.interviewRounds.map(r => r.id === roundId ? { ...r, ...updates } : r);
      return { ...app, interviewRounds: updatedRounds };
    }));
  };

  const setApplicationRounds = (appId: string, rounds: InterviewRound[]) => {
    setApplications(prev => prev.map(app => app.id === appId ? { ...app, interviewRounds: rounds } : app));
  };

  const addRound = (appId: string) => {
    setApplications(prev => prev.map(app => {
      if (app.id !== appId) return app;
      const newRound: InterviewRound = {
        id: crypto.randomUUID(),
        roundNumber: app.interviewRounds.length + 1,
        title: `Round ${app.interviewRounds.length + 1}`,
        status: 'Pending',
        date: '',
        prepNotes: '',
        feedbackNotes: ''
      };
      return { ...app, interviewRounds: [...app.interviewRounds, newRound] };
    }));
  };

  const deleteRound = (appId: string, roundId: string) => {
    setApplications(prev => prev.map(app => {
      if (app.id !== appId) return app;
      const updatedRounds = app.interviewRounds.filter(r => r.id !== roundId);
      const reIndexed = updatedRounds.map((r, idx) => ({ ...r, roundNumber: idx + 1 }));
      return { ...app, interviewRounds: reIndexed };
    }));
  };

  const saveChatHistory = (appId: string, history: ChatMessage[]) => {
    setApplications(prev => prev.map(app => 
      app.id === appId ? { ...app, chatHistory: history } : app
    ));
  };

  return (
    <JobContext.Provider value={{ 
      applications, isDemo, addApplication, bulkAddApplications, updateStatus, deleteApplication,
      masterResumeText, setMasterResumeText, updateRound, setApplicationRounds, addRound, deleteRound,
      saveChatHistory
    }}>
      {children}
    </JobContext.Provider>
  );
};