const { AuditLog } = require('../models');

async function writeAudit({ actor, action, resourceType, resourceId = null, detail = {} }) {
  await AuditLog.create({
    actor,
    action,
    resourceType,
    resourceId,
    detailJson: JSON.stringify(detail),
  });
}

module.exports = { writeAudit };
