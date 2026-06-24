import { Descriptions } from 'antd';
import type { ParsedBasicInfo } from '@/types/resume';

interface ResumeBasicInfoProps {
  basicInfo: ParsedBasicInfo;
}

export default function ResumeBasicInfo({ basicInfo }: ResumeBasicInfoProps) {
  return (
    <Descriptions bordered column={2} title="基本信息" className="neu-descriptions">
      <Descriptions.Item label="姓名">{basicInfo.name || '-'}</Descriptions.Item>
      <Descriptions.Item label="手机">{basicInfo.phone || '-'}</Descriptions.Item>
      <Descriptions.Item label="邮箱">{basicInfo.email || '-'}</Descriptions.Item>
      <Descriptions.Item label="性别">{basicInfo.gender || '-'}</Descriptions.Item>
      <Descriptions.Item label="出生日期">{basicInfo.birthDate || '-'}</Descriptions.Item>
      <Descriptions.Item label="出生地">{basicInfo.birthplace || '-'}</Descriptions.Item>
      <Descriptions.Item label="所在地">{basicInfo.location || '-'}</Descriptions.Item>
      <Descriptions.Item label="工作年限">
        {basicInfo.yearsOfExperience != null ? `${basicInfo.yearsOfExperience} 年` : '-'}
      </Descriptions.Item>
    </Descriptions>
  );
}
