const configState = {
  rerankRules: [],
  thresholds: {
    maxExposurePer24h: 3,
    overtimeGraceMinutes: 30,
  },
  history: [],
};

function updateConfig(actor, patch) {
  const before = JSON.parse(JSON.stringify(configState));
  if (patch.rerankRules) configState.rerankRules = patch.rerankRules;
  if (patch.thresholds) configState.thresholds = { ...configState.thresholds, ...patch.thresholds };
  const after = JSON.parse(JSON.stringify(configState));
  configState.history.push({
    actor,
    before,
    after,
    changedAt: new Date().toISOString(),
  });
  return after;
}

function rollbackConfig(index = -1) {
  const entry = configState.history[index];
  if (!entry) return null;
  Object.assign(configState, JSON.parse(JSON.stringify(entry.before)));
  return configState;
}

function getConfig() {
  return configState;
}

module.exports = {
  updateConfig,
  rollbackConfig,
  getConfig,
};
