const { EMPTY_PARSED_DATA } = require('../utils/schemaValidator');

function extractLabeledValue(text, labels) {
  for (const label of labels) {
    const regex = new RegExp(`${label}\\s*[：:]\\s*([^\\n|｜,，;；]+)`, 'i');
    const match = text.match(regex);
    if (match?.[1]) {
      return match[1].trim();
    }
  }
  return null;
}

function extractBirthDate(text) {
  const labeled = extractLabeledValue(text, ['出生日期', '出生年月', '生日', '出生']);
  if (labeled) return normalizeDate(labeled);

  const patterns = [
    /(?:19|20)\d{2}[./年-](?:0?[1-9]|1[0-2])(?:[./月-](?:0?[1-9]|[12]\d|3[01]))?/,
    /(?:19|20)\d{2}年(?:0?[1-9]|1[0-2])月(?:0?[1-9]|[12]\d|3[01])?日?/,
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) return normalizeDate(match[0]);
  }

  return null;
}

function normalizeDate(raw) {
  const match = raw.match(/(19|20\d{2})[./年-]?(0?[1-9]|1[0-2])(?:[./月-]?(0?[1-9]|[12]\d|3[01]))?/);
  if (!match) return raw.trim();

  const year = match[1];
  const month = match[2].padStart(2, '0');
  const day = match[3] ? match[3].padStart(2, '0') : null;
  return day ? `${year}-${month}-${day}` : `${year}-${month}`;
}

function extractYearsOfExperience(text) {
  const labeled = extractLabeledValue(text, ['工作年限', '工作经验', '从业年限']);
  if (labeled) {
    const num = labeled.match(/(\d+(?:\.\d+)?)/);
    if (num) return Number(num[1]);
  }

  const patterns = [
    /(\d+(?:\.\d+)?)\s*年(?:以上)?(?:的)?(?:工作|从业)?经验/,
    /(?:工作|从业)(?:经验|年限)\s*[：:]?\s*(\d+(?:\.\d+)?)\s*年/,
    /(\d+(?:\.\d+)?)\s*\+?\s*年(?:工作|开发|从业)/,
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match?.[1]) return Number(match[1]);
  }

  return null;
}

function extractGender(text) {
  const labeled = extractLabeledValue(text, ['性别']);
  if (labeled) {
    if (/男/.test(labeled)) return '男';
    if (/女/.test(labeled)) return '女';
  }

  if (/(?:^|\s|性别[：:]\s*)男(?:\s|$|，)/.test(text)) return '男';
  if (/(?:^|\s|性别[：:]\s*)女(?:\s|$|，)/.test(text)) return '女';
  return null;
}

function extractByRegex(text) {
  const emailMatch = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const phoneMatch = text.match(/(?:\+?86[-\s]?)?1[3-9]\d{9}/);

  const lines = text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  const nameCandidate = lines.find(
    (line) =>
      line.length >= 2 &&
      line.length <= 20 &&
      !line.includes('@') &&
      !/^1[3-9]\d{9}$/.test(line) &&
      !/^\d+$/.test(line) &&
      !/^(男|女|籍贯|出生|工作年限)/.test(line)
  );

  const skillKeywords = [
    'JavaScript', 'TypeScript', 'React', 'Vue', 'Node.js', 'Python', 'Java',
    'Go', 'MySQL', 'Redis', 'Docker', 'Kubernetes', 'AWS', 'Git',
    'HTML', 'CSS', 'Express', 'Spring', 'Linux', 'SQL',
  ];

  const skills = skillKeywords.filter((skill) =>
    text.toLowerCase().includes(skill.toLowerCase())
  );

  return {
    ...EMPTY_PARSED_DATA,
    basicInfo: {
      ...EMPTY_PARSED_DATA.basicInfo,
      name: nameCandidate || null,
      phone: phoneMatch ? phoneMatch[0] : null,
      email: emailMatch ? emailMatch[0] : null,
      location: extractLabeledValue(text, ['现居', '居住地', '所在地', '地址', 'Location', 'location']),
      birthplace: extractLabeledValue(text, ['籍贯', '出生地', '户籍']),
      birthDate: extractBirthDate(text),
      gender: extractGender(text),
      yearsOfExperience: extractYearsOfExperience(text),
    },
    skills,
    summary: lines.slice(0, 5).join(' ').slice(0, 500) || null,
  };
}

module.exports = { extractByRegex };
