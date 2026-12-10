import { Router } from "express";
import User from "../models/User.js";
import Workspace from "../models/workspace.js";
import WorkspaceUserMapping from "../models/WorkspaceUserMapping.js";
import { broadcastWorkspaceEvent } from "../sockets/workspaceHandler.js";


const router = Router();
const isValidObjectId = (id) => typeof id === "string" && /^[a-f\d]{24}$/i.test(id);

router.get("/", async (req, res) => {
  try {
    const mappings = await WorkspaceUserMapping.find({ userId: req.user.userId })
      .populate("workspaceId");
    const workspaces = mappings
      .map((mapping) => mapping.workspaceId)
      .filter(Boolean);

    return res.json({ workspaces });
  } catch (error) {
    console.error("Workspace list failed:", error);
    return res.status(500).json({ message: "Unable to load workspaces." });
  }
});

router.get("/:workspaceId", async (req, res) => {
  const { workspaceId } = req.params;
  if (!isValidObjectId(workspaceId)) {
    return res.status(400).json({ message: "Workspace ID is invalid." });
  }

  try {
    const membership = await WorkspaceUserMapping.findOne({
      userId: req.user.userId,
      workspaceId,
    });
    if (!membership) {
      return res.status(404).json({ message: "Workspace not found." });
    }

    const workspace = await Workspace.findById(workspaceId);
    if (!workspace) {
      return res.status(404).json({ message: "Workspace not found." });
    }
    const members = await WorkspaceUserMapping.find({ workspaceId })
      .populate("userId", "name email");
    return res.json({
      workspace,
      members: members.map((mapping) => mapping.userId).filter(Boolean),
      canManageMembers: String(workspace.userId) === String(req.user.userId),
    });
  } catch (error) {
    console.error("Workspace lookup failed:", error);
    return res.status(500).json({ message: "Unable to load the workspace." });
  }
});

router.post("/add", async (req, res) => {
  const { name } = req.body ?? {};
  const userId = req.user?.userId;

  if (typeof name !== "string" || !name.trim()) {
    return res.status(400).json({ message: "Workspace name is required." });
  }
  if (!userId) {
    return res.status(401).json({ message: "Login is required to create a workspace." });
  }

  let workspace;
  try {
    workspace = await Workspace.create({ name: name.trim(), userId });
    await WorkspaceUserMapping.create({ userId, workspaceId: workspace._id });
    await broadcastWorkspaceEvent(workspace._id, "workspace:updated", { action: "created", workspace });

    return res.status(201).json({
      message: "Workspace created successfully.",
      workspace,
    });
  } catch (error) {
    if (workspace) {
      try {
        await Workspace.findByIdAndDelete(workspace._id);
      } catch (cleanupError) {
        console.error("Failed to clean up workspace after mapping creation failed:", cleanupError);
      }
    }

    console.error("Workspace creation failed:", error);
    return res.status(500).json({ message: "Unable to create the workspace." });
  }
});

router.post("/addUser/:workspaceId", async (req, res) => {
  const { workspaceId } = req.params;
  const email = req.body?.email;
  if (!isValidObjectId(workspaceId)) {
    return res.status(400).json({ message: "Workspace ID is invalid." });
  }
  if (typeof email !== "string" || !email.trim()) {
    return res.status(400).json({ message: "A valid user email is required." });
  }

  try {
    const workspace = await Workspace.findOne({
      _id: workspaceId,
      userId: req.user.userId,
    });
    if (!workspace) {
      return res.status(404).json({ message: "Workspace not found or you cannot add members." });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user) {
      return res.status(404).json({ message: "No account exists with that email." });
    }

    const existingMapping = await WorkspaceUserMapping.findOne({
      userId: user._id,
      workspaceId,
    });
    if (existingMapping) {
      return res.status(409).json({ message: "This user is already a workspace member." });
    }

    await WorkspaceUserMapping.create({ userId: user._id, workspaceId });
    await broadcastWorkspaceEvent(workspaceId, "workspace:updated", { action: "member-added", workspaceId });
    return res.status(201).json({ message: "User added to workspace successfully." });
  } catch (error) {
    console.error("Adding workspace member failed:", error);
    return res.status(500).json({ message: "Unable to add this user to the workspace." });
  }
});

export default router;
