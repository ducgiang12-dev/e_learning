import app from './app';
import { config } from './config/env';
import { logger } from './utils/logger';
import { pool } from './config/database';

// Test database connection
pool.query('SELECT NOW()')
  .then(() => {
    logger.info('Database connection established');
  })
  .catch((error) => {
    logger.error('Database connection failed', error);
    process.exit(1);
  });

const PORT = config.port;

app.listen(PORT, () => {
  logger.info(`🚀 Server running on port ${PORT}`);
  logger.info(`🌍 Environment: ${config.nodeEnv}`);
  logger.info(`📡 API URL: ${config.apiUrl}`);
});
