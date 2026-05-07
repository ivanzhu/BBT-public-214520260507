const { Op } = require('sequelize');
const { ContentItem, SearchTerm } = require('../models');
const { normalizeText } = require('../lib/security');

function matchesSynonym(content, term) {
  const synonyms = JSON.parse(content.synonymsJson || '[]');
  return synonyms.some((entry) => normalizeText(entry).includes(term));
}

async function searchContent({ q, sort = 'popularity', minPrice, maxPrice, theme }) {
  const normalized = normalizeText(q);
  const [term, created] = await SearchTerm.findOrCreate({
    where: { term: normalized },
    defaults: {
      source: 'query',
      count: 1,
    },
  });
  if (!created) {
    await term.increment('count', { by: 1 });
  }

  const candidates = await ContentItem.findAll({
    where: {
      [Op.and]: [
        theme ? { theme } : {},
        minPrice != null || maxPrice != null ? {
          price: {
            ...(minPrice != null ? { [Op.gte]: Number(minPrice) } : {}),
            ...(maxPrice != null ? { [Op.lte]: Number(maxPrice) } : {}),
          },
        } : {},
      ],
    },
  });

  const results = candidates
    .filter((item) => {
      const haystack = normalizeText(`${item.title} ${item.body} ${item.pinyin || ''}`);
      return haystack.includes(normalized) || matchesSynonym(item, normalized);
    })
    .sort((a, b) => {
      const field = sort === 'sales' ? 'sales'
        : sort === 'rating' ? 'rating'
        : sort === 'price' ? 'price'
        : 'popularity';
      const dir = field === 'price' ? 1 : -1;
      return (a[field] - b[field]) * dir;
    });

  return results;
}

async function trendingTerms(limit = 10) {
  return SearchTerm.findAll({
    order: [['count', 'DESC'], ['updatedAt', 'DESC']],
    limit,
  });
}

module.exports = {
  searchContent,
  trendingTerms,
};
