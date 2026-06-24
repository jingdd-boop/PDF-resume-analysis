import { useEffect, useState } from 'react';
import { Card, Col, Row, Statistic, Button } from 'antd';
import { UploadOutlined, FileSearchOutlined, TrophyOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import { resumeApi } from '@/api/resume';
import type { DashboardStats } from '@/types/resume';

export default function DashboardPage() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [stats, setStats] = useState<DashboardStats>({
    totalResumes: 0,
    parsedResumes: 0,
    monthlyUploads: 0,
  });

  useEffect(() => {
    resumeApi.stats().then((res) => setStats(res.data)).catch(() => {});
  }, []);

  return (
    <div>
      <div className="page-header">
        <h2>欢迎回来，{user?.nickname || user?.email}</h2>
        <p>上传 PDF 简历，获取 AI 智能分析与评分</p>
      </div>

      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={8}>
          <Card className="neu-card">
            <Statistic title="已分析简历" value={stats.parsedResumes} prefix={<FileSearchOutlined />} />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card className="neu-card">
            <Statistic title="总上传数" value={stats.totalResumes} suffix="份" prefix={<TrophyOutlined />} />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card className="neu-card">
            <Statistic title="本月上传" value={stats.monthlyUploads} prefix={<UploadOutlined />} />
          </Card>
        </Col>
      </Row>

      <Card className="neu-card" title="快速开始">
        <p className="neu-muted" style={{ marginBottom: 16 }}>
          支持 PDF 格式简历，系统将自动解析并进行智能分析。
        </p>
        <Button type="primary" icon={<UploadOutlined />} onClick={() => navigate('/upload')}>
          上传简历
        </Button>
      </Card>
    </div>
  );
}
