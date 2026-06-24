import request from './request';
import type {
  AnalysisTaskDetail,
  DashboardStats,
  JobInput,
  JobMatchResult,
  PaginatedResult,
  ResumeItem,
  SuggestionFeedbackInput,
  SuggestionFeedbackMap,
  RegenerateSuggestionInput,
  RegenerateSuggestionResult,
  UploadResult,
} from '@/types/resume';

export const resumeApi = {
  upload(file: File, onProgress?: (percent: number) => void) {
    const formData = new FormData();
    formData.append('file', file);

    return request<UploadResult>({
      method: 'POST',
      url: '/resumes/upload',
      data: formData,
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 60000,
      onUploadProgress: (event) => {
        if (event.total && onProgress) {
          onProgress(Math.round((event.loaded / event.total) * 100));
        }
      },
    });
  },

  list(params?: { page?: number; pageSize?: number; status?: string }) {
    return request<PaginatedResult<ResumeItem>>({
      method: 'GET',
      url: '/resumes',
      params,
    });
  },

  detail(id: number) {
    return request<ResumeItem>({ method: 'GET', url: `/resumes/${id}` });
  },

  remove(id: number) {
    return request<null>({ method: 'DELETE', url: `/resumes/${id}` });
  },

  stats() {
    return request<DashboardStats>({ method: 'GET', url: '/resumes/stats' });
  },
};

export const analysisApi = {
  detail(taskId: number) {
    return request<AnalysisTaskDetail>({ method: 'GET', url: `/analysis/${taskId}` });
  },

  list(params?: { page?: number; pageSize?: number; status?: string }) {
    return request<PaginatedResult<AnalysisTaskDetail>>({
      method: 'GET',
      url: '/analysis',
      params,
    });
  },

  retry(taskId: number) {
    return request<{ taskId: number; status: string }>({
      method: 'POST',
      url: `/analysis/${taskId}/retry`,
    });
  },

  createJobMatches(taskId: number, jobs: JobInput[]) {
    return request<JobMatchResult[]>({
      method: 'POST',
      url: `/analysis/${taskId}/jd-match`,
      data: { jobs },
      timeout: 120000,
    });
  },

  listJobMatches(taskId: number) {
    return request<JobMatchResult[]>({
      method: 'GET',
      url: `/analysis/${taskId}/jd-matches`,
    });
  },

  deleteJobMatch(taskId: number, matchId: number) {
    return request<null>({
      method: 'DELETE',
      url: `/analysis/${taskId}/jd-matches/${matchId}`,
    });
  },

  listSuggestionFeedbacks(taskId: number, matchId: number) {
    return request<SuggestionFeedbackMap>({
      method: 'GET',
      url: `/analysis/${taskId}/jd-matches/${matchId}/feedbacks`,
    });
  },

  submitSuggestionFeedback(taskId: number, matchId: number, data: SuggestionFeedbackInput) {
    return request<{ targetKey: string; acceptance: string }>({
      method: 'POST',
      url: `/analysis/${taskId}/jd-matches/${matchId}/feedbacks`,
      data,
    });
  },

  regenerateSuggestion(taskId: number, matchId: number, data: RegenerateSuggestionInput) {
    return request<RegenerateSuggestionResult>({
      method: 'POST',
      url: `/analysis/${taskId}/jd-matches/${matchId}/suggestions/regenerate`,
      data,
      timeout: 60000,
    });
  },
};
