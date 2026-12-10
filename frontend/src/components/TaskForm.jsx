import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useWorkspace } from "../context/useWorkspace.jsx";

const MAX_ATTACHMENTS = 5;

const taskSchema = z.object({
  title: z.string().trim().min(1, "Enter a task title."),
  description: z.string(),
  status: z.enum(["todo", "in-progress", "done"]),
  owner: z.string().trim().min(1, "Enter a task owner."),
  taskVisibility: z.enum(["private", "public"]),
  workspaceId: z.string(),
});

const TaskForm = ({ task, onSubmit, onCancel }) => {
  const { workspaces, activeWorkspace } = useWorkspace();
  const activeWorkspaceId = activeWorkspace?._id ?? activeWorkspace?.id ?? "";
  const [selectedAttachments, setSelectedAttachments] = useState([]);
  const [attachmentError, setAttachmentError] = useState("");
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(taskSchema),
    defaultValues: {
      title: task?.title ?? "",
      description: task?.description ?? "",
      status: task?.status ?? "todo",
      owner: task?.owner ?? "",
      taskVisibility: task?.taskVisibility ?? "private",
      workspaceId: task?.workspaceId ?? activeWorkspaceId,
    },
  });
  const existingAttachments = task?.attachments ?? [];
  const remainingSlots = MAX_ATTACHMENTS - existingAttachments.length;

  const handleAttachmentChange = (event) => {
    const files = Array.from(event.target.files ?? []);
    setAttachmentError("");
    if (files.length > remainingSlots) {
      setAttachmentError(
        `You can add up to ${remainingSlots} more attachment${remainingSlots === 1 ? "" : "s"}.`
      );
      setSelectedAttachments([]);
      event.target.value = "";
      return;
    }
    setSelectedAttachments(files);
  };

  return (
    <form
      onSubmit={handleSubmit((values) =>
        onSubmit({ ...values, attachments: selectedAttachments })
      )}
      className="mb-8 rounded-xl border border-[#eadfc7] bg-white p-5 shadow-sm"
    >
      <h2 className="mb-4 text-lg font-semibold text-zinc-900">
        {task ? "Edit task" : "Add a task"}
      </h2>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium text-zinc-700">
          Title
          <input
            {...register("title")}
            aria-invalid={Boolean(errors.title)}
            className="mt-1 w-full rounded-lg border border-[#dfd2ba] px-3 py-2 text-zinc-900 focus:outline-none focus:ring-2 focus:ring-[#d9ae52]"
          />
          {errors.title && (
            <span role="alert" className="mt-1 block text-sm text-red-700">
              {errors.title.message}
            </span>
          )}
        </label>

        <label className="block text-sm font-medium text-zinc-700">
          Owner
          <input
            {...register("owner")}
            aria-invalid={Boolean(errors.owner)}
            className="mt-1 w-full rounded-lg border border-[#dfd2ba] px-3 py-2 text-zinc-900 focus:outline-none focus:ring-2 focus:ring-[#d9ae52]"
          />
          {errors.owner && (
            <span role="alert" className="mt-1 block text-sm text-red-700">
              {errors.owner.message}
            </span>
          )}
        </label>

        <label className="block text-sm font-medium text-zinc-700">
          Status
          <select
            {...register("status")}
            className="mt-1 w-full rounded-lg border border-[#dfd2ba] bg-white px-3 py-2 text-zinc-900 focus:outline-none focus:ring-2 focus:ring-[#d9ae52]"
          >
            <option value="todo">To do</option>
            <option value="in-progress">In progress</option>
            <option value="done">Done</option>
          </select>
        </label>

        <label className="block text-sm font-medium text-zinc-700">
          Visibility
          <select
            {...register("taskVisibility")}
            className="mt-1 w-full rounded-lg border border-[#dfd2ba] bg-white px-3 py-2 text-zinc-900 focus:outline-none focus:ring-2 focus:ring-[#d9ae52]"
          >
            <option value="private">Private — only you can see it</option>
            <option value="public">Workspace — members can see it</option>
          </select>
        </label>

        <label className="block text-sm font-medium text-zinc-700">
          Workspace
          <select
            {...register("workspaceId")}
            className="mt-1 w-full rounded-lg border border-[#dfd2ba] bg-white px-3 py-2 text-zinc-900 focus:outline-none focus:ring-2 focus:ring-[#d9ae52]"
          >
            {workspaces.map((workspace) => (
              <option key={workspace._id ?? workspace.id} value={workspace._id ?? workspace.id}>
                {workspace.name}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-sm font-medium text-zinc-700 sm:col-span-2">
          Description
          <textarea
            {...register("description")}
            rows={3}
            className="mt-1 w-full rounded-lg border border-[#dfd2ba] px-3 py-2 text-zinc-900 focus:outline-none focus:ring-2 focus:ring-[#d9ae52]"
          />
        </label>

        <label className="block text-sm font-medium text-zinc-700 sm:col-span-2">
          Attachments
          <input
            type="file"
            multiple
            disabled={remainingSlots === 0}
            accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv"
            onChange={handleAttachmentChange}
            className="mt-1 block w-full rounded-lg border border-[#dfd2ba] bg-white px-3 py-2 text-sm text-zinc-900 file:mr-3 file:rounded-md file:border-0 file:bg-[#fff8e9] file:px-3 file:py-1.5 file:font-medium file:text-[#812329]"
          />
          <span className="mt-1 block text-xs text-zinc-500">
            Images and common documents, up to 10 MB each. Maximum {MAX_ATTACHMENTS} per task.
          </span>
          {attachmentError && (
            <span role="alert" className="mt-1 block text-sm text-red-700">
              {attachmentError}
            </span>
          )}
          {existingAttachments.length > 0 && (
            <ul className="mt-2 space-y-1 text-sm">
              {existingAttachments.map((attachment) => (
                <li key={attachment.publicId}>
                  <a
                    href={attachment.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#8f252b] underline"
                  >
                    {attachment.originalName}
                  </a>
                </li>
              ))}
            </ul>
          )}
          {selectedAttachments.length > 0 && (
            <p className="mt-2 text-sm text-zinc-600">
              Selected: {selectedAttachments.map((file) => file.name).join(", ")}
            </p>
          )}
        </label>
      </div>

      <div className="mt-4 flex gap-2">
        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-lg bg-[#8f252b] px-4 py-2 text-sm font-medium text-white hover:bg-[#701b20] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c99a3b] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? "Saving..." : task ? "Save changes" : "Add task"}
        </button>

        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-[#dfd2ba] px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-[#fff8e9]"
        >
          Cancel
        </button>
      </div>
    </form>
  );
};

export default TaskForm