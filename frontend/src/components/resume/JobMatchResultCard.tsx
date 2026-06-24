import { useEffect, useRef, useState } from 'react';
import { Button, Collapse, Progress, message } from 'antd';
import {
  AlertOutlined,
  BulbOutlined,
  CheckCircleOutlined,
  DownloadOutlined,
  FireOutlined,
  RiseOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import SuggestionFeedbackBar from '@/components/resume/SuggestionFeedbackBar';
import type { JobMatchData, JobMatchImprovement, JobMatchResult, SuggestionAcceptance, SuggestionFeedbackMap } from '@/types/resume';
import '@/assets/styles/job-match.css';
import { exportElementToPdf } from '@/utils/exportPdf';

const DIMENSION_LABELS: Record<string, string> = {
  keywordCoverage: '关键词覆盖',
  skillMatch: '技能匹配',
  experienceMatch: '经验匹配',
  quantifiedExpression: '量化表达',
  expressionQuality: '表达质量',
};

function scoreColor(score: number) {
  if (score >= 80) return '#38a169';
  if (score >= 60) return '#5b7cfa';
  if (score >= 40) return '#dd6b20';
  return '#e53e3e';
}

function getFocusItems(matchData: JobMatchData) {
  const dimensionItems = Object.entries(matchData.dimensionScores).map(([key, dim]) => ({
    key,
    label: DIMENSION_LABELS[key] || key,
    ...dim,
  }));

  const weakDimensions = dimensionItems
    .filter((d) => d.score < 70)
    .sort((a, b) => a.score - b.score);

  const highPriority = matchData.improvements.filter((i) => i.priority === 'high');

  const missingKeywords = [
    ...new Set(
      dimensionItems.flatMap((d) => d.missingKeywords || [])
    ),
  ].slice(0, 8);

  const missingSkills = [
    ...new Set(
      dimensionItems.flatMap((d) => d.missingSkills || [])
    ),
  ].slice(0, 8);

  return { weakDimensions, highPriority, missingKeywords, missingSkills };
}

function PriorityBadge({ priority }: { priority: string }) {
  const label =
    priority === 'high' ? '高优先级' : priority === 'medium' ? '中优先级' : '低优先级';
  return (
    <span className={`job-match-improvement__priority job-match-improvement__priority--${priority}`}>
      {label}
    </span>
  );
}

function ImprovementCard({
  item,
  taskId,
  matchId,
  targetKey,
  feedback,
  onFeedbackChange,
  onRegenerated,
}: {
  item: JobMatchImprovement;
  taskId: number;
  matchId: number;
  targetKey: string;
  feedback?: SuggestionAcceptance;
  onFeedbackChange: (targetKey: string, acceptance: SuggestionAcceptance) => void;
  onRegenerated: (targetKey: string, matchData: JobMatchData) => void;
}) {
  return (
    <div className={`job-match-improvement${item.priority === 'high' ? ' job-match-improvement--high' : ''}`}>
      <PriorityBadge priority={item.priority} />
      <div className="job-match-improvement__category">{item.category}</div>
      <div className="job-match-improvement__issue">
        <AlertOutlined style={{ marginRight: 6 }} />
        {item.issue}
      </div>
      <div className="job-match-improvement__suggestion">
        <BulbOutlined style={{ marginRight: 6 }} />
        {item.suggestion}
      </div>
      <SuggestionFeedbackBar
        taskId={taskId}
        matchId={matchId}
        targetKey={targetKey}
        value={feedback}
        onChange={onFeedbackChange}
        onRegenerated={onRegenerated}
      />
    </div>
  );
}

interface JobMatchResultCardProps {
  result: JobMatchResult;
  onDelete?: (id: number) => void;
}

export default function JobMatchResultCard({ result, onDelete }: JobMatchResultCardProps) {
  const exportRef = useRef<HTMLDivElement>(null);
  const [exporting, setExporting] = useState(false);
  const [feedbacks, setFeedbacks] = useState<SuggestionFeedbackMap>(result.feedbacks || {});
  const [matchData, setMatchData] = useState(result.matchData);

  useEffect(() => {
    setFeedbacks(result.feedbacks || {});
    setMatchData(result.matchData);
  }, [result.id, result.feedbacks, result.matchData]);
  const { weakDimensions, highPriority, missingKeywords, missingSkills } = getFocusItems(matchData);

  const dimensionItems = Object.entries(matchData.dimensionScores).map(([key, dim]) => ({
    key,
    label: DIMENSION_LABELS[key] || key,
    ...dim,
  }));

  const sortedImprovements = matchData.improvements
    .map((item, originalIndex) => ({ item, originalIndex }))
    .sort((a, b) => {
      const order = { high: 0, medium: 1, low: 2 };
      return (
        (order[a.item.priority as keyof typeof order] ?? 3) -
        (order[b.item.priority as keyof typeof order] ?? 3)
      );
    });

  const hasFocus =
    highPriority.length > 0 ||
    weakDimensions.length > 0 ||
    missingKeywords.length > 0 ||
    missingSkills.length > 0;

  const handleFeedbackChange = (targetKey: string, acceptance: SuggestionAcceptance) => {
    setFeedbacks((prev) => ({ ...prev, [targetKey]: acceptance }));
  };

  const handleRegenerated = (targetKey: string, nextMatchData: JobMatchData) => {
    setMatchData(nextMatchData);
    setFeedbacks((prev) => {
      const next = { ...prev };
      delete next[targetKey];
      return next;
    });
  };

  const handleExportPdf = async () => {
    if (!exportRef.current) return;

    setExporting(true);
    try {
      const safeTitle = result.jobTitle.replace(/[\\/:*?"<>|]/g, '_').slice(0, 40) || '岗位匹配分析';
      await exportElementToPdf({
        container: exportRef.current,
        filename: `${safeTitle}-匹配分析.pdf`,
      });
    } catch (error) {
      message.error(error instanceof Error ? error.message : '导出 PDF 失败');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="job-match-result">
      <div className="job-match-result__header">
        <div>
          <h3 className="job-match-result__title">{result.jobTitle}</h3>
          <span
            className="job-match-score-badge"
            style={{ color: scoreColor(result.matchScore) }}
          >
            综合匹配 {result.matchScore} 分
          </span>
        </div>
        <div className="job-match-result__actions">
          <Button
            icon={<DownloadOutlined />}
            className="job-match-result__export"
            loading={exporting}
            onClick={handleExportPdf}
          >
            导出 PDF
          </Button>
          {onDelete && (
            <span className="job-match-result__delete" onClick={() => onDelete(result.id)}>
              删除
            </span>
          )}
        </div>
      </div>

      {hasFocus && (
        <div className="job-match-focus">
          <h4 className="job-match-focus__title">
            <FireOutlined />
            重点关注
          </h4>
          <div className="job-match-focus__grid">
            {weakDimensions.slice(0, 2).map((dim) => (
              <div key={dim.key} className="job-match-focus__item">
                <div className="job-match-focus__item-label">
                  薄弱维度 · {dim.label}（{dim.score}分）
                </div>
                <p className="job-match-focus__item-text">{dim.analysis}</p>
              </div>
            ))}
            {highPriority.slice(0, 2).map((item, idx) => (
              <div key={idx} className="job-match-focus__item">
                <div className="job-match-focus__item-label">高优先级 · {item.category}</div>
                <p className="job-match-focus__item-text">{item.suggestion}</p>
              </div>
            ))}
            {(missingKeywords.length > 0 || missingSkills.length > 0) && (
              <div className="job-match-focus__item">
                <div className="job-match-focus__item-label">简历中缺失的关键项</div>
                <div className="job-match-focus__tags">
                  {missingKeywords.map((kw) => (
                    <span key={kw} className="job-match-focus__tag">{kw}</span>
                  ))}
                  {missingSkills.map((s) => (
                    <span key={s} className="job-match-focus__tag">{s}</span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <p className="job-match-summary">{matchData.summary}</p>

      <div className="job-match-score-row">
        <div className="job-match-score-circle">
          <Progress
            type="circle"
            percent={result.matchScore}
            strokeColor={scoreColor(result.matchScore)}
            trailColor="#eef2f7"
            size={120}
            strokeWidth={10}
            format={(p) => <span style={{ fontWeight: 700, fontSize: 22 }}>{p}</span>}
          />
          <span className="job-match-score-circle__label">综合匹配度</span>
        </div>

        <div className="job-match-dimension-bars">
          {dimensionItems.map((dim) => {
            const isWeak = dim.score < 70;
            return (
              <div key={dim.key}>
                <div className="job-match-dimension-bar__head">
                  <span className={`job-match-dimension-bar__name${isWeak ? ' job-match-dimension-bar__name--weak' : ''}`}>
                    {isWeak && <AlertOutlined style={{ marginRight: 4 }} />}
                    {dim.label}
                  </span>
                  <span
                    className="job-match-dimension-bar__score"
                    style={{ color: scoreColor(dim.score) }}
                  >
                    {dim.score} 分
                  </span>
                </div>
                <div className="job-match-dimension-bar__track">
                  <div
                    className="job-match-dimension-bar__fill"
                    style={{
                      width: `${dim.score}%`,
                      background: `linear-gradient(90deg, ${scoreColor(dim.score)}99, ${scoreColor(dim.score)})`,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="job-match-dimensions-grid">
        {dimensionItems.map((dim) => {
          const isWeak = dim.score < 70;
          return (
            <div
              key={dim.key}
              className={`job-match-dim-card${isWeak ? ' job-match-dim-card--weak' : ''}`}
            >
              <div className="job-match-dim-card__head">
                <span className="job-match-dim-card__title">{dim.label}</span>
                <span
                  className="job-match-dim-card__badge"
                  style={{ color: scoreColor(dim.score) }}
                >
                  {dim.score}分
                </span>
              </div>
              <p className="job-match-dim-card__analysis">{dim.analysis}</p>

              {dim.missingKeywords && dim.missingKeywords.length > 0 && (
                <div className="job-match-tag-group">
                  <span className="job-match-tag-group__label">缺失关键词</span>
                  {dim.missingKeywords.map((kw) => (
                    <span key={kw} className="job-match-tag job-match-tag--miss">{kw}</span>
                  ))}
                </div>
              )}
              {dim.matchedKeywords && dim.matchedKeywords.length > 0 && (
                <div className="job-match-tag-group">
                  <span className="job-match-tag-group__label">已覆盖</span>
                  {dim.matchedKeywords.map((kw) => (
                    <span key={kw} className="job-match-tag job-match-tag--ok">{kw}</span>
                  ))}
                </div>
              )}
              {dim.missingSkills && dim.missingSkills.length > 0 && (
                <div className="job-match-tag-group">
                  <span className="job-match-tag-group__label">缺失技能</span>
                  {dim.missingSkills.map((s) => (
                    <span key={s} className="job-match-tag job-match-tag--miss">{s}</span>
                  ))}
                </div>
              )}
              {dim.matchedSkills && dim.matchedSkills.length > 0 && (
                <div className="job-match-tag-group">
                  <span className="job-match-tag-group__label">匹配技能</span>
                  {dim.matchedSkills.map((s) => (
                    <span key={s} className="job-match-tag job-match-tag--ok">{s}</span>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {sortedImprovements.length > 0 && (
        <div className="job-match-section">
          <h4 className="job-match-section__title">
            <RiseOutlined style={{ color: '#e53e3e' }} />
            待提升项
          </h4>
          {sortedImprovements.map(({ item, originalIndex }) => (
            <ImprovementCard
              key={originalIndex}
              item={item}
              taskId={result.taskId}
              matchId={result.id}
              targetKey={`improvements[${originalIndex}]`}
              feedback={feedbacks[`improvements[${originalIndex}]`]}
              onFeedbackChange={handleFeedbackChange}
              onRegenerated={handleRegenerated}
            />
          ))}
        </div>
      )}

      {matchData.resumeSuggestions.length > 0 && (
        <div className="job-match-section">
          <h4 className="job-match-section__title">
            <BulbOutlined style={{ color: '#5b7cfa' }} />
            简历修改建议
          </h4>
          <div className="job-match-suggestion-list">
            {matchData.resumeSuggestions.map((item, index) => (
              <div key={index} className="job-match-suggestion-item">
                <span className="job-match-suggestion-item__num">{index + 1}</span>
                <div className="job-match-suggestion-item__body">
                  <span className="job-match-suggestion-item__text">{item}</span>
                  <SuggestionFeedbackBar
                    taskId={result.taskId}
                    matchId={result.id}
                    targetKey={`resumeSuggestions[${index}]`}
                    value={feedbacks[`resumeSuggestions[${index}]`]}
                    onChange={handleFeedbackChange}
                    onRegenerated={handleRegenerated}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {matchData.strengths.length > 0 && (
        <div className="job-match-section">
          <h4 className="job-match-section__title">
            <CheckCircleOutlined style={{ color: '#38a169' }} />
            简历优势
          </h4>
          <div className="job-match-strength-list">
            {matchData.strengths.map((item, idx) => (
              <div key={idx} className="job-match-strength-item">
                <CheckCircleOutlined />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="job-match-collapse">
        <Collapse
          items={[
            {
              key: 'jd',
              label: '查看岗位描述',
              children: (
                <p style={{ whiteSpace: 'pre-wrap', margin: 0, fontSize: 13, color: '#718096', lineHeight: 1.7 }}>
                  {result.jobDescription}
                </p>
              ),
            },
          ]}
        />
      </div>

      <div className="job-match-footer">
        分析时间：{dayjs(result.createdAt).format('YYYY-MM-DD HH:mm')}
        {result.aiModel && ` · 模型：${result.aiModel}`}
      </div>

      <div className="job-match-pdf-root" aria-hidden="true">
        <div ref={exportRef} className="job-match-pdf">
          <div data-pdf-block className="job-match-pdf__header">
            <div>
              <div className="job-match-pdf__eyebrow">岗位匹配分析报告</div>
              <h1 className="job-match-pdf__title">{result.jobTitle}</h1>
              <div className="job-match-pdf__meta">
                生成时间：{dayjs(result.createdAt).format('YYYY-MM-DD HH:mm')}
                {result.aiModel && ` · 模型：${result.aiModel}`}
              </div>
            </div>
            <div
              className="job-match-pdf__score"
              style={{ borderColor: scoreColor(result.matchScore), color: scoreColor(result.matchScore) }}
            >
              <span className="job-match-pdf__score-value">{result.matchScore}</span>
              <span className="job-match-pdf__score-label">综合匹配度</span>
            </div>
          </div>

          <section data-pdf-block className="job-match-pdf__section">
            <h2 className="job-match-pdf__section-title">综合结论</h2>
            <p className="job-match-pdf__paragraph">{matchData.summary}</p>
          </section>

          {hasFocus && (
            <section data-pdf-block className="job-match-pdf__section job-match-pdf__section--focus">
              <h2 className="job-match-pdf__section-title">求职者重点关注</h2>
              {weakDimensions.slice(0, 3).map((dim) => (
                <div key={dim.key} className="job-match-pdf__focus-item">
                  <strong>{dim.label}（{dim.score}分）</strong>
                  <p>{dim.analysis}</p>
                </div>
              ))}
              {highPriority.slice(0, 3).map((item, idx) => (
                <div key={idx} className="job-match-pdf__focus-item">
                  <strong>{item.category}</strong>
                  <p>{item.suggestion}</p>
                </div>
              ))}
              {(missingKeywords.length > 0 || missingSkills.length > 0) && (
                <div className="job-match-pdf__focus-item">
                  <strong>缺失关键词与技能</strong>
                  <p>{[...missingKeywords, ...missingSkills].join('、')}</p>
                </div>
              )}
            </section>
          )}

          {dimensionItems.map((dim) => (
            <section key={dim.key} data-pdf-block className="job-match-pdf__section job-match-pdf__dimension-block">
              <h2 className="job-match-pdf__section-title">
                {dim.label}
                <span style={{ color: scoreColor(dim.score), marginLeft: 8 }}>{dim.score}分</span>
              </h2>
              <p className="job-match-pdf__paragraph">{dim.analysis}</p>
              {!!dim.matchedKeywords?.length && (
                <p className="job-match-pdf__line">
                  <strong>已覆盖关键词：</strong>{dim.matchedKeywords.join('、')}
                </p>
              )}
              {!!dim.missingKeywords?.length && (
                <p className="job-match-pdf__line">
                  <strong>缺失关键词：</strong>{dim.missingKeywords.join('、')}
                </p>
              )}
              {!!dim.matchedSkills?.length && (
                <p className="job-match-pdf__line">
                  <strong>匹配技能：</strong>{dim.matchedSkills.join('、')}
                </p>
              )}
              {!!dim.missingSkills?.length && (
                <p className="job-match-pdf__line">
                  <strong>缺失技能：</strong>{dim.missingSkills.join('、')}
                </p>
              )}
              {!!dim.suggestions?.length && (
                <p className="job-match-pdf__line">
                  <strong>建议：</strong>{dim.suggestions.join('；')}
                </p>
              )}
            </section>
          ))}

          {sortedImprovements.map(({ item, originalIndex }) => (
            <section key={originalIndex} data-pdf-block className="job-match-pdf__section job-match-pdf__list-card">
              <h2 className="job-match-pdf__section-title">待提升项</h2>
              <div className="job-match-pdf__list-title">
                [{item.priority === 'high' ? '高优先级' : item.priority === 'medium' ? '中优先级' : '低优先级'}] {item.category}
              </div>
              <p className="job-match-pdf__line"><strong>问题：</strong>{item.issue}</p>
              <p className="job-match-pdf__line"><strong>建议：</strong>{item.suggestion}</p>
            </section>
          ))}

          {!!matchData.resumeSuggestions.length && (
            <section data-pdf-block className="job-match-pdf__section">
              <h2 className="job-match-pdf__section-title">简历修改建议</h2>
              <ol className="job-match-pdf__ordered-list">
                {matchData.resumeSuggestions.map((item, index) => (
                  <li key={index}>{item}</li>
                ))}
              </ol>
            </section>
          )}

          {!!matchData.strengths.length && (
            <section data-pdf-block className="job-match-pdf__section">
              <h2 className="job-match-pdf__section-title">简历优势</h2>
              <ul className="job-match-pdf__unordered-list">
                {matchData.strengths.map((item, index) => (
                  <li key={index}>{item}</li>
                ))}
              </ul>
            </section>
          )}

          <section data-pdf-block className="job-match-pdf__section">
            <h2 className="job-match-pdf__section-title">岗位描述</h2>
            <p className="job-match-pdf__paragraph job-match-pdf__jd">{result.jobDescription}</p>
          </section>
        </div>
      </div>
    </div>
  );
}
