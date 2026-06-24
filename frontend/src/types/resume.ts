export interface ParsedBasicInfo {
  name: string | null;
  phone: string | null;
  email: string | null;
  location: string | null;
  birthplace: string | null;
  gender: string | null;
  birthDate: string | null;
  yearsOfExperience: number | null;
}

export interface EducationItem {
  school: string;
  major?: string | null;
  degree?: string | null;
  startDate?: string | null;
  endDate?: string | null;
}

export interface WorkExperienceItem {
  company: string;
  position?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  description?: string | null;
}

export interface ProjectItem {
  name: string;
  role?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  description?: string | null;
  techStack?: string[];
}

export interface ParsedResumeData {
  basicInfo: ParsedBasicInfo;
  education: EducationItem[];
  workExperience: WorkExperienceItem[];
  projects: ProjectItem[];
  skills: string[];
  certifications: string[];
  languages: string[];
  summary: string | null;
}

export type ResumeStatus = 'pending' | 'parsing' | 'parsed' | 'failed';
export type TaskStatus = 'queued' | 'processing' | 'completed' | 'failed';

export interface LatestTaskSummary {
  id: number;
  status: TaskStatus;
  errorMessage: string | null;
  completedAt: string | null;
  parsedData: ParsedResumeData | null;
}

export interface ResumeItem {
  id: number;
  originalFilename: string;
  fileSize: number;
  pageCount: number;
  status: ResumeStatus;
  createdAt: string;
  latestTask: LatestTaskSummary | null;
}

export interface UploadResult {
  resumeId: number;
  taskId: number;
  filename: string;
  pageCount: number;
}

export interface PaginatedResult<T> {
  total: number;
  page: number;
  pageSize: number;
  list: T[];
}

export interface AnalysisTaskDetail {
  taskId: number;
  resumeId: number;
  status: TaskStatus;
  taskType: string;
  errorMessage: string | null;
  retryCount: number;
  filename: string | null;
  pageCount: number;
  resumeStatus: ResumeStatus | null;
  parsedData: ParsedResumeData | null;
  extractMethod: string | null;
  aiModel: string | null;
  createdAt: string;
  startedAt: string | null;
  completedAt: string | null;
}

export interface DashboardStats {
  totalResumes: number;
  parsedResumes: number;
  monthlyUploads: number;
}

export interface JobInput {
  jobTitle: string;
  jobDescription: string;
}

export interface DimensionScore {
  score: number;
  analysis: string;
  matchedKeywords?: string[];
  missingKeywords?: string[];
  matchedSkills?: string[];
  missingSkills?: string[];
  extraSkills?: string[];
  suggestions?: string[];
}

export interface JobMatchImprovement {
  category: string;
  priority: 'high' | 'medium' | 'low' | string;
  issue: string;
  suggestion: string;
}

export interface JobMatchData {
  matchScore: number;
  summary: string;
  dimensionScores: {
    keywordCoverage: DimensionScore;
    skillMatch: DimensionScore;
    experienceMatch: DimensionScore;
    quantifiedExpression: DimensionScore;
    expressionQuality: DimensionScore;
  };
  strengths: string[];
  improvements: JobMatchImprovement[];
  resumeSuggestions: string[];
}

export type SuggestionAcceptance = 'accepted' | 'rejected';

export type SuggestionFeedbackMap = Record<string, SuggestionAcceptance>;

export interface JobMatchResult {
  id: number;
  taskId: number;
  jobTitle: string;
  jobDescription: string;
  matchScore: number;
  matchData: JobMatchData;
  aiModel: string | null;
  createdAt: string;
  feedbacks?: SuggestionFeedbackMap;
}

export interface SuggestionFeedbackInput {
  suggestionType: 'improvement' | 'resume_suggestion';
  targetIndex: number;
  acceptance: SuggestionAcceptance;
}

export interface RegenerateSuggestionInput {
  suggestionType: 'improvement' | 'resume_suggestion';
  targetIndex: number;
  userComment?: string;
}

export interface RegenerateSuggestionResult {
  targetKey: string;
  suggestionType: 'improvement' | 'resume_suggestion';
  targetIndex: number;
  content: JobMatchImprovement | string;
  matchData: JobMatchData;
}
