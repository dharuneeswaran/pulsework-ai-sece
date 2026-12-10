import { Router } from "express";
import Task from "../models/Task.js";
import WorkspaceUserMapping from "../models/WorkspaceUserMapping.js";
import parseTaskAttachments from "../middleware/taskAttachments.js";
import {
  deleteCloudinaryAttachment,
  uploadTaskAttachments,
} from "../config/cloudinary.js";
import { broadcastWorkspaceEvent } from "../sockets/workspaceHandler.js";

const router = Router();
const MAX_TASK_ATTACHMENTS = 5;
const TASK_VISIBILITIES = ["private", "public"];

const isValidWorkspaceId = (workspaceId) =>
  workspaceId === null ||
  (typeof workspaceId === "string" && /^[a-f\d]{24}$/i.test(workspaceId));

const handleRouteError = (res, error) => {
  console.error("Task request failed:", error);
  const status = error.code === "CLOUDINARY_NOT_CONFIGURED"
    ? 503
    : error.http_code
      ? 502
      : 400;
  res.status(status).json({ message: error.message || "Unable to process task." });
};

const emitVisibleTaskEvent = (workspaceId, action, task, wasVisible = false) => {
  if (workspaceId && ((action === "deleted" && wasVisible) || task?.taskVisibility === "public")) {
    void broadcastWorkspaceEvent(workspaceId, "workspace:task", {
      action,
      ...(action === "deleted" ? { taskId: task?._id ?? task?.id } : { task }),
    }).catch((error) => {
      console.error("Task workspace event broadcast failed:", error);
    });
  }
};

router.get("/", async (req, res) => {
  try {
    const { workspaceId } = req.query;
    if (workspaceId !== undefined) {
      if (!isValidWorkspaceId(workspaceId) || !workspaceId) {
        return res.status(400).json({ message: "Workspace ID must be a valid MongoDB ObjectId." });
      }

      const membership = await WorkspaceUserMapping.findOne({
        userId: req.user.userId,
        workspaceId,
      });
      if (!membership) {
        return res.status(403).json({ message: "You are not a member of this workspace." });
      }

      const tasks = await Task.find({
        workspaceId,
        $or: [{ taskVisibility: "public" }, { userId: req.user.userId }],
      });
      return res.json(tasks);
    }

    const tasks = await Task.find({ userId: req.user.userId });
    res.json(tasks);
  } catch (error) {
    handleRouteError(res, error);
  }
});

router.get("/:id", async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    const isCreator = String(task.userId) === String(req.user.userId);
    const isWorkspaceMember = task.workspaceId
      ? Boolean(await WorkspaceUserMapping.findOne({
          userId: req.user.userId,
          workspaceId: task.workspaceId,
        }))
      : false;
    const isPublicWorkspaceTask =
      task.taskVisibility === "public" && isWorkspaceMember;
    if (!isCreator && !isPublicWorkspaceTask) {
      return res.status(404).json({ message: "Task not found" });
    }
    return res.json(task);
  } catch (error) {
    return handleRouteError(res, error);
  }
});

