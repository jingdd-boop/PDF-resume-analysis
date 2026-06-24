const OpenAI = require('openai');
const config = require('../config');
const { validateParsedData } = require('../utils/schemaValidator');
const { extractByRegex } = require('./fallbackParser');

const SYSTEM_PROMPT = `你是一位专业的简历解析助手。你的任务是从用户提供的简历纯文本中，提取结构化信息。

要求：
1. 严格按照指定的 JSON 结构输出，不要添加任何额外字段
2. 无法识别的字段设为 null 或空数组，不要猜测
3. 日期格式统一为 YYYY-MM，「至今」保留为「至今」
4. 手机号、邮箱按原文提取，不做脱敏
5. 技能列表去重，保留原文表述
6. 只输出 JSON，不要输出任何解释文字
7. 基本信息字段识别提示：
   - location（所在地）：现居地、居住地、地址、Location 等
   - birthplace（出生地/籍贯）：籍贯、出生地、户籍 等
   - birthDate（出生日期）：出生日期、生日、出生年月，格式 YYYY-MM
   - yearsOfExperience（工作年限）：工作年限、X年经验、X年工作经验，提取为数字
   - gender（性别）：男/女`;

const JSON_TEMPLATE = `{
  "basicInfo": {
    "name": null,
    "phone": null,
    "email": null,
    "location": null,
    "birthplace": null,
    "gender": null,
    "birthDate": null,
    "yearsOfExperience": null
  },
  "education": [],
  "workExperience": [],
  "projects": [],
  "skills": [],
  "certifications": [],
  "languages": [],
  "summary": null
}`;

function getClient() {
  if (!config.ai.apiKey) return null;

  return new OpenAI({
    apiKey: config.ai.apiKey,
    baseURL: config.ai.baseURL,
  });
}

function getApiMessage(error) {
  return error?.error?.message || error?.message || 'AI 服务调用失败';
}

function isInsufficientBalance(error) {
  const msg = getApiMessage(error).toLowerCase();
  return (
    msg.includes('insufficient balance') ||
    msg.includes('余额不足') ||
    msg.includes('quota') ||
    error?.status === 402
  );
}

function isAuthError(error) {
  const msg = getApiMessage(error).toLowerCase();
  return (
    msg.includes('api key') ||
    msg.includes('authentication') ||
    msg.includes('invalid') && msg.includes('key') ||
    error?.status === 401
  );
}

function isRetryableError(error) {
  if (isInsufficientBalance(error) || isAuthError(error)) return false;
  return true;
}

function toUserFriendlyError(error) {
  const apiMessage = getApiMessage(error);

  if (isInsufficientBalance(error)) {
    return 'DeepSeek 账户余额不足，请前往 https://platform.deepseek.com 充值后再试';
  }

  if (isAuthError(error)) {
    return 'AI API Key 无效或未授权，请检查 backend/.env 中的 AI_API_KEY';
  }

  return `AI 解析失败: ${apiMessage}`;
}

async function parseWithAI(cleanText, retryCount = 0) {
  const client = getClient();

  if (!client) {
    console.warn('[AI Parser] 未配置 AI_API_KEY，使用规则降级解析');
    return {
      parsedData: extractByRegex(cleanText),
      aiModel: 'fallback-regex',
      tokensUsed: 0,
    };
  }

  const userPrompt = `请从以下简历文本中提取结构化信息：

---
${cleanText}
---

请输出 JSON，格式如下：
${JSON_TEMPLATE}`;

  try {
    const response = await client.chat.completions.create({
      model: config.ai.model,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: userPrompt },
      ],
      temperature: 0.1,
      max_tokens: 4096,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error('AI 返回内容为空');
    }

    let parsed;
    try {
      parsed = JSON.parse(content);
    } catch {
      if (retryCount < 1) {
        return parseWithAI(`${cleanText}\n\n请严格输出合法 JSON。`, retryCount + 1);
      }
      throw new Error('AI 返回的不是合法 JSON');
    }

    const validation = validateParsedData(parsed);
    if (!validation.ok) {
      if (retryCount < 1) {
        return parseWithAI(cleanText, retryCount + 1);
      }
      throw new Error(`结构化校验失败: ${validation.errors[0]?.message}`);
    }

    const tokensUsed =
      (response.usage?.prompt_tokens || 0) + (response.usage?.completion_tokens || 0);

    return {
      parsedData: validation.data,
      aiModel: config.ai.model,
      tokensUsed,
    };
  } catch (error) {
    const apiMessage = getApiMessage(error);
    console.error('[AI Parser] 调用失败:', apiMessage);

    if (isInsufficientBalance(error)) {
      console.warn('[AI Parser] 账户余额不足，降级为规则解析');
      return {
        parsedData: extractByRegex(cleanText),
        aiModel: 'fallback-regex (AI余额不足)',
        tokensUsed: 0,
      };
    }

    if (retryCount < 1 && config.ai.apiKey && isRetryableError(error)) {
      return parseWithAI(cleanText, retryCount + 1);
    }

    const wrapped = new Error(toUserFriendlyError(error));
    wrapped.code = 50003;
    throw wrapped;
  }
}

module.exports = { parseWithAI };
