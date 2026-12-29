import multer from 'multer';
import path from 'path';

const storage = multer.memoryStorage();

const acceptedImageExtensions = new Set([
  '.jpg',
  '.jpeg',
  '.png',
  '.gif',
  '.webp',
  '.heic',
  '.heif',
]);

const acceptedImageMimeTypes = new Set([
  'image/heic',
  'image/heif',
  'image/heic-sequence',
  'image/heif-sequence',
  'application/octet-stream',
]);

const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname || '').toLowerCase();
  const isImageMime = file.mimetype?.startsWith('image/') || acceptedImageMimeTypes.has(file.mimetype);
  const isKnownImageExt = acceptedImageExtensions.has(ext);

  if (isImageMime && isKnownImageExt) {
    cb(null, true);
  } else {
    cb(new Error('Chỉ chấp nhận file ảnh (jpg, jpeg, png, gif, webp, heic, heif)'), false);
  }
};

const upload = multer({ 
  storage: storage,
  fileFilter,
  limits: {
    fileSize: 15 * 1024 * 1024,
  }
});

export default upload;
