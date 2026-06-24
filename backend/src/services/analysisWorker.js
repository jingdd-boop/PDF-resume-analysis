const fs = require('fs');
const path = require('path');
const { Resume, AnalysisTask, AnalysisResult } = require('../models');
const { extractText, isTextValid } = require('./pdfExtractor');
const { preprocessText } = require('./textPreprocessor');
const { parseWithAI } = require('./aiParser');

const taskQueue = [];
let isProcessing = false;

function enqueueTask(taskId) {
  taskQueue.push(taskId);
  processQueue();
}

async function processQueue() {
  if (isProcessing) return;
  isProcessing = true;

  while (taskQueue.length > 0) {
    const taskId = taskQueue.shift();
    try {
      await processTask(taskId);
    } catch (error) {
      console.error(`[Worker] Task ${taskId} failed:`, error.message);
    }
  }

  isProcessing = false;
}

async function processTask(taskId) {
  const task = await AnalysisTask.findByPk(taskId);
  if (!task || task.status === 'completed') return;

  await task.update({
    status: 'processing',
    started_at: new Date(),
    error_message: null,
  });

  try {
    const resume = await Resume.findByPk(task.resume_id);
    if (!resume) {
      throw new Error('简历记录不存在');
    }

    await resume.update({ status: 'parsing' });

    const { text, pageCount } = await extractText(resume.file_path);

    if (pageCount > 0 && resume.page_count === 0) {
      await resume.update({ page_count: pageCount });
    }

    if (!isTextValid(text)) {
      throw new Error('无法从 PDF 中提取有效文本，请上传可复制文本的 PDF 文件');
    }

    const cleanText = preprocessText(text);
    await resume.update({ raw_text: cleanText });

    const { parsedData, aiModel, tokensUsed } = await parseWithAI(cleanText);

    await AnalysisResult.destroy({ where: { task_id: task.id } });
    await AnalysisResult.create({
      task_id: task.id,
      parsed_data: parsedData,
      extract_method: 'pdf-parse',
      ai_model: aiModel,
      ai_tokens_used: tokensUsed,
    });

    await resume.update({ status: 'parsed' });
    await task.update({
      status: 'completed',
      completed_at: new Date(),
    });

    console.log(`[Worker] Task ${taskId} completed`);
  } catch (error) {
    const resume = await Resume.findByPk(task.resume_id);

    await task.update({
      status: 'failed',
      error_message: error.message,
      completed_at: new Date(),
    });

    if (resume) {
      await resume.update({ status: 'failed' });
    }

    console.error(`[Worker] Task ${taskId} error:`, error.message);
  }
}

async function retryTask(taskId, userId) {
  const task = await AnalysisTask.findOne({
    where: { id: taskId, user_id: userId },
  });

  if (!task) {
    const error = new Error('分析任务不存在');
    error.code = 40401;
    throw error;
  }

  if (task.status !== 'failed') {
    const existingResult = await AnalysisResult.findOne({ where: { task_id: task.id } });
    const isFallbackResult = existingResult?.ai_model?.startsWith('fallback-regex');

    if (!(task.status === 'completed' && isFallbackResult)) {
      const error = new Error('仅失败的任务或降级解析结果可以重试');
      error.code = 40001;
      throw error;
    }
  }

  if (task.retry_count >= 3) {
    const error = new Error('已达到最大重试次数');
    error.code = 40001;
    throw error;
  }

  const resume = await Resume.findByPk(task.resume_id);
  if (resume) {
    await resume.update({ status: 'pending' });
  }

  await task.update({
    status: 'queued',
    error_message: null,
    started_at: null,
    completed_at: null,
    retry_count: task.retry_count + 1,
  });

  enqueueTask(task.id);
  return task;
}

function deleteResumeFile(filePath) {
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    const dir = path.dirname(filePath);
    if (fs.existsSync(dir) && fs.readdirSync(dir).length === 0) {
      fs.rmdirSync(dir);
    }
  } catch (error) {
    console.warn('[Worker] Failed to delete file:', error.message);
  }
}

module.exports = {
  enqueueTask,
  processTask,
  retryTask,
  deleteResumeFile,
};
