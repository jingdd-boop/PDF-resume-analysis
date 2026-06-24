const RESUME_JSON_SCHEMA = {
  type: 'object',
  required: ['basicInfo'],
  properties: {
    basicInfo: {
      type: 'object',
      properties: {
        name: { type: ['string', 'null'] },
        phone: { type: ['string', 'null'] },
        email: { type: ['string', 'null'] },
        location: { type: ['string', 'null'] },
        birthplace: { type: ['string', 'null'] },
        gender: { type: ['string', 'null'] },
        birthDate: { type: ['string', 'null'] },
        yearsOfExperience: { type: ['number', 'null'] },
      },
    },
    education: { type: 'array' },
    workExperience: { type: 'array' },
    projects: { type: 'array' },
    skills: { type: 'array' },
    certifications: { type: 'array' },
    languages: { type: 'array' },
    summary: { type: ['string', 'null'] },
  },
};

const EMPTY_PARSED_DATA = {
  basicInfo: {
    name: null,
    phone: null,
    email: null,
    location: null,
    birthplace: null,
    gender: null,
    birthDate: null,
    yearsOfExperience: null,
  },
  education: [],
  workExperience: [],
  projects: [],
  skills: [],
  certifications: [],
  languages: [],
  summary: null,
};

function normalizeParsedData(data) {
  const normalized = {
    ...EMPTY_PARSED_DATA,
    ...data,
    basicInfo: { ...EMPTY_PARSED_DATA.basicInfo, ...(data.basicInfo || {}) },
    education: Array.isArray(data.education) ? data.education : [],
    workExperience: Array.isArray(data.workExperience) ? data.workExperience : [],
    projects: Array.isArray(data.projects) ? data.projects : [],
    skills: Array.isArray(data.skills) ? data.skills : [],
    certifications: Array.isArray(data.certifications) ? data.certifications : [],
    languages: Array.isArray(data.languages) ? data.languages : [],
  };

  return normalized;
}

function validateParsedData(data) {
  if (!data || typeof data !== 'object') {
    return { ok: false, errors: [{ message: '解析结果不是有效对象' }] };
  }

  if (!data.basicInfo || typeof data.basicInfo !== 'object') {
    return { ok: false, errors: [{ message: '缺少 basicInfo 字段' }] };
  }

  return { ok: true, data: normalizeParsedData(data) };
}

module.exports = {
  RESUME_JSON_SCHEMA,
  EMPTY_PARSED_DATA,
  normalizeParsedData,
  validateParsedData,
};
