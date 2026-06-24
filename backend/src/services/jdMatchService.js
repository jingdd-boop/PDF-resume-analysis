const config = require('../config');
const { getAiClient, ensureAiConfigured } = require('../utils/aiClient');

const SYSTEM_PROMPT = `你是一位资深 HR 与简历优化专家。请根据求职者简历和岗位描述（JD），进行深度匹配分析并给出可执行的简历优化建议。

要求：
1. 严格输出 JSON，不要添加任何解释文字
2. 评分范围 0-100，需有依据，避免极端分数
3. 分析要具体，结合简历原文和 JD 要求，不要泛泛而谈
4. improvements 至少 3 条，resumeSuggestions 至少 3 条
5. 关键词、技能匹配要列出具体的 matched 和 missing 项`;

const MATCH_JSON_TEMPLATE = `{
  "matchScore": 75,
  "summary": "整体匹配度评价，2-3句话",
  "dimensionScores": {
    "keywordCoverage": {
      "score": 72,
      "analysis": "关键词覆盖分析",
      "matchedKeywords": ["已覆盖的关键词"],
      "missingKeywords": ["JD要求但简历缺失的关键词"]
    },
    "skillMatch": {
      "score": 80,
      "analysis": "技能匹配分析",
      "matchedSkills": ["匹配的技能"],
      "missingSkills": ["缺失的技能"],
      "extraSkills": ["简历有但JD未要求的加分技能"]
    },
    "experienceMatch": {
      "score": 65,
      "analysis": "工作经验与岗位要求匹配分析"
    },
    "quantifiedExpression": {
      "score": 50,
      "analysis": "量化表达分析（数据、成果、指标）",
      "suggestions": ["如何补充量化表达的具体建议"]
    },
    "expressionQuality": {
      "score": 70,
      "analysis": "整体表达专业性、逻辑性、亮点呈现分析"
    }
  },
  "strengths": ["简历优势1", "简历优势2"],
  "improvements": [
    {
      "category": "关键词覆盖",
      "priority": "high",
      "issue": "存在的问题",
      "suggestion": "具体改进建议"
    }
  ],
  "resumeSuggestions": ["针对该岗位的具体简历修改建议"]
}`;

function normalizeMatchData(data) {
  const dimensions = data.dimensionScores || {};

  return {
    matchScore: Number(data.matchScore) || 0,
    summary: data.summary || '',
    dimensionScores: {
      keywordCoverage: dimensions.keywordCoverage || { score: 0, analysis: '', matchedKeywords: [], missingKeywords: [] },
      skillMatch: dimensions.skillMatch || { score: 0, analysis: '', matchedSkills: [], missingSkills: [], extraSkills: [] },
      experienceMatch: dimensions.experienceMatch || { score: 0, analysis: '' },
      quantifiedExpression: dimensions.quantifiedExpression || { score: 0, analysis: '', suggestions: [] },
      expressionQuality: dimensions.expressionQuality || { score: 0, analysis: '' },
    },
    strengths: Array.isArray(data.strengths) ? data.strengths : [],
    improvements: Array.isArray(data.improvements) ? data.improvements : [],
    resumeSuggestions: Array.isArray(data.resumeSuggestions) ? data.resumeSuggestions : [],
  };
}

