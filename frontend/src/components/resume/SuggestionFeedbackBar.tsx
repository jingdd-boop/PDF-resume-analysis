import { useState } from 'react';
import { CheckOutlined, CloseOutlined, ReloadOutlined } from '@ant-design/icons';
import { Input, message } from 'antd';
import { analysisApi } from '@/api/resume';
import type { JobMatchData, SuggestionAcceptance } from '@/types/resume';

interface SuggestionFeedbackBarProps {
  taskId: number;
  matchId: number;
  targetKey: string;
  value?: SuggestionAcceptance;
  onChange?: (targetKey: string, acceptance: SuggestionAcceptance) => void;
  onRegenerated?: (targetKey: string, matchData: JobMatchData) => void;
}

function parseTargetKey(targetKey: string) {
  const improvementMatch = targetKey.match(/^improvements\[(\d+)\]$/);
  if (improvementMatch) {
    return { suggestionType: 'improvement' as const, targetIndex: Number(improvementMatch[1]) };
  }

  const resumeMatch = targetKey.match(/^resumeSuggestions\[(\d+)\]$/);
  if (resumeMatch) {
    return {
      suggestionType: 'resume_suggestion' as const,
      targetIndex: Number(resumeMatch[1]),
    };
  }

  return null;
}

export default function SuggestionFeedbackBar({
  taskId,
  matchId,
  targetKey,
  value,
  onChange,
  onRegenerated,
}: SuggestionFeedbackBarProps) {
  const [submitting, setSubmitting] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [userComment, setUserComment] = useState('');

  const handleSelect = async (acceptance: SuggestionAcceptance) => {
    if (submitting) return;

    const parsed = parseTargetKey(targetKey);
    if (!parsed) return;

    setSubmitting(true);
    try {
      await analysisApi.submitSuggestionFeedback(taskId, matchId, {
        suggestionType: parsed.suggestionType,
        targetIndex: parsed.targetIndex,
        acceptance,
      });
      onChange?.(targetKey, acceptance);
      if (acceptance !== 'rejected') {
        setUserComment('');
      }
    } catch (error) {
      message.error(error instanceof Error ? error.message : '反馈提交失败');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegenerate = async () => {
    if (regenerating || !value) return;

    const parsed = parseTargetKey(targetKey);
    if (!parsed) return;

    setRegenerating(true);
    try {
      const res = await analysisApi.regenerateSuggestion(taskId, matchId, {
        suggestionType: parsed.suggestionType,
        targetIndex: parsed.targetIndex,
        userComment: userComment.trim() || undefined,
      });
      onRegenerated?.(targetKey, res.data.matchData);
      setUserComment('');
      message.success('已根据你的反馈重新生成建议');
    } catch (error) {
      message.error(error instanceof Error ? error.message : '重新生成失败');
    } finally {
      setRegenerating(false);
    }
  };

  return (
    <div className="job-match-feedback">
      <span className="job-match-feedback__label">是否接受此建议？</span>
      <div className="job-match-feedback__actions">
        <button
          type="button"
          className={`job-match-feedback__btn job-match-feedback__btn--accept${
            value === 'accepted' ? ' job-match-feedback__btn--active' : ''
          }`}
          disabled={submitting || regenerating}
          onClick={() => handleSelect('accepted')}
        >
          <CheckOutlined />
          接受
        </button>
        <button
          type="button"
          className={`job-match-feedback__btn job-match-feedback__btn--reject${
            value === 'rejected' ? ' job-match-feedback__btn--active' : ''
          }`}
          disabled={submitting || regenerating}
          onClick={() => handleSelect('rejected')}
        >
          <CloseOutlined />
          不接受
        </button>
      </div>

      {value === 'rejected' && (
        <div className="job-match-feedback__regenerate">
          <Input.TextArea
            value={userComment}
            onChange={(e) => setUserComment(e.target.value)}
            placeholder="可选：说明为什么不接受，或你希望 AI 如何调整（如：我已有相关经历、建议太笼统等）"
            rows={2}
            maxLength={500}
            showCount
            className="job-match-feedback__comment"
          />
          <button
            type="button"
            className="job-match-feedback__btn job-match-feedback__btn--regenerate"
            disabled={regenerating}
            onClick={handleRegenerate}
          >
            <ReloadOutlined spin={regenerating} />
            {regenerating ? '正在重新生成...' : '根据反馈重新生成'}
          </button>
        </div>
      )}
    </div>
  );
}
