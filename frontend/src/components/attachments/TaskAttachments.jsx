import { useRef, useState } from "react";
import api from "../../api";

const MAX_ATTACHMENTS = 5;
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/gif", "image/webp"]);

const TaskAttachments = ({ task, onTaskUpdated }) => {
  const imageInput = useRef(null);
  const [selectedImages, setSelectedImages] = useState([]);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const attachments = task.attachments ?? [];
  const remainingSlots = MAX_ATTACHMENTS - attachments.length;

  const handleImageChange = (event) => {
    const files = Array.from(event.target.files ?? []);
    setError("");
    setNotice("");

    if (files.length > remainingSlots) {
      setSelectedImages([]);
      event.target.value = "";
      setError(`You can add up to ${remainingSlots} more image${remainingSlots === 1 ? "" : "s"}.`);
      return;
    }

    const invalidImage = files.find((file) => !IMAGE_TYPES.has(file.type));
    if (invalidImage) {
      setSelectedImages([]);
      event.target.value = "";
      setError("Choose a JPEG, PNG, GIF, or WebP image.");
      return;
    }

    const oversizedImage = files.find((file) => file.size > MAX_FILE_SIZE);
    if (oversizedImage) {
      setSelectedImages([]);
      event.target.value = "";
      setError("Each image must be 10 MB or smaller.");
      return;
    }

    setSelectedImages(files);
  };

  const handleUpload = async (event) => {
    event.preventDefault();
    if (selectedImages.length === 0 || isUploading) return;

    const formData = new FormData();
    selectedImages.forEach((image) => formData.append("attachments", image));
    setIsUploading(true);
    setError("");
    setNotice("");

    try {
      const { data } = await api.put(`/tasks/${task._id}`, formData);
      onTaskUpdated(data.task);
      setSelectedImages([]);
      if (imageInput.current) {
        imageInput.current.value = "";
      }
      setNotice("Images uploaded successfully.");
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ?? "Unable to upload images. Please try again."
      );
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <section
      aria-labelledby="task-attachments-heading"
      className="mt-7 rounded-xl border border-[#eadfc7] bg-[#fffaf0] p-5"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2
            id="task-attachments-heading"
            className="text-lg font-semibold text-[#812329]"
          >
            Attachments folder
          </h2>
          <p className="mt-1 text-sm text-[#51463a]">
            {attachments.length} of {MAX_ATTACHMENTS} images
          </p>
        </div>
      </div>

      {error && (
        <p role="alert" className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="mb-3 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">
          {notice}
        </p>
      )}

      {attachments.length > 0 ? (
        <ul className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {attachments.map((attachment) => (
            <li
              key={attachment.publicId}
              className="overflow-hidden rounded-lg border border-[#eadfc7] bg-white"
            >
              <a
                href={attachment.url}
                target="_blank"
                rel="noreferrer"
                className="block"
              >
                {attachment.resourceType === "image" ? (
                  <img
                    src={attachment.url}
                    alt={attachment.originalName}
                    className="h-36 w-full object-cover"
                  />
                ) : (
                  <span className="flex h-36 items-center justify-center bg-[#fff8e9] text-sm font-medium text-[#812329]">
                    Document
                  </span>
                )}
                <span className="block truncate px-3 py-2 text-sm text-[#51463a]">
                  {attachment.originalName}
                </span>
              </a>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mb-4 rounded-lg border border-dashed border-[#dfd2ba] bg-white p-5 text-center text-sm text-slate-600">
          No images yet. Add images to this task below.
        </p>
      )}

      {remainingSlots > 0 ? (
        <form onSubmit={handleUpload} className="space-y-3">
          <label className="block text-sm font-medium text-zinc-700">
            Add images
            <input
              ref={imageInput}
              type="file"
              accept="image/jpeg,image/png,image/gif,image/webp"
              multiple
              required
              disabled={isUploading}
              onChange={handleImageChange}
              className="mt-1 block w-full rounded-lg border border-[#dfd2ba] bg-white px-3 py-2 text-sm text-zinc-900 file:mr-3 file:rounded-md file:border-0 file:bg-[#fff8e9] file:px-3 file:py-1.5 file:font-medium file:text-[#812329]"
            />
            <span className="mt-1 block text-xs text-zinc-500">
              JPEG, PNG, GIF, or WebP; up to 10 MB each. {remainingSlots} slot{remainingSlots === 1 ? "" : "s"} remaining.
            </span>
          </label>

          {selectedImages.length > 0 && (
            <p className="text-sm text-zinc-600">
              Selected: {selectedImages.map((image) => image.name).join(", ")}
            </p>
          )}

          <button
            type="submit"
            disabled={selectedImages.length === 0 || isUploading}
            className="rounded-lg bg-[#8f252b] px-4 py-2 text-sm font-medium text-white hover:bg-[#701b20] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c99a3b] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isUploading ? "Uploading..." : "Upload images"}
          </button>
        </form>
      ) : (
        <p className="text-sm text-slate-600">
          This task has reached the {MAX_ATTACHMENTS}-image limit.
        </p>
      )}
    </section>
  );
};

export default TaskAttachments;
