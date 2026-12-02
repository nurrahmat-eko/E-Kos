import multer from "multer";
import { AppError } from "../utils/appError.js";
import { FILE_TYPES } from "../utils/file.util.js";

export const MAX_FILE_SIZE = 5 * 1024 * 1024;
export const MAX_ROOM_PHOTOS = 5;

const DOCUMENT_TYPES = [FILE_TYPES.JPEG, FILE_TYPES.PNG, FILE_TYPES.PDF];
const IMAGE_TYPES = [FILE_TYPES.JPEG, FILE_TYPES.PNG];

function createUploader(allowedTypes, extraLimits = {}) {
  const allowedMimes = allowedTypes.map((t) => t.mime);
  return multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_FILE_SIZE, ...extraLimits },
    fileFilter: (req, file, cb) => {
      if (allowedMimes.includes(file.mimetype)) return cb(null, true);
      const label = allowedTypes.map((t) => t.ext.toUpperCase()).join(", ");
      cb(new AppError(400, "INVALID_FILE", `Berkas harus bertipe ${label}.`));
    },
  });
}

/** Satu berkas JPG/PNG/PDF pada field `fieldName`, tersedia di req.file. */
export function uploadSingle(fieldName) {
  return createUploader(DOCUMENT_TYPES, { files: 1 }).single(fieldName);
}

/** Satu gambar JPG/PNG pada field `fieldName`, tersedia di req.file. */
export function uploadSingleImage(fieldName) {
  return createUploader(IMAGE_TYPES, { files: 1 }).single(fieldName);
}

/** Maksimal 5 foto kamar JPG/PNG pada field `photos`, tersedia di req.files. */
export function uploadRoomPhotos(fieldName = "photos") {
  return createUploader(IMAGE_TYPES, { files: MAX_ROOM_PHOTOS }).array(
    fieldName,
    MAX_ROOM_PHOTOS,
  );
}
