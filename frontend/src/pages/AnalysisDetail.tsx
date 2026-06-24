import { useEffect, useState } from 'react';
import { Alert, Button, Card, Spin, Tag, message } from 'antd';
import { useNavigate, useParams } from 'react-router-dom';
import dayjs from 'dayjs';
import { analysisApi } from '@/api/resume';
import ResumeBasicInfo from '@/components/resume/ResumeBasicInfo';
import ExperienceTimeline from '@/components/resume/ExperienceTimeline';
import SkillTags from '@/components/resume/SkillTags';
import JobMatchPanel from '@/components/resume/JobMatchPanel';
import type { AnalysisTaskDetail } from '@/types/resume';

export default function AnalysisDetailPage() {
  const { taskId } = useParams<{ taskId: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [retrying, setRetrying] = useState(false);
  const [data, setData] = useState<AnalysisTaskDetail | null>(null);

  const fetchDetail = async () => {
    if (!taskId) return;

    setLoading(true);
    try {
      const res = await analysisApi.detail(Number(taskId));
      setData(res.data);
    } catch (error) {
      message.error(error instanceof Error ? error.message : '加载失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDetail();
  }, [taskId]);

  const handleRetry = async () => {
    if (!taskId) return;

    setRetrying(true);
    try {
      await analysisApi.retry(Number(taskId));
      message.success('已重新解析，请稍候...');
      setTimeout(fetchDetail, 2000);
    } catch (error) {
      message.error(error instanceof Error ? error.message : '重试失败');
    } finally {
      setRetrying(false);
    }
  };

  if (loading) {
    return (
      <div className="neu-loading" style={{ minHeight: 200 }}>
        <Spin size="large" />
      </div>
    );
  }

  if (!data) {
    return <Alert type="error" message="分析记录不存在" />;
  }

  if (data.status === 'failed') {
    return (
      <div>
        <Alert
          type="error"
          message="解析失败"
          description={data.errorMessage || '未知错误'}
          showIcon
          action={
            <Button loading={retrying} onClick={handleRetry}>
              重试
            </Button>
          }
        />
        <Button style={{ marginTop: 16 }} onClick={() => navigate('/history')}>
          返回历史记录
        </Button>
      </div>
    );
  }

  if (data.status !== 'completed' || !data.parsedData) {
    return (
      <div className="neu-loading" style={{ minHeight: 200 }}>
        <Spin tip="解析进行中，请稍后刷新..." />
      </div>
    );
  }

  const { parsedData } = data;
  const isFallback = data.aiModel?.startsWith('fallback-regex');
  const isBalanceFallback = data.aiModel?.includes('余额不足');
  const hasStructuredData =
    parsedData.workExperience.length > 0 || parsedData.education.length > 0;

  return (
    <div>
      <div className="page-header">
        <h2>{parsedData.basicInfo.name || data.filename || '简历解析详情'}</h2>
        <p>
          上传时间：{dayjs(data.createdAt).format('YYYY-MM-DD HH:mm')}
          {data.aiModel && (
            <>
              {' '}
              · 解析模式：
              <Tag color={isFallback ? 'orange' : 'green'}>
                {isFallback ? '规则降级' : data.aiModel}
              </Tag>
            </>
          )}
        </p>
      </div>

      {isFallback && (
        <Alert
          type="warning"
          showIcon
          style={{ marginBottom: 24 }}
          message={isBalanceFallback ? 'AI 账户余额不足，当前为降级解析' : '当前为规则降级解析，结果不完整'}
          description={
            isBalanceFallback ? (
              <>
                DeepSeek 账户余额不足，系统已自动降级为规则解析，只能提取少量字段。
                请前往{' '}
                <a href="https://platform.deepseek.com/top_up" target="_blank" rel="noreferrer">
                  DeepSeek 充值页面
                </a>{' '}
                充值后，点击下方「重新 AI 解析」即可获取完整结构化结果。
              </>
            ) : (
              <>
                检测到未配置有效的 AI API Key，系统仅能通过正则提取邮箱、手机、技能关键词等少量字段，
                无法识别完整的工作经历和教育背景。请在 <code>backend/.env</code> 中配置{' '}
                <code>AI_API_KEY</code> 并重启后端，然后点击下方「重新 AI 解析」。
              </>
            )
          }
          action={
            <Button type="primary" loading={retrying} onClick={handleRetry}>
              重新 AI 解析
            </Button>
          }
        />
      )}

      {!isFallback && !hasStructuredData && (
        <Alert
          type="info"
          showIcon
          style={{ marginBottom: 24 }}
          message="结构化字段较少"
          description="AI 已完成解析，但未从简历中识别到工作经历或教育背景，可能是 PDF 文本提取不完整，建议检查 PDF 是否为可复制文本格式。"
        />
      )}

      <div className="neu-page-grid">
        <ResumeBasicInfo basicInfo={parsedData.basicInfo} />

        {parsedData.summary && (
          <Card className="neu-card" title="个人简介">{parsedData.summary}</Card>
        )}

        <ExperienceTimeline
          workExperience={parsedData.workExperience}
          education={parsedData.education}
        />

        {!parsedData.workExperience.length && !parsedData.education.length && (
          <Card className="neu-card" title="工作与教育经历">
            <p className="neu-muted" style={{ margin: 0 }}>暂无识别到相关经历</p>
          </Card>
        )}

        <SkillTags skills={parsedData.skills} />

        {parsedData.projects.length > 0 && (
          <Card className="neu-card" title="项目经验">
            {parsedData.projects.map((project) => (
              <div key={project.name} style={{ marginBottom: 16 }}>
                <strong>{project.name}</strong>
                {project.role && <span> · {project.role}</span>}
                {project.description && <div style={{ marginTop: 4 }}>{project.description}</div>}
              </div>
            ))}
          </Card>
        )}

        <JobMatchPanel taskId={data.taskId} />
      </div>
    </div>
  );
}
