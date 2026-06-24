import { useEffect, useState } from 'react';
import { Alert, Button, Spin } from 'antd';
import { useNavigate } from 'react-router-dom';
import PdfUploader from '@/components/resume/PdfUploader';
import AnalysisProgress from '@/components/resume/AnalysisProgress';
import { useAnalysisPolling } from '@/hooks/useAnalysisPolling';

export default function UploadPage() {
  const navigate = useNavigate();
  const [taskId, setTaskId] = useState<number | null>(null);
  const [filename, setFilename] = useState('');
  const { status, data, error, isPolling } = useAnalysisPolling(taskId);

  useEffect(() => {
    if (status === 'completed' && data?.taskId) {
      const timer = setTimeout(() => {
        navigate(`/analysis/${data.taskId}`);
      }, 800);
      return () => clearTimeout(timer);
    }
  }, [status, data, navigate]);

  const handleUploaded = (result: { taskId: number; filename: string }) => {
    setTaskId(result.taskId);
    setFilename(result.filename);
  };

  const handleReset = () => {
    setTaskId(null);
    setFilename('');
  };

  return (
    <div>
      <div className="page-header">
        <h2>上传简历</h2>
        <p>支持 PDF 格式，文件大小不超过 10MB，上传后自动解析</p>
      </div>

      {!taskId ? (
        <PdfUploader onUploaded={handleUploaded} />
      ) : (
        <div>
          <AnalysisProgress status={status} filename={filename} />

          {isPolling && (
            <div style={{ textAlign: 'center', marginTop: 24 }}>
              <Spin tip="正在解析简历，请稍候..." />
            </div>
          )}

          {error && (
            <Alert
              type="error"
              message={error}
              showIcon
              style={{ marginTop: 24 }}
              action={
                <Button size="small" onClick={handleReset}>
                  重新上传
                </Button>
              }
            />
          )}

          {status === 'completed' && (
            <Alert
              type="success"
              message="解析完成，正在跳转详情页..."
              showIcon
              style={{ marginTop: 24 }}
            />
          )}
        </div>
      )}
    </div>
  );
}
