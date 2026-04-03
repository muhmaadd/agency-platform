export const errorHandler = (err, req, res, next) => {
  console.error('Error:', err);

  const error = {
    message: err.message || 'خطأ غير متوقع',
    statusCode: err.statusCode || 500,
  };

  // PostgreSQL duplicate key
  if (err.code === '23505') {
    error.message = 'السجل موجود مسبقاً';
    error.statusCode = 400;
  }

  // PostgreSQL foreign key
  if (err.code === '23503') {
    error.message = 'البيانات المرتبطة غير موجودة';
    error.statusCode = 400;
  }

  // Validation error
  if (err.name === 'ValidationError') {
    error.message = err.message;
    error.statusCode = 400;
  }

  res.status(error.statusCode).json({
    success: false,
    message: error.message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};

export const notFound = (req, res, next) => {
  const error = new Error(`Not Found - ${req.originalUrl}`);
  res.status(404);
  next(error);
};
