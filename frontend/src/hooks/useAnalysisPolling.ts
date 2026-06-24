import { useCallback, useEffect, useRef, useState } from 'react';
import { analysisApi } from '@/api/resume';
import type { AnalysisTaskDetail, TaskStatus } from '@/types/resume';

const POLL_INTERVAL = 2000;
const MAX_POLLS = 60;

export function useAnalysisPolling(taskId: number | null) {
  const [status, setStatus] = useState<TaskStatus | null>(null);
  const [data, setData] = useState<AnalysisTaskDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPolling, setIsPolling] = useState(false);
  const pollCount = useRef(0);

  const stopPolling = useCallback(() => {
    setIsPolling(false);
  }, []);

  useEffect(() => {
    if (!taskId) return;

    pollCount.current = 0;
    setIsPolling(true);
    setError(null);
    setStatus(null);
    setData(null);

    let timer: ReturnType<typeof setTimeout> | null = null;
    let cancelled = false;

    const poll = async () => {
      if (cancelled) return;

      try {
        const res = await analysisApi.detail(taskId);
        if (cancelled) return;

        setData(res.data);
        setStatus(res.data.status);

        if (res.data.status === 'completed' || res.data.status === 'failed') {
          setIsPolling(false);
          if (res.data.status === 'failed') {
            setError(res.data.errorMessage || '解析失败');
          }
          return;
        }

        pollCount.current += 1;
        if (pollCount.current >= MAX_POLLS) {
          setIsPolling(false);
          setError('解析超时，请稍后在历史记录中查看');
          return;
        }

        timer = setTimeout(poll, POLL_INTERVAL);
      } catch (err) {
        if (cancelled) return;
        setIsPolling(false);
        setError(err instanceof Error ? err.message : '查询失败');
      }
    };

    poll();

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [taskId]);

  return { status, data, error, isPolling, stopPolling };
}
