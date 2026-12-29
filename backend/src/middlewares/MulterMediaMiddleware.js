import multer from 'multer';
import path from 'path';

const IMAGE_EXT = new Set(['.jpg', '.jpeg', '.png', '.gif', '.webp', '.heic', '.heif']);
const VIDEO_EXT = new Set(['.mp4', '.mov', '.m4v']);
const IMAGE_MIME_EXTRA = new Set([
  'image/heic', 'image/heif', 'image/heic-sequence', 'image/heif-sequence',
  'application/octet-stream',
]);

const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname || '').toLowerCase();
  const mime = String(file.mimetype || '').toLowerCase();

  const isImage = mime.startsWith('image/') || IMAGE_MIME_EXTRA.has(mime);
  const isVideo = mime.startsWith('video/');

  if ((isImage || isVideo) && (IMAGE_EXT.has(ext) || VIDEO_EXT.has(ext))) {
    return cb(null, true);
  }
  return cb(new Error('Chỉ nhận ảnh (jpg, png, gif, webp, heic) hoặc video (mp4, mov)'), false);
};

export default multer({
  storage: multer.memoryStorage(),
  fileFilter,
  limits: { fileSize: 200 * 1024 * 1024, files: 2 },
});
