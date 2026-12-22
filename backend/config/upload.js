const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const multer = require("multer");

const MAX_FILE_SIZE = 2 * 1024 * 1024;
if (process.env.UPLOAD_DIR && !path.isAbsolute(process.env.UPLOAD_DIR)) {
  throw new Error("UPLOAD_DIR must be an absolute path.");
}
const UPLOAD_DIRECTORY =
  process.env.UPLOAD_DIR || path.join(__dirname, "..", "uploads");
const ALLOWED_IMAGE_TYPES = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
]);
const INVALID_IMAGE_MESSAGE = "Only JPEG, PNG, and WebP images are allowed.";

class UploadError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
    this.publicMessage = message;
  }
}

const doctorImageUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: 1,
    fields: 4,
    parts: 6,
    fieldSize: 16 * 1024,
    fieldNameSize: 100,
  },
  fileFilter: (req, file, callback) => {
    if (!ALLOWED_IMAGE_TYPES.has(file.mimetype.toLowerCase())) {
      return callback(new UploadError(415, INVALID_IMAGE_MESSAGE));
    }

    return callback(null, true);
  },
}).single("image");

const validateImageFile = async (file) => {
  if (!file || !Buffer.isBuffer(file.buffer) || file.buffer.length === 0) {
    throw new UploadError(400, "An image file is required.");
  }

  const { fileTypeFromBuffer } = await import("file-type");
  const detectedType = await fileTypeFromBuffer(file.buffer);
  const declaredType = file.mimetype.toLowerCase();

  if (
    !detectedType ||
    !ALLOWED_IMAGE_TYPES.has(detectedType.mime) ||
    detectedType.mime !== declaredType
  ) {
    throw new UploadError(415, INVALID_IMAGE_MESSAGE);
  }

  return detectedType;
};

const removeStoredImage = async (filePath) => {
  if (!filePath) return;

  try {
    await fs.promises.unlink(filePath);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
};

const storeDoctorImage = async (file) => {
  const detectedType = await validateImageFile(file);
  const extension = ALLOWED_IMAGE_TYPES.get(detectedType.mime);
  const filename = `doctor-${Date.now()}-${crypto.randomBytes(16).toString("hex")}.${extension}`;
  const filePath = path.join(UPLOAD_DIRECTORY, filename);

  await fs.promises.mkdir(UPLOAD_DIRECTORY, { recursive: true });
  try {
    await fs.promises.writeFile(filePath, file.buffer, { flag: "wx" });
  } catch (error) {
    if (error.code !== "EEXIST") {
      await removeStoredImage(filePath).catch(() => {
        console.error("Doctor image cleanup failed");
      });
    }
    throw error;
  }

  return { filename, filePath };
};

module.exports = {
  MAX_FILE_SIZE,
  UPLOAD_DIRECTORY,
  UploadError,
  doctorImageUpload,
  validateImageFile,
  storeDoctorImage,
  removeStoredImage,
};
