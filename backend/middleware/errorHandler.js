module.exports = function errorHandler(error, req, res, next) {
  if (error.name === 'ValidationError') {
    const errors = Object.values(error.errors).map(item => item.message);
    return res.status(400).json({ success: false, message: 'Validation failed', errors });
  }
  if (error.code === 11000) {
    return res.status(409).json({ success: false, message: 'A record with this value already exists' });
  }
  if (error.name === 'CastError') {
    return res.status(400).json({ success: false, message: 'Invalid field value' });
  }
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ success: false, message: 'Invalid JSON body' });
  }
  if (error.type === 'entity.too.large') {
    return res.status(413).json({ success: false, message: 'Request body is too large' });
  }
  res.status(500).json({ success: false, message: 'Internal server error' });
};
