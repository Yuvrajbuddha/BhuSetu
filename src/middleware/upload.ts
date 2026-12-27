import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import multer from 'multer';
import { HttpError } from './errors.ts';

const ALLOWED_MIME_TYPES = new Map<string, string>([
  ['application/pdf', '.pdf'],
  ['image/png', '.png'],
  ['image/jpeg', '.jpg'],
  ['image/webp', '.webp'],
]);

export const UPLOAD_ROOT = path.resolve(
  process.cwd(),
  process.env['UPLOAD_DIR'] || 'uploads'
);

export const ensureUploadRoot = (): void => {
  if (!fs.existsSync(UPLOAD_ROOT)) {
    fs.mkdirSync(UPLOAD_ROOT, { recursive: true });
  }
};

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    ensureUploadRoot();
    cb(null, UPLOAD_ROOT);
  },
  filename: (_req, file, cb) => {
    const ext = ALLOWED_MIME_TYPES.get(file.mimetype) || '.bin';
    // Generate server-side UUID filename to prevent path traversal or overwrites
    const safeName = `${crypto.randomUUID()}${ext}`;
    cb(null, safeName);
  },
});

export const documentUpload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB max
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      cb(
        new HttpError(
          400,
          'Unsupported file type. Allowed formats: PDF, PNG, JPG, and WebP.',
          'UNSUPPORTED_FILE_TYPE'
        )
      );
      return;
    }
    cb(null, true);
  },
});

export const resolveSafeUploadPath = (storageKey: string): string => {
  const baseName = path.basename(storageKey);
  const fullPath = path.resolve(UPLOAD_ROOT, baseName);
  if (!fullPath.startsWith(`${UPLOAD_ROOT}${path.sep}`)) {
    throw new HttpError(400, 'Invalid file reference.', 'INVALID_FILE_PATH');
  }
  return fullPath;
};
