import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/errors';
import { logger } from '../utils/logger';

export const errorHandler = (
  err: Error | AppError,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  if (err instanceof AppError) {
    logger.error(`Error: ${err.message}`, { statusCode: err.statusCode, stack: err.stack });
    return res.status(err.statusCode).json({
      success: false,
      error: {
        message: err.message,
        statusCode: err.statusCode,
      },
    });
  }

  // Handle Multer errors or custom file filter errors as 400 Bad Request
  const isMulterError = (err as any).name === 'MulterError' || (err as any).code === 'LIMIT_FILE_SIZE' || (err as any).code === 'INVALID_FILE_TYPE';

  if (isMulterError) {
    logger.warn(`Upload Error: ${err.message}`, { message: err.message });
    return res.status(400).json({
      success: false,
      error: {
        message: err.message,
        statusCode: 400,
      },
    });
  }

  // Unknown error
  logger.error('Unhandled error', err);
  res.status(500).json({
    success: false,
    error: {
      message: 'Internal server error',
      statusCode: 500,
    },
  });
};
