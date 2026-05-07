const crypto = require('crypto');

function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

function hashBody(value) {
  return crypto.createHash('sha256').update(JSON.stringify(value ?? {})).digest('hex');
}

function normalizeText(value) {
  return String(value || '')
    .trim()
    .toLowerCase();
}

function validateAttachment(meta) {
  const allowed = new Set(['application/pdf', 'image/jpeg', 'image/png']);
  if (!meta || typeof meta !== 'object') {
    return { ok: false, reason: 'missing_attachment_metadata' };
  }
  if (!allowed.has(meta.mimeType)) {
    return { ok: false, reason: 'unsupported_format' };
  }
  if (Number(meta.size) > 20 * 1024 * 1024) {
    return { ok: false, reason: 'file_too_large' };
  }
  if (!meta.sha256 || String(meta.sha256).length < 16) {
    return { ok: false, reason: 'missing_hash' };
  }
  return { ok: true };
}

module.exports = {
  hashPassword,
  hashBody,
  normalizeText,
  validateAttachment,
};
