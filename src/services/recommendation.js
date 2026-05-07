export async function recommendContent(models, { subjectId, channel = "feed" }) {
  const cutoff = Date.now() - 24 * 60 * 60 * 1000;
  const recent = await models.RecommendationExposure.findAll({
    where: { subjectId }
  });
  const exposures = recent.filter((item) => new Date(item.createdAt).getTime() >= cutoff).length;

  const items = await models.Content.findAll({
    where: { deletedAt: null },
    order: [["popularity", "DESC"]],
    limit: exposures >= 3 ? 2 : 5
  });

  const reasons = items.map((item, index) => ({
    contentId: item.id,
    reason: index === 0 ? "multi-channel recall" : "business rerank"
  }));

  await models.RecommendationExposure.bulkCreate(
    reasons.map((reason) => ({
      subjectId,
      contentId: reason.contentId,
      channel,
      reason: reason.reason
    }))
  );

  return reasons.map((reason) => {
    const item = items.find((entry) => entry.id === reason.contentId);
    return {
      id: item.id,
      title: item.title,
      reason: reason.reason
    };
  });
}
