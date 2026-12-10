import multer from "multer";

const allowedMimeTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "text/plain",
  "text/csv",
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    files: 5,
    fileSize: 10 * 1024 * 1024,
  },
  fileFilter: (_req, file, callback) => {
    if (!allowedMimeTypes.has(file.mimetype)) {
      callback(new Error("Only images and common document files are allowed."));
      return;
    }
    callback(null, true);
  },
});

const parseTaskAttachments = (req, res, next) => {
  upload.array("attachments", 5)(req, res, (error) => {
    if (!error) {
      next();
      return;
    }

    const isSizeLimit = error instanceof multer.MulterError &&
      error.code === "LIMIT_FILE_SIZE";
    const status = isSizeLimit ? 413 : 400;
    res.status(status).json({
      message: isSizeLimit
        ? "Each attachment must be 10 MB or smaller."
        : error.message,
    });
  });
};

export default parseTaskAttachments;
