const MAX_TEXT_LENGTH = 8000;

function preprocessText(rawText) {
  return rawText
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '')
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]+/g, ' ')
    .trim()
    .slice(0, MAX_TEXT_LENGTH);
}

module.exports = { preprocessText, MAX_TEXT_LENGTH };
