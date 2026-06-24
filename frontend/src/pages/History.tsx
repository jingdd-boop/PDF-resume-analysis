import { useEffect, useState } from 'react';
import { Button, Popconfirm, Space, Table, Tag, message } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import { analysisApi, resumeApi } from '@/api/resume';
import type { AnalysisTaskDetail, TaskStatus } from '@/types/resume';

const statusMap: Record<TaskStatus, { color: string; text: string }> = {
  queued: { color: 'default', text: '排队中' },
  processing: { color: 'processing', text: '解析中' },
  completed: { color: 'success', text: '已完成' },
  failed: { color: 'error', text: '失败' },
};

export default function HistoryPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<AnalysisTaskDetail[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const fetchData = async (currentPage = page) => {
    setLoading(true);
    try {
      const res = await analysisApi.list({ page: currentPage, pageSize });
      setData(res.data.list);
      setTotal(res.data.total);
    } catch (error) {
      message.error(error instanceof Error ? error.message : '加载失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData(page);
  }, [page]);

  const handleRetry = async (taskId: number) => {
    try {
      await analysisApi.retry(taskId);
      message.success('已重新加入解析队列');
      fetchData(page);
    } catch (error) {
      message.error(error instanceof Error ? error.message : '重试失败');
    }
  };

  const handleDelete = async (resumeId: number) => {
    try {
      await resumeApi.remove(resumeId);
      message.success('删除成功');
      fetchData(page);
    } catch (error) {
      message.error(error instanceof Error ? error.message : '删除失败');
    }
  };

  const columns: ColumnsType<AnalysisTaskDetail> = [
    {
      title: '文件名',
      dataIndex: 'filename',
      ellipsis: true,
      render: (value) => value || '-',
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 100,
      render: (status: TaskStatus) => {
        const item = statusMap[status];
        return <Tag color={item.color}>{item.text}</Tag>;
      },
    },
    {
      title: '姓名',
      width: 100,
      render: (_, record) => record.parsedData?.basicInfo?.name || '-',
    },
    {
      title: '上传时间',
      dataIndex: 'createdAt',
      width: 180,
      render: (value) => dayjs(value).format('YYYY-MM-DD HH:mm'),
    },
    {
      title: '操作',
      width: 200,
      render: (_, record) => (
        <Space>
          {record.status === 'completed' && (
            <Button type="link" onClick={() => navigate(`/analysis/${record.taskId}`)}>
              查看
            </Button>
          )}
          {record.status === 'failed' && (
            <Button type="link" onClick={() => handleRetry(record.taskId)}>
              重试
            </Button>
          )}
          <Popconfirm title="确认删除该简历？" onConfirm={() => handleDelete(record.resumeId)}>
            <Button type="link" danger>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h2>历史记录</h2>
        <p>查看所有简历上传与解析记录</p>
      </div>

      <Table
        className="neu-table"
        rowKey="taskId"
        loading={loading}
        columns={columns}
        dataSource={data}
        pagination={{
          current: page,
          pageSize,
          total,
          onChange: setPage,
          showTotal: (t) => `共 ${t} 条`,
        }}
      />
    </div>
  );
}