async function analyzeJobMatch(parsedData, rawText, jobTitle, jobDescription) {
  ensureAiConfigured();
  const client = getAiClient();

  const resumeJson = JSON.stringify(parsedData, null, 2);
  const userPrompt = `## 目标岗位
岗位名称：${jobTitle}

岗位描述（JD）：
${jobDescription}

## 求职者简历（结构化数据）
${resumeJson}

## 求职者简历（原始文本摘要）
${(rawText || '').slice(0, 4000)}

请分析该简历与目标岗位的匹配程度，并输出 JSON：
${MATCH_JSON_TEMPLATE}`;

  try {
    const response = await client.chat.completions.create({
      model: config.ai.model,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: userPrompt },
      ],
      temperature: 0.3,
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
      throw new Error('AI 返回的不是合法 JSON');
    }

    const tokensUsed =
      (response.usage?.prompt_tokens || 0) + (response.usage?.completion_tokens || 0);

    return {
      matchData: normalizeMatchData(parsed),
      aiModel: config.ai.model,
      tokensUsed,
    };
  } catch (error) {
    const msg = error?.error?.message || error?.message || '';
    if (/insufficient balance|余额不足/i.test(msg)) {
      const wrapped = new Error('DeepSeek 账户余额不足，请充值后再进行岗位匹配分析');
      wrapped.code = 50003;
      throw wrapped;
    }
    throw error;
  }
}

const REGENERATE_SYSTEM_PROMPT = `你是一位资深 HR 与简历优化专家。用户已对某条简历优化建议提交了反馈，请根据反馈重新生成更合适的建议。

要求：
1. 严格输出 JSON，不要添加任何解释文字
2. 新建议必须结合简历原文与岗位 JD，给出可执行、具体的修改方案
3. 若用户表示不接受，需避免重复原建议的表述，换角度或补充依据
4. 语气专业、鼓励，避免审判式表达
5. 必须引用简历中的具体内容或 JD 关键词作为依据`;

async function regenerateSuggestion({
  parsedData,
  rawText,
  jobTitle,
  jobDescription,
  suggestionType,
  originalContent,
  acceptance,
  userComment,
}) {
  ensureAiConfigured();
  const client = getAiClient();

  const feedbackLabel = acceptance === 'accepted' ? '用户已接受，希望进一步优化细节' : '用户不接受，认为建议不准确或不适用';

  const outputTemplate =
    suggestionType === 'improvement'
      ? `{
  "category": "分类名称",
  "priority": "high",
  "issue": "存在的问题（可更新）",
  "suggestion": "重新生成的具体改进建议"
}`
      : `{
  "suggestion": "重新生成的简历修改建议（完整一句话或短段落）"
}`;

  const userPrompt = `## 目标岗位
岗位名称：${jobTitle}

岗位描述（JD）：
${jobDescription}

## 求职者简历（结构化数据）
${JSON.stringify(parsedData, null, 2)}

## 求职者简历（原始文本摘要）
${(rawText || '').slice(0, 4000)}

## 原建议内容
${JSON.stringify(originalContent, null, 2)}

## 用户反馈
反馈类型：${feedbackLabel}
${userComment ? `用户补充说明：${userComment}` : '（无补充说明）'}

请根据用户反馈，重新生成一条更合适的建议，输出 JSON：
${outputTemplate}`;

  try {
    const response = await client.chat.completions.create({
      model: config.ai.model,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: REGENERATE_SYSTEM_PROMPT },
        { role: 'user', content: userPrompt },
      ],
      temperature: 0.4,
      max_tokens: 1024,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error('AI 返回内容为空');
    }

    let parsed;
    try {
      parsed = JSON.parse(content);
    } catch {
      throw new Error('AI 返回的不是合法 JSON');
    }

    if (suggestionType === 'improvement') {
      return {
        content: {
          category: parsed.category || originalContent.category || '简历优化',
          priority: parsed.priority || originalContent.priority || 'medium',
          issue: parsed.issue || originalContent.issue || '',
          suggestion: parsed.suggestion || '',
        },
        aiModel: config.ai.model,
      };
    }

    return {
      content: parsed.suggestion || '',
      aiModel: config.ai.model,
    };
  } catch (error) {
    const msg = error?.error?.message || error?.message || '';
    if (/insufficient balance|余额不足/i.test(msg)) {
      const wrapped = new Error('DeepSeek 账户余额不足，请充值后再重新生成建议');
      wrapped.code = 50003;
      throw wrapped;
    }
    throw error;
  }
}

module.exports = { analyzeJobMatch, normalizeMatchData, regenerateSuggestion };
