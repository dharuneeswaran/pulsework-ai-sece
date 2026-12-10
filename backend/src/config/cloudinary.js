import { v2 as cloudinary } from "cloudinary";
import { Readable } from "node:stream";

const configureCloudinary = () => {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } =
    process.env;

  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    const error = new Error("Cloudinary is not configured on the server.");
    error.code = "CLOUDINARY_NOT_CONFIGURED";
    throw error;
  }

  cloudinary.config({
    cloud_name: CLOUDINARY_CLOUD_NAME,
    api_key: CLOUDINARY_API_KEY,
    api_secret: CLOUDINARY_API_SECRET,
    secure: true,
  });
};

const uploadFile = (file) =>
  new Promise((resolve, reject) => {
    const safeName = file.originalname.replace(/[\\/]/g, "_");
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: "pulseworks/attachments",
        resource_type: "auto",
        use_filename: true,
        unique_filename: true,
        filename_override: safeName,
      },
      (error, result) => {
        if (error) {
          reject(error);
          return;
        }

        resolve({
          url: result.secure_url,
          publicId: result.public_id,
          resourceType: result.resource_type,
          format: result.format,
          originalName: safeName,
          bytes: result.bytes,
        });
      }
    );

    Readable.from([file.buffer]).pipe(uploadStream);
  });

export const uploadTaskAttachments = async (files) => {
  if (!files.length) {
    return [];
  }

  configureCloudinary();
  const uploaded = [];

  try {
    for (const file of files) {
      uploaded.push(await uploadFile(file));
    }
    return uploaded;
  } catch (error) {
    const cleanupErrors = [];
    for (const attachment of uploaded) {
      try {
        await deleteCloudinaryAttachment(attachment);
      } catch (cleanupError) {
        cleanupErrors.push(cleanupError.message);
      }
    }

    if (cleanupErrors.length) {
      throw new Error(
        `${error.message}; failed to clean up partial uploads: ${cleanupErrors.join(", ")}`
      );
    }
    throw error;
  }
};

export const deleteCloudinaryAttachment = async (attachment) => {
  configureCloudinary();
  const result = await cloudinary.uploader.destroy(attachment.publicId, {
    resource_type: attachment.resourceType || "image",
    invalidate: true,
  });

  if (!["ok", "not found"].includes(result.result)) {
    throw new Error(`Cloudinary did not delete ${attachment.publicId}.`);
  }
};

export default cloudinary;
