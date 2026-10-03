export enum AppView {
  STRATEGY = 'STRATEGY',
  ANALYTICS = 'ANALYTICS',
  RESUME_MATCHER = 'RESUME_MATCHER'
}

export type ApplicationStatus = 
  | 'Applied' 
  | 'No Answer' 
  | 'Rejected' 
  | 'Interview' 
  | 'HR Call' 
  | 'Tech Interview' 
  | 'Final Round' 
  | 'Offer' 
  | 'Declined';

export type JobCategory = 'MLE' | 'Data Scientist' | 'Backend' | 'Frontend' | 'Product Manager';

export interface InterviewRound {
  id: string;
  roundNumber: number;
  title: string;
  status: 'Pending' | 'Scheduled' | 'Completed' | 'Skipped';
  date: string;
  prepNotes: string;
  feedbackNotes: string;
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

export interface FitDimension {
  category: 'Hard Skills' | 'Experience Depth' | 'Domain Fit' | 'Project Impact';
  score: number; // 0-100
  reason: string; // Short explanation
}

export interface Application {
  id: string;
  company: string;
  role: string;
  category: JobCategory;
  status: ApplicationStatus;
  dateApplied: string;
  lastUpdated: string;
  keywords: string[];
  notes: string;
  fitScore: number; 
  fitAnalysis?: FitDimension[]; // Multi-dimensional breakdown
  jdText?: string;
  cvText?: string;
  interviewRounds: InterviewRound[];
  chatHistory?: ChatMessage[];
}

export interface SankeyNode {
  name: string;
  value: number;
  color: string;
}

export interface TailoredProject {
  title: string;
  bullet_points: string[];
}

export interface AnalysisResult {
  score: number;
  improvements: string[];
  tailored_projects: TailoredProject[];
  optimized_skills: string[];
}

export interface TargetedJob {
  id: string;
  company: string;
  role: string;
  jdText: string;
  currentResumeContent: string;
  lastModified: string;
}