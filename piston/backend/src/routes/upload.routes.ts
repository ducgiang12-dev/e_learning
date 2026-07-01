import { Router, Request, Response } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { config } from '../config/env';
import { authenticate, requireAdmin } from '../middleware/auth';

const router = Router();

// Ensure upload directory exists
const uploadDir = path.join(process.cwd(), config.upload.uploadDir, 'images');
console.log('[UPLOAD_SETUP] Upload directory configuration', {
  configUploadDir: config.upload.uploadDir,
  processCwd: process.cwd(),
  uploadDir,
  uploadDirExists: fs.existsSync(uploadDir),
});

if (!fs.existsSync(uploadDir)) {
  console.log('[UPLOAD_SETUP] Creating upload directory', { uploadDir });
  fs.mkdirSync(uploadDir, { recursive: true });
  console.log('[UPLOAD_SETUP] Upload directory created', { uploadDir, existsNow: fs.existsSync(uploadDir) });
} else {
  console.log('[UPLOAD_SETUP] Upload directory already exists', { uploadDir });
}

// Configure multer storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    // IMPORTANT: req.body may not be parsed yet in destination callback
    // Use 'general' as default, we'll move file later if type is different
    const type = 'general'; // Default, will be corrected after upload
    const typeDir = path.join(uploadDir, type);

    console.log('[UPLOAD_STORAGE] Determining destination', {
      type,
      uploadDir,
      typeDir,
      typeDirExists: fs.existsSync(typeDir),
      currentWorkingDir: process.cwd(),
      note: 'Using general as default, will check type after upload',
    });

    if (!fs.existsSync(typeDir)) {
      console.log('[UPLOAD_STORAGE] Creating type directory', { typeDir });
      fs.mkdirSync(typeDir, { recursive: true });
      console.log('[UPLOAD_STORAGE] Type directory created', { typeDir, existsNow: fs.existsSync(typeDir) });
    }

    cb(null, typeDir);
    console.log('[UPLOAD_STORAGE] Destination callback called', { typeDir });
  },
  filename: (req, file, cb) => {
    // Generate unique filename: timestamp-random-originalname
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    const name = path.basename(file.originalname, ext).replace(/[^a-zA-Z0-9]/g, '_');
    const filename = `${name}-${uniqueSuffix}${ext}`;

    console.log('[UPLOAD_STORAGE] Generating filename', {
      originalName: file.originalname,
      name,
      ext,
      uniqueSuffix,
      filename,
    });

    cb(null, filename);
    console.log('[UPLOAD_STORAGE] Filename callback called', { filename });
  },
});

// File filter - only images
const fileFilter = (req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  const allowedExts = /jpeg|jpg|png|gif|webp/i;
  const fileExt = path.extname(file.originalname).toLowerCase().replace('.', '');
  const extnameValid = allowedExts.test(fileExt);

  // Also check mimetype - allow application/octet-stream if extension is valid
  const allowedMimeTypes = /image\/(jpeg|jpg|png|gif|webp)/i;
  const mimetypeValid = allowedMimeTypes.test(file.mimetype) || file.mimetype === 'application/octet-stream';

  console.log('[UPLOAD_FILTER] File filter check', {
    originalname: file.originalname,
    mimetype: file.mimetype,
    fileExt,
    extnameValid,
    mimetypeValid,
    allowed: extnameValid || mimetypeValid, // Be more lenient: allow if either is valid
  });

  if (extnameValid || mimetypeValid) {
    console.log('[UPLOAD_FILTER] File accepted');
    return cb(null, true);
  } else {
    const errorMsg = 'Chỉ cho phép upload file ảnh (jpeg, jpg, png, gif, webp)';
    console.error('[UPLOAD_FILTER] File rejected', {
      reason: !extnameValid ? 'Invalid extension' : !mimetypeValid ? 'Invalid mimetype' : 'Unknown',
      fileExt,
      mimetype: file.mimetype,
      fileObject: {
        fieldname: file.fieldname,
        originalname: file.originalname,
        encoding: file.encoding,
        mimetype: file.mimetype
      }
    });
    // Create a custom error with a code so it can be handled easily
    const error = new Error(errorMsg) as any;
    error.code = 'INVALID_FILE_TYPE';
    cb(error);
  }
};

export const upload = multer({
  storage: storage,
  limits: {
    fileSize: config.upload.maxFileSize, // 10MB
  },
  fileFilter: fileFilter,
});

