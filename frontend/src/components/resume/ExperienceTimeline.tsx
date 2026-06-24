import { Timeline } from 'antd';
import type { EducationItem, WorkExperienceItem } from '@/types/resume';

interface ExperienceTimelineProps {
  workExperience: WorkExperienceItem[];
  education: EducationItem[];
}

function formatPeriod(start?: string | null, end?: string | null) {
  if (!start && !end) return '';
  return `${start || '?'} ~ ${end || '?'}`;
}

export default function ExperienceTimeline({ workExperience, education }: ExperienceTimelineProps) {
  const workItems = workExperience.map((item) => ({
    color: 'blue' as const,
    children: (
      <div>
        <strong>
          {item.company}
          {item.position ? ` · ${item.position}` : ''}
        </strong>
        <div style={{ color: 'var(--neu-muted)', fontSize: 12 }}>
          {formatPeriod(item.startDate, item.endDate)}
        </div>
        {item.description && <div style={{ marginTop: 4 }}>{item.description}</div>}
      </div>
    ),
  }));

  const eduItems = education.map((item) => ({
    color: 'green' as const,
    children: (
      <div>
        <strong>
          {item.school}
          {item.major ? ` · ${item.major}` : ''}
        </strong>
        <div style={{ color: 'var(--neu-muted)', fontSize: 12 }}>
          {[item.degree, formatPeriod(item.startDate, item.endDate)].filter(Boolean).join(' · ')}
        </div>
      </div>
    ),
  }));

  if (workItems.length === 0 && eduItems.length === 0) {
    return null;
  }

  return (
    <div style={{ display: 'grid', gap: 24, gridTemplateColumns: '1fr 1fr' }}>
      {workItems.length > 0 && (
        <div className="neu-timeline-card">
          <h3>工作经历</h3>
          <Timeline items={workItems} />
        </div>
      )}
      {eduItems.length > 0 && (
        <div className="neu-timeline-card">
          <h3>教育经历</h3>
          <Timeline items={eduItems} />
        </div>
      )}
    </div>
  );
}
