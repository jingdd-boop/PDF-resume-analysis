import { useState } from 'react';
import { Upload, message } from 'antd';
import type { UploadProps } from 'antd';
import { InboxOutlined } from '@ant-design/icons';
import { resumeApi } from '@/api/resume';

const { Dragger } = Upload;

interface PdfUploaderProps {
  onUploaded: (result: { resumeId: number; taskId: number; filename: string }) => void;
  disabled?: boolean;
}

export default function PdfUploader({ onUploaded, disabled }: PdfUploaderProps) {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  const customRequest: UploadProps['customRequest'] = async (options) => {
    const { file, onSuccess, onError } = options;
    const uploadFile = file as File;

    if (uploadFile.type !== 'application/pdf') {
      message.error('仅支持 PDF 文件');
      onError?.(new Error('仅支持 PDF 文件'));
      return;
    }

    if (uploadFile.size > 10 * 1024 * 1024) {
      message.error('文件大小不能超过 10MB');
      onError?.(new Error('文件大小不能超过 10MB'));
      return;
    }

    setUploading(true);
    setProgress(0);

    try {
      const res = await resumeApi.upload(uploadFile, setProgress);
      message.success('上传成功，正在解析');
      onSuccess?.(res.data);
      onUploaded({
        resumeId: res.data.resumeId,
        taskId: res.data.taskId,
        filename: res.data.filename,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : '上传失败';
      message.error(msg);
      onError?.(err as Error);
    } finally {
      setUploading(false);
    }
  };

  return (
    <Dragger
      className="neu-uploader"
      name="file"
      multiple={false}
      accept=".pdf,application/pdf"
      showUploadList={false}
      disabled={disabled || uploading}
      customRequest={customRequest}
    >
      <p className="ant-upload-drag-icon">
        <InboxOutlined />
      </p>
      <p className="ant-upload-text">
        {uploading ? `正在上传... ${progress}%` : '点击或拖拽 PDF 文件到此区域上传'}
      </p>
      <p className="ant-upload-hint">仅支持 PDF 格式，单个文件不超过 10MB</p>
    </Dragger>
  );
}
