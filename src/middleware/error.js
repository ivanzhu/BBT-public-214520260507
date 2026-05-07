function errorHandler(err, req, res, next) {
  const status = err.statusCode || err.status || 500;
  res.status(status).json({
    error: status >= 500 ? 'internal_error' : err.message,
  });
}

module.exports = { errorHandler };
