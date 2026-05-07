const express = require('express');
const { sequelize, User, PetRecord, MedicalRecord, ContentItem } = require('./models');
const { hashPassword, validateAttachment } = require('./lib/security');
const { withIdempotency } = require('./lib/idempotency');
const { writeAudit } = require('./lib/audit');
const { searchContent, trendingTerms } = require('./services/searchService');
const { buildRecommendations, recordExposure } = require('./services/recommendationService');
const { createParkingSnapshot } = require('./services/parkingService');
const { updateConfig, rollbackConfig, getConfig } = require('./services/configService');
const { trackRequests, getMetrics } = require('./middleware/metrics');
const { errorHandler } = require('./middleware/error');

const app = express();
app.use(express.json({ limit: '2mb' }));
app.use(trackRequests);

app.get('/healthz', async (req, res) => {
  res.json({ ok: true });
});

app.post('/api/v1/users/register', withIdempotency(async (req) => {
  const user = await User.create({
    username: req.body.username,
    passwordHash: hashPassword(req.body.password),
    role: req.body.role || 'veterinarian',
  });
  await writeAudit({
    actor: req.body.username || 'system',
    action: 'create',
    resourceType: 'user',
    resourceId: String(user.id),
    detail: { role: user.role },
  });
  return { status: 201, body: { id: user.id, username: user.username, role: user.role } };
}));

app.post('/api/v1/pet-records', withIdempotency(async (req) => {
  const record = await PetRecord.create(req.body);
  return { status: 201, body: record.toJSON() };
}));

app.post('/api/v1/medical-records', withIdempotency(async (req) => {
  const record = await MedicalRecord.create({
    petRecordId: req.body.petRecordId,
    summary: req.body.summary,
    status: req.body.status || 'draft',
    doctorName: req.body.doctorName,
  });
  return { status: 201, body: record.toJSON() };
}));

app.post('/api/v1/content', withIdempotency(async (req) => {
  const record = await ContentItem.create({
    title: req.body.title,
    body: req.body.body,
    theme: req.body.theme,
    rating: req.body.rating ?? 0,
    price: req.body.price ?? 0,
    sales: req.body.sales ?? 0,
    popularity: req.body.popularity ?? 0,
    pinyin: req.body.pinyin || null,
    synonymsJson: JSON.stringify(req.body.synonyms || []),
  });
  return { status: 201, body: record.toJSON() };
}));

app.get('/api/v1/search', async (req, res, next) => {
  try {
    const results = await searchContent({
      q: req.query.q || '',
      sort: req.query.sort || 'popularity',
      minPrice: req.query.minPrice,
      maxPrice: req.query.maxPrice,
      theme: req.query.theme,
    });
    res.json({ items: results });
  } catch (error) {
    next(error);
  }
});

app.get('/api/v1/search/trending', async (req, res, next) => {
  try {
    const items = await trendingTerms();
    res.json({ items });
  } catch (error) {
    next(error);
  }
});

app.post('/api/v1/recommendations/exposures', withIdempotency(async (req) => {
  const exposure = await recordExposure({
    subjectId: req.body.subjectId,
    contentId: req.body.contentId,
    channel: req.body.channel || 'feed',
  });
  return { status: 201, body: exposure.toJSON() };
}));

app.get('/api/v1/recommendations', async (req, res, next) => {
  try {
    const items = await buildRecommendations({
      subjectId: req.query.subjectId || 'anonymous',
    });
    res.json({ items });
  } catch (error) {
    next(error);
  }
});

app.post('/api/v1/parking/snapshots', withIdempotency(async (req) => {
  const result = await createParkingSnapshot(req.body);
  return {
    status: 201,
    body: {
      snapshot: result.snapshot.toJSON(),
      remainingSpots: result.remainingSpots,
      turnoverRate: result.turnoverRate,
      alerts: result.alerts.map((alert) => alert.toJSON()),
    },
  };
}));

app.post('/api/v1/attachments/validate', withIdempotency(async (req) => {
  const validation = validateAttachment(req.body);
  return { status: validation.ok ? 200 : 400, body: validation };
}));

app.get('/api/v1/metrics', (req, res) => {
  res.json(getMetrics());
});

app.get('/api/v1/admin/config', (req, res) => {
  res.json(getConfig());
});

app.post('/api/v1/admin/config', withIdempotency(async (req) => {
  const config = updateConfig(req.body.actor || 'system', req.body.patch || {});
  return { status: 200, body: config };
}));

app.post('/api/v1/admin/config/rollback', withIdempotency(async (req) => {
  const config = rollbackConfig(req.body.index);
  if (!config) {
    return { status: 404, body: { error: 'rollback_target_not_found' } };
  }
  return { status: 200, body: config };
}));

app.post('/api/v1/admin/batch', withIdempotency(async (req) => {
  const changes = Array.isArray(req.body.changes) ? req.body.changes : [];
  return {
    status: 200,
    body: {
      applied: changes.length,
      items: changes.map((change, index) => ({
        index,
        action: change.action,
        target: change.target,
      })),
    },
  };
}));

app.get('/api/v1/admin/report.csv', async (req, res) => {
  res.type('text/csv');
  res.send('type,count\nusers,0\ncontent,0\n');
});

app.use(errorHandler);

async function seedDefaults() {
  await sequelize.sync();
  const contentCount = await ContentItem.count();
  if (contentCount === 0) {
    await ContentItem.bulkCreate([
      {
        title: '犬猫体检指南',
        body: '内容运营示例，支持关键词和同义词搜索。',
        theme: 'health',
        rating: 4.8,
        price: 19.9,
        sales: 120,
        popularity: 90,
        pinyin: 'quan mao ti jian zhi nan',
        synonymsJson: JSON.stringify(['体检', '健康检查']),
      },
      {
        title: '处方审核流程',
        body: '面向兽医的处方和医嘱处理说明。',
        theme: 'medical',
        rating: 4.5,
        price: 29.9,
        sales: 80,
        popularity: 75,
        pinyin: 'chu fang shen he liu cheng',
        synonymsJson: JSON.stringify(['处方', '医嘱']),
      },
    ]);
  }
}

module.exports = {
  app,
  seedDefaults,
};