// Upload single image
router.post('/image', authenticate, upload.single('image'), (req: Request, res: Response, next: any) => {
  console.log('[UPLOAD_ROUTE] POST /image endpoint called', {
    timestamp: new Date().toISOString(),
    body: req.body,
    hasFile: !!req.file,
    fileField: req.file?.fieldname,
    contentType: req.headers['content-type'],
    contentLength: req.headers['content-length'],
    user: (req as any).user?.user_id || (req as any).user?.id,
  });

  try {
    if (!req.file) {
      console.error('[UPLOAD_ROUTE] No file in request', {
        body: req.body,
        files: req.files,
        file: req.file,
      });
      return res.status(400).json({
        success: false,
        error: { message: 'Không có file được upload' },
      });
    }

    console.log('[UPLOAD_ROUTE] File received', {
      fieldname: req.file.fieldname,
      originalname: req.file.originalname,
      encoding: req.file.encoding,
      mimetype: req.file.mimetype,
      size: req.file.size,
      destination: req.file.destination,
      filename: req.file.filename,
      path: req.file.path,
      bufferLength: req.file.buffer?.length,
      bodyType: req.body.type,
    });

    // Get type from body (should be parsed now)
    const type = (req.body.type as string) || 'general';
    const typeDir = path.join(uploadDir, type);

    console.log('[UPLOAD_ROUTE] Type determination', {
      bodyType: req.body.type,
      resolvedType: type,
      currentDestination: req.file.destination,
      expectedDestination: typeDir,
      needsMove: req.file.destination !== typeDir,
    });

    // ALWAYS move file to correct directory based on type
    // File was saved to 'general' initially, now move to correct type folder
    if (type !== 'general' && req.file.destination !== typeDir) {
      // Create target directory if it doesn't exist
      if (!fs.existsSync(typeDir)) {
        console.log('[UPLOAD_ROUTE] Creating target type directory', { typeDir });
        fs.mkdirSync(typeDir, { recursive: true });
      }

      // Move file to correct directory
      const oldPath = req.file.path;
      const newPath = path.join(typeDir, req.file.filename);

      console.log('[UPLOAD_ROUTE] Moving file to correct directory', {
        from: oldPath,
        to: newPath,
        type: type,
      });

      try {
        fs.renameSync(oldPath, newPath);
        console.log('[UPLOAD_ROUTE] File moved successfully to', newPath);

        // Verify file was moved
        if (fs.existsSync(newPath)) {
          console.log('[UPLOAD_ROUTE] File verified at new location');
        } else {
          console.error('[UPLOAD_ROUTE] File not found at new location after move!');
        }

        // Update req.file.path to reflect new location
        (req.file as any).path = newPath;
        (req.file as any).destination = typeDir;
      } catch (moveError: any) {
        console.error('[UPLOAD_ROUTE] Failed to move file', {
          error: moveError.message,
          errorStack: moveError.stack,
          oldPath,
          newPath,
        });
        // Return error - we cannot continue with wrong path
        return res.status(500).json({
          success: false,
          error: { message: `Không thể di chuyển file vào thư mục ${type}` },
        });
      }
    }

    // Return relative path: /images/{type}/{filename}
    const relativePath = `/images/${type}/${req.file.filename}`;

    console.log('[UPLOAD_ROUTE] File uploaded successfully!', {
      filename: req.file.filename,
      originalName: req.file.originalname,
      size: req.file.size,
      mimetype: req.file.mimetype,
      destination: req.file.destination,
      path: req.file.path,
      relativePath: relativePath,
      type: type,
      fullUrl: `${req.protocol}://${req.get('host')}${relativePath}`,
    });

    // Verify file exists on disk (after potential move)
    const fileExists = fs.existsSync(req.file.path);
    console.log('[UPLOAD_ROUTE] File verification', {
      filePath: req.file.path,
      fileExists,
      fileStats: fileExists ? fs.statSync(req.file.path) : null,
      directoryContents: fileExists ? null : (() => {
        try {
          const dir = path.dirname(req.file.path);
          return fs.existsSync(dir)
            ? fs.readdirSync(dir).map(f => ({
              name: f,
              fullPath: path.join(dir, f),
              isFile: fs.statSync(path.join(dir, f)).isFile(),
            }))
            : 'Directory does not exist';
        } catch (e: any) {
          return `Error reading directory: ${e?.message || String(e)}`;
        }
      })(),
    });

    // Double check: verify file is actually saved
    if (!fileExists) {
      console.error('[UPLOAD_ROUTE] CRITICAL: File was NOT saved to disk!', {
        expectedPath: req.file.path,
        destination: req.file.destination,
        filename: req.file.filename,
      });
      return res.status(500).json({
        success: false,
        error: { message: 'File upload failed - file not saved to disk' },
      });
    }

    const responseData = {
      path: relativePath,
      filename: req.file.filename,
      originalName: req.file.originalname,
      size: req.file.size,
      mimetype: req.file.mimetype,
    };

    console.log('[UPLOAD_ROUTE] Sending success response', { responseData });

    res.json({
      success: true,
      data: responseData,
    });
  } catch (error: any) {
    console.error('[UPLOAD_ROUTE] Upload error occurred', {
      errorMessage: error.message,
      errorStack: error.stack,
      errorName: error.name,
      fullError: error,
    });
    res.status(500).json({
      success: false,
      error: { message: error.message || 'Upload thất bại' },
    });
  }
});

// Error handling middleware for multer
router.use((error: any, req: Request, res: Response, next: any) => {
  console.error('[UPLOAD_ERROR] Error handler middleware triggered', {
    errorName: error?.name,
    errorMessage: error?.message,
    errorCode: error?.code,
    isMulterError: error instanceof multer.MulterError,
    fullError: error,
    reqUrl: req.url,
    reqMethod: req.method,
  });

  if (error instanceof multer.MulterError) {
    console.error('[UPLOAD_ERROR] Multer error detected', {
      code: error.code,
      field: error.field,
      message: error.message,
    });

    if (error.code === 'LIMIT_FILE_SIZE') {
      console.error('[UPLOAD_ERROR] File size limit exceeded');
      return res.status(400).json({
        success: false,
        error: { message: 'File quá lớn. Kích thước tối đa là 10MB' },
      });
    }
    return res.status(400).json({
      success: false,
      error: { message: error.message },
    });
  }
  if (error) {
    console.error('[UPLOAD_ERROR] Generic error', { error });
    return res.status(400).json({
      success: false,
      error: { message: error.message || 'Upload thất bại' },
    });
  }
  next();
});

export default router;

