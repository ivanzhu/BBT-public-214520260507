const { ContentItem, ExposureLog, SearchTerm } = require('../models');

async function buildRecommendations({ subjectId, channels = ['recall', 'rank', 'rerank'] }) {
  const recentSearches = await SearchTerm.findAll({
    order: [['updatedAt', 'DESC']],
    limit: 5,
  });

  const items = await ContentItem.findAll({ limit: 20, order: [['popularity', 'DESC']] });
  const exposures = await ExposureLog.findAll({
    where: { subjectId },
    order: [['exposedAt', 'DESC']],
    limit: 50,
  });

  return items
    .filter((item) => {
      const recentExposureCount = exposures.filter((exposure) => exposure.contentId === item.id).length;
      return recentExposureCount < 3;
    })
    .slice(0, 10)
    .map((item, index) => ({
      contentId: item.id,
      title: item.title,
      reason: [
        `channel:${channels[0]}`,
        `rank:${index + 1}`,
        recentSearches.length ? `matched:${recentSearches[0].term}` : 'matched:trending',
      ],
    }));
}

async function recordExposure({ subjectId, contentId, channel }) {
  return ExposureLog.create({
    subjectId,
    contentId,
    channel,
  });
}

module.exports = {
  buildRecommendations,
  recordExposure,
};
