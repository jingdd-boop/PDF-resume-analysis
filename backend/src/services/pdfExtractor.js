const fs = require('fs');
const pdfParse = require('pdf-parse');
const config = require('../config');

async function extractText(filePath) {
  const buffer = fs.readFileSync(filePath);
  const result = await pdfParse(buffer, {
    max: config.upload.maxPageCount,
  });

  return {
    text: result.text || '',
    pageCount: result.numpages || 0,
    info: result.info || {},
  };
}

function isTextValid(text) {
  const cleaned = text.replace(/\s/g, '');
  if (cleaned.length < 50) return false;

  const validChars = cleaned.match(/[\u4e00-\u9fa5a-zA-Z0-9]/g);
  const ratio = (validChars?.length || 0) / cleaned.length;
  return ratio > 0.2;
}

module.exports = {
  extractText,
  isTextValid,
};
