import express, { Application } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import path from 'path';
import fs from 'fs';
import { config } from './config/env';
import { apiLimiter } from './middleware/rateLimiter';
import { errorHandler } from './middleware/errorHandler';
import routes from './routes';

const app: Application = express();

// Security middleware
console.log('[APP] Initializing middleware', {
  frontendUrl: config.frontendUrl,
  corsEnabled: true,
  helmetEnabled: true,
});

app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
}));
console.log('[APP] Helmet middleware configured with cross-origin resource policy');

app.use(cors({
  origin: config.frontendUrl,
  credentials: true,
}));
console.log('[APP] CORS middleware configured', {
  origin: config.frontendUrl,
  credentials: true,
});

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Serve static files (images) - must be before rate limiting
const imagesPath = path.join(process.cwd(), config.upload.uploadDir, 'images');

console.log('[APP] Static file serving setup', {
  uploadDir: config.upload.uploadDir,
  processCwd: process.cwd(),
  imagesPath,
  imagesPathExists: require('fs').existsSync(imagesPath),
  nodeEnv: config.nodeEnv,
});

if (!require('fs').existsSync(imagesPath)) {
  console.warn('[APP] Images path does not exist, creating it...', { imagesPath });
  require('fs').mkdirSync(imagesPath, { recursive: true });
  console.log('[APP] Images path created', { imagesPath, existsNow: require('fs').existsSync(imagesPath) });
}

// Serve static files with explicit path handling
app.use('/images', (req, res, next) => {
  const requestedFile = path.join(imagesPath, req.path);
  const fileExists = require('fs').existsSync(requestedFile);

  console.log('[APP] Static file request', {
    url: req.url,
    originalUrl: req.originalUrl,
    path: req.path,
    method: req.method,
    imagesPath,
    requestedFile,
    fileExists,
    pathComponents: req.path.split('/'),
  });

  // If file doesn't exist, log detailed info
  if (!fileExists && req.method === 'GET') {
    console.error('[APP] Static file NOT FOUND', {
      requestedPath: req.path,
      fullPath: requestedFile,
      imagesPath,
      directoryContents: fs.existsSync(imagesPath)
        ? fs.readdirSync(imagesPath, { withFileTypes: true }).map((d: fs.Dirent) => ({
          name: d.name,
          isDirectory: d.isDirectory(),
          isFile: d.isFile(),
        }))
        : 'imagesPath does not exist',
    });
  }

  next();
}, express.static(imagesPath, {
  maxAge: '1y', // Cache images for 1 year
  etag: true,
  dotfiles: 'ignore',
  index: false,
}));

console.log('[APP] Static file middleware registered for /images');

// Rate limiting
// Rate limiting - REMOVED per user request to only limit auth routes
// app.use('/api', apiLimiter);

// Routes
// Routes
console.log('[APP] Mounting /api routes...');
app.use('/api', (req, res, next) => {
  console.log(`[API] Incoming request: ${req.method} ${req.url}`);
  next();
}, routes);
console.log('[APP] /api routes mounted');

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Error handler (must be last)
app.use(errorHandler);

export default app;
