import { Tag } from 'antd';

interface SkillTagsProps {
  skills: string[];
}

export default function SkillTags({ skills }: SkillTagsProps) {
  if (!skills.length) return null;

  return (
    <div className="neu-skill-tags">
      <h3 className="neu-section-title">技能标签</h3>
      {skills.map((skill) => (
        <Tag key={skill} style={{ marginBottom: 8 }}>
          {skill}
        </Tag>
      ))}
    </div>
  );
}
