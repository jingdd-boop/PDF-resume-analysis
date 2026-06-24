export interface ToolDefinition {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
}

export interface LlmDemoStep {
  type: 'tool_call' | 'tool_result' | 'assistant';
  toolName?: string;
  toolArgs?: Record<string, unknown>;
  content: string;
  data?: Record<string, unknown>;
}

export interface LlmDemoChatResult {
  answer: string;
  steps: LlmDemoStep[];
  toolCallsCount: number;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  steps?: LlmDemoStep[];
  toolCallsCount?: number;
}
