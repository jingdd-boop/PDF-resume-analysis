const config = require('../config');
const { getAiClient, ensureAiConfigured } = require('../utils/aiClient');
const resumeService = require('./resumeService');
const analysisService = require('./analysisService');

const TOOL_DEFINITIONS = [
  {
    type: 'function',
    function: {
      name: 'get_resume_count',
      description: '获取当前用户的简历数量统计，包括总上传数、已解析数和本月上传数',
      parameters: {
        type: 'object',
        properties: {},
        required: [],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_analysis_report_count',
      description: '获取当前用户的分析报告（解析任务）数量，可按状态筛选',
      parameters: {
        type: 'object',
        properties: {
          status: {
            type: 'string',
            enum: ['queued', 'processing', 'completed', 'failed'],
            description: '可选，按状态筛选：queued=排队中, processing=处理中, completed=已完成, failed=失败',
          },
        },
        required: [],
      },
    },
  },
];

const STATUS_LABELS = {
  queued: '排队中',
  processing: '处理中',
  completed: '已完成',
  failed: '失败',
};

async function executeTool(name, args, userId) {
  if (name === 'get_resume_count') {
    const stats = await resumeService.getStats(userId);
    return {
      totalResumes: stats.totalResumes,
      parsedResumes: stats.parsedResumes,
      monthlyUploads: stats.monthlyUploads,
    };
  }

  if (name === 'get_analysis_report_count') {
    const { status } = args || {};
    const result = await analysisService.listAnalysisHistory(userId, {
      page: 1,
      pageSize: 1,
      status: status || undefined,
    });
    return {
      total: result.total,
      statusFilter: status ? STATUS_LABELS[status] || status : '全部',
    };
  }

  return { error: `未知工具: ${name}` };
}

async function chatWithTools(userId, message) {
  ensureAiConfigured();
  const client = getAiClient();

  const messages = [
    {
      role: 'system',
      content:
        '你是一个简历分析平台的智能助手。当用户询问简历数量、分析报告数量等数据问题时，' +
        '必须先调用相应的工具获取真实数据，禁止凭空猜测数字。' +
        '如果用户同时问了多个问题，必须依次调用多个工具后再回答。',
    },
    { role: 'user', content: message },
  ];

  const steps = [];
  const MAX_ITERATIONS = 5;

  for (let i = 0; i < MAX_ITERATIONS; i++) {
    const response = await client.chat.completions.create({
      model: config.ai.model,
      messages,
      tools: TOOL_DEFINITIONS,
      tool_choice: 'auto',
      temperature: 0.3,
      max_tokens: 1024,
    });

    const choice = response.choices[0];
    const assistantMessage = choice.message;

    if (assistantMessage.tool_calls?.length) {
      messages.push(assistantMessage);

      for (const toolCall of assistantMessage.tool_calls) {
        const fnName = toolCall.function.name;
        let fnArgs = {};
        try {
          fnArgs = JSON.parse(toolCall.function.arguments || '{}');
        } catch {
          fnArgs = {};
        }

        steps.push({
          type: 'tool_call',
          toolName: fnName,
          toolArgs: fnArgs,
          content: `调用工具 ${fnName}(${JSON.stringify(fnArgs)})`,
        });

        const result = await executeTool(fnName, fnArgs, userId);

        steps.push({
          type: 'tool_result',
          toolName: fnName,
          content: JSON.stringify(result, null, 2),
          data: result,
        });

        messages.push({
          role: 'tool',
          tool_call_id: toolCall.id,
          content: JSON.stringify(result),
        });
      }

      continue;
    }

    const answer = assistantMessage.content || '抱歉，我暂时无法回答这个问题。';
    steps.push({ type: 'assistant', content: answer });

    return {
      answer,
      steps,
      toolCallsCount: steps.filter((s) => s.type === 'tool_call').length,
    };
  }

  const error = new Error('工具调用次数超过上限，请简化问题后重试');
  error.code = 50004;
  throw error;
}

function getToolDefinitions() {
  return TOOL_DEFINITIONS.map((t) => ({
    name: t.function.name,
    description: t.function.description,
    parameters: t.function.parameters,
  }));
}

module.exports = { chatWithTools, getToolDefinitions };
