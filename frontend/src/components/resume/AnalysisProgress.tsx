import { Steps } from 'antd';
import type { TaskStatus } from '@/types/resume';

interface AnalysisProgressProps {
  status: TaskStatus | null;
  filename?: string;
}

export default function AnalysisProgress({ status, filename }: AnalysisProgressProps) {
  let current = 0;

  if (status === 'queued') current = 1;
  if (status === 'processing') current = 2;
  if (status === 'completed') current = 3;
  if (status === 'failed') current = 2;

  const items = [
    { title: '上传完成', description: filename },
    { title: '排队中', description: status === 'queued' ? '等待处理' : undefined },
    {
      title: '解析中',
      description: status === 'processing' ? '正在提取文本并结构化' : undefined,
      status: status === 'failed' ? ('error' as const) : undefined,
    },
    {
      title: '完成',
      status: status === 'failed' ? ('error' as const) : undefined,
    },
  ];

  return <Steps className="neu-steps" current={current} items={items} style={{ marginTop: 24 }} />;
}
