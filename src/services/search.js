import { normalizeText } from "../utils.js";

const SYNONYMS = new Map([
  ["pethealth", ["health", "care", "medical"]],
  ["vaccination", ["vaccine", "shot"]]
]);

const PINYIN_MAP = new Map([
  ["yimiao", "vaccination"],
  ["kouqiang", "dental"]
]);

export async function searchContent(models, query, filters = {}) {
  const normalized = normalizeText(query);
  const synonymTerms = SYNONYMS.get(normalized) || [];
  const pinyinMatch = PINYIN_MAP.get(normalized);
  const limit = Math.min(Number(filters.limit || 10), 50);

  const items = await models.Content.findAll({
    where: {},
    order: sortOrder(filters.sort),
    limit: 100
  });

  const filtered = items.filter((item) => {
    if (filters.theme && item.theme !== filters.theme) return false;
    if (filters.priceMin && Number(item.price) < Number(filters.priceMin)) return false;
    if (filters.priceMax && Number(item.price) > Number(filters.priceMax)) return false;
    if (!query) return true;

    const haystack = `${item.title} ${item.body} ${item.theme}`.toLowerCase();
    return (
      haystack.includes(String(query).toLowerCase()) ||
      synonymTerms.some((term) => haystack.includes(term)) ||
      (pinyinMatch ? haystack.includes(pinyinMatch) : false)
    );
  });

  const ordered = applyOrder(filtered, filters.sort).slice(0, limit);

  if (query) {
    const [term] = await models.SearchTerm.findOrCreate({
      where: { term: normalized },
      defaults: {
        pinyin: filters.pinyin || "",
        synonyms: JSON.stringify(synonymTerms)
      }
    });
    term.trendingCount += 1;
    await term.save();
  }

  const trending = await models.SearchTerm.findAll({
    order: [["trendingCount", "DESC"]],
    limit: 5
  });

  return {
    query,
    items: ordered.map((item) => ({
      id: item.id,
      title: item.title,
      theme: item.theme,
      price: item.price,
      rating: item.rating,
      popularity: item.popularity,
      sales: item.sales
    })),
    trending: trending.map((term) => term.term)
  };
}

function sortOrder(sort) {
  return {
    popularity: [["popularity", "DESC"]],
    sales: [["sales", "DESC"]],
    rating: [["rating", "DESC"]],
    price: [["price", "ASC"]]
  }[sort] || [["publishedAt", "DESC"]];
}

function applyOrder(items, sort) {
  const list = [...items];
  if (sort === "price") return list.sort((a, b) => a.price - b.price);
  if (sort === "rating") return list.sort((a, b) => b.rating - a.rating);
  if (sort === "sales") return list.sort((a, b) => b.sales - a.sales);
  return list.sort((a, b) => b.popularity - a.popularity);
}
