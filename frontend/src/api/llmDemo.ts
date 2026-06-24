import request from './request';
import type { LlmDemoChatResult, ToolDefinition } from '@/types/llmDemo';

export const llmDemoApi = {
  tools() {
    return request<ToolDefinition[]>({ method: 'GET', url: '/llm-demo/tools' });
  },

  chat(message: string) {
    return request<LlmDemoChatResult>({
      method: 'POST',
      url: '/llm-demo/chat',
      data: { message },
      timeout: 60000,
    });
  },
};
