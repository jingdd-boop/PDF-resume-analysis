import { useEffect, useState } from 'react';
import { Button, Form, Input, Spin, message } from 'antd';
import { MinusCircleOutlined, PlusOutlined, ThunderboltOutlined } from '@ant-design/icons';
import { analysisApi } from '@/api/resume';
import JobMatchResultCard from '@/components/resume/JobMatchResultCard';
import type { JobInput, JobMatchResult } from '@/types/resume';
import '@/assets/styles/job-match.css';

interface JobMatchPanelProps {
  taskId: number;
}

interface JobFormValues {
  jobs: JobInput[];
}

export default function JobMatchPanel({ taskId }: JobMatchPanelProps) {
  const [form] = Form.useForm<JobFormValues>();
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [results, setResults] = useState<JobMatchResult[]>([]);

  const loadResults = async () => {
    setFetching(true);
    try {
      const res = await analysisApi.listJobMatches(taskId);
      setResults(res.data);
    } catch (error) {
      message.error(error instanceof Error ? error.message : '加载匹配记录失败');
    } finally {
      setFetching(false);
    }
  };

  useEffect(() => {
    loadResults();
  }, [taskId]);

  const handleAnalyze = async (values: JobFormValues) => {
    const jobs = values.jobs.filter((j) => j.jobTitle?.trim() && j.jobDescription?.trim());
    if (jobs.length === 0) {
      message.warning('请至少填写一个岗位信息');
      return;
    }

    setLoading(true);
    try {
      const res = await analysisApi.createJobMatches(taskId, jobs);
      message.success(`已完成 ${res.data.length} 个岗位的匹配分析`);
      form.resetFields();
      form.setFieldsValue({ jobs: [{ jobTitle: '', jobDescription: '' }] });
      await loadResults();
    } catch (error) {
      message.error(error instanceof Error ? error.message : '分析失败');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (matchId: number) => {
    try {
      await analysisApi.deleteJobMatch(taskId, matchId);
      message.success('已删除');
      setResults((prev) => prev.filter((r) => r.id !== matchId));
    } catch (error) {
      message.error(error instanceof Error ? error.message : '删除失败');
    }
  };

  return (
    <div className="job-match-panel">
      <h3 className="job-match-panel__title">岗位匹配分析</h3>

      <div className="job-match-panel__hint">
        填写目标岗位信息，AI 将从关键词覆盖、技能匹配、经验匹配、量化表达、表达质量等维度分析契合度，并给出优化建议。
      </div>

      <Form
        form={form}
        onFinish={handleAnalyze}
        initialValues={{ jobs: [{ jobTitle: '', jobDescription: '' }] }}
        layout="vertical"
      >
        <Form.List name="jobs">
          {(fields, { add, remove }) => (
            <>
              {fields.map((field, index) => (
                <div key={field.key} className="job-match-form-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
                    <strong style={{ color: '#2d3748' }}>岗位 {index + 1}</strong>
                    {fields.length > 1 && (
                      <MinusCircleOutlined
                        onClick={() => remove(field.name)}
                        style={{ color: '#e53e3e', cursor: 'pointer' }}
                      />
                    )}
                  </div>
                  <Form.Item
                    {...field}
                    name={[field.name, 'jobTitle']}
                    label="岗位名称"
                    rules={[{ required: true, message: '请输入岗位名称' }]}
                  >
                    <Input placeholder="例如：高级前端工程师" maxLength={200} />
                  </Form.Item>
                  <Form.Item
                    {...field}
                    name={[field.name, 'jobDescription']}
                    label="岗位描述（JD）"
                    rules={[
                      { required: true, message: '请输入岗位描述' },
                      { min: 20, message: '岗位描述至少 20 字' },
                    ]}
                  >
                    <Input.TextArea
                      rows={5}
                      placeholder="粘贴岗位职责、任职要求、技能要求等..."
                      showCount
                      maxLength={5000}
                    />
                  </Form.Item>
                </div>
              ))}
              <div style={{ display: 'flex', gap: 12, marginBottom: 8, flexWrap: 'wrap' }}>
                {fields.length < 5 && (
                  <Button
                    type="default"
                    onClick={() => add()}
                    icon={<PlusOutlined />}
                    style={{
                      borderRadius: 12,
                      border: 'none',
                      background: '#f5f7fb',
                      boxShadow: '4px 4px 8px #e4eaf2, -4px -4px 8px #ffffff',
                    }}
                  >
                    添加岗位
                  </Button>
                )}
                <Button
                  type="primary"
                  htmlType="submit"
                  icon={<ThunderboltOutlined />}
                  loading={loading}
                  className="job-match-btn-primary"
                >
                  开始匹配分析
                </Button>
              </div>
            </>
          )}
        </Form.List>
      </Form>

      {fetching ? (
        <div style={{ textAlign: 'center', padding: 32 }}>
          <Spin />
        </div>
      ) : results.length > 0 ? (
        <div>
          <h4 className="job-match-results-title">分析结果（{results.length}）</h4>
          {results.map((result) => (
            <JobMatchResultCard key={result.id} result={result} onDelete={handleDelete} />
          ))}
        </div>
      ) : (
        <div className="job-match-panel__hint" style={{ textAlign: 'center' }}>
          暂无分析记录，填写上方岗位信息后开始分析
        </div>
      )}
    </div>
  );
}
