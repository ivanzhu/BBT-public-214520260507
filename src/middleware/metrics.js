const os = require('os');

const metrics = {
  requestCount: 0,
  errorCount: 0,
  totalLatencyMs: 0,
};

function trackRequests(req, res, next) {
  const started = Date.now();
  metrics.requestCount += 1;
  res.on('finish', () => {
    metrics.totalLatencyMs += Date.now() - started;
    if (res.statusCode >= 500) metrics.errorCount += 1;
  });
  next();
}

function getMetrics() {
  return {
    requestCount: metrics.requestCount,
    errorCount: metrics.errorCount,
    averageLatencyMs: metrics.requestCount ? Number((metrics.totalLatencyMs / metrics.requestCount).toFixed(2)) : 0,
    cpu: process.cpuUsage(),
    memory: process.memoryUsage(),
    loadavg: os.loadavg(),
  };
}

module.exports = {
  trackRequests,
  getMetrics,
};
