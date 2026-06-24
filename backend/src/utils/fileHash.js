const crypto = require('crypto');
const fs = require('fs');

function computeFileHash(filePath) {
  const buffer = fs.readFileSync(filePath);
  return crypto.createHash('md5').update(buffer).digest('hex');
}

module.exports = { computeFileHash };