router.post("/", parseTaskAttachments, async (req, res) => {
  let uploadedAttachments = [];
  try {
    const {
      title,
      description = "",
      status = "todo",
      owner,
      taskVisibility = "private",
      workspaceId = null,
    } = req.body;
    if (typeof title !== "string" || !title.trim() || typeof owner !== "string" || !owner.trim()) {
      return res.status(400).json({ message: "Title and owner are required." });
    }
    if (!TASK_VISIBILITIES.includes(taskVisibility)) {
      return res.status(400).json({ message: "Task visibility must be private or public." });
    }
    if (!isValidWorkspaceId(workspaceId)) {
      return res.status(400).json({ message: "Workspace ID must be a valid MongoDB ObjectId or null." });
    }
    if (workspaceId) {
      const membership = await WorkspaceUserMapping.findOne({
        userId: req.user.userId,
        workspaceId,
      });
      if (!membership) {
        return res.status(403).json({ message: "You are not a member of this workspace." });
      }
    }

    uploadedAttachments = await uploadTaskAttachments(req.files ?? []);
    const task = await Task.create({
      title: title.trim(),
      description,
      status,
      owner: owner.trim(),
      userId: req.user.userId,
      taskVisibility,
      workspaceId,
      attachments: uploadedAttachments,
    });
    emitVisibleTaskEvent(workspaceId, "created", task);
    return res.status(201).json(task);
  } catch (error) {
    if (uploadedAttachments.length) {
      for (const attachment of uploadedAttachments) {
        try {
          await deleteCloudinaryAttachment(attachment);
        } catch (cleanupError) {
          console.error("Failed to clean up task attachment:", cleanupError);
        }
      }
    }
    return handleRouteError(res, error);
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const task = await Task.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.userId,
    });
    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }
    emitVisibleTaskEvent(task.workspaceId, "deleted", task, task.taskVisibility === "public");

    const cleanupErrors = [];
    for (const attachment of task.attachments) {
      try {
        await deleteCloudinaryAttachment(attachment);
      } catch (error) {
        console.error("Failed to delete task attachment from Cloudinary:", error);
        cleanupErrors.push(attachment.originalName);
      }
    }

    return res.json({
      message: "Deleted successfully",
      taskId: task.id,
      ...(cleanupErrors.length
        ? { cleanupWarning: `Could not remove from Cloudinary: ${cleanupErrors.join(", ")}` }
        : {}),
    });
  } catch (error) {
    return handleRouteError(res, error);
  }
});

router.put("/:id", parseTaskAttachments, async (req, res) => {
  let uploadedAttachments = [];
  try {
    const task = await Task.findOne({
      _id: req.params.id,
      userId: req.user.userId,
    });
    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    const previousWorkspaceId = task.workspaceId;
    const wasPreviouslyPublic = task.taskVisibility === "public";
    const { title, description, status, owner, taskVisibility, workspaceId } = req.body;
    if (title !== undefined) {
      if (typeof title !== "string" || !title.trim()) {
        return res.status(400).json({ message: "Title is required." });
      }
      task.title = title.trim();
    }
    if (description !== undefined) task.description = description;
    if (status !== undefined) task.status = status;
    if (owner !== undefined) {
      if (typeof owner !== "string" || !owner.trim()) {
        return res.status(400).json({ message: "Owner is required." });
      }
      task.owner = owner.trim();
    }
    if (taskVisibility !== undefined) {
      if (!TASK_VISIBILITIES.includes(taskVisibility)) {
        return res.status(400).json({ message: "Task visibility must be private or public." });
      }
      task.taskVisibility = taskVisibility;
    }
    if (workspaceId !== undefined) {
      if (!isValidWorkspaceId(workspaceId)) {
        return res.status(400).json({ message: "Workspace ID must be a valid MongoDB ObjectId or null." });
      }
      if (workspaceId) {
        const membership = await WorkspaceUserMapping.findOne({
          userId: req.user.userId,
          workspaceId,
        });
        if (!membership) {
          return res.status(403).json({ message: "You are not a member of this workspace." });
        }
      }
      task.workspaceId = workspaceId;
    }

    if (task.attachments.length + (req.files?.length ?? 0) > MAX_TASK_ATTACHMENTS) {
      return res.status(400).json({
        message: `A task can have at most ${MAX_TASK_ATTACHMENTS} attachments.`,
      });
    }

    uploadedAttachments = await uploadTaskAttachments(req.files ?? []);
    task.attachments.push(...uploadedAttachments);
    await task.save();
    const workspaceChanged = String(previousWorkspaceId ?? "") !== String(task.workspaceId ?? "");
    if (wasPreviouslyPublic && (workspaceChanged || task.taskVisibility !== "public")) {
      emitVisibleTaskEvent(previousWorkspaceId, "deleted", task, true);
    }
    if (task.workspaceId && task.taskVisibility === "public") {
      emitVisibleTaskEvent(task.workspaceId, workspaceChanged || !wasPreviouslyPublic ? "created" : "updated", task);
    }

    return res.json({
      message: "Task updated successfully",
      task,
    });
  } catch (error) {
    if (uploadedAttachments.length) {
      for (const attachment of uploadedAttachments) {
        try {
          await deleteCloudinaryAttachment(attachment);
        } catch (cleanupError) {
          console.error("Failed to clean up task attachment:", cleanupError);
        }
      }
    }
    return handleRouteError(res, error);
  }
});

export default router;