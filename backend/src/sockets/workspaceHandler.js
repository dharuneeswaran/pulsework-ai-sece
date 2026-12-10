import Workspace from "../models/workspace.js";
import WorkspaceUserMapping from "../models/WorkspaceUserMapping.js";

const isValidObjectId = (id) => typeof id === "string" && /^[a-f\d]{24}$/i.test(id);
const getAcknowledge = (callback) => (typeof callback === "function" ? callback : () => {});

let socketServer;

export const broadcastWorkspaceEvent = async (workspaceId, event, payload) => {
  if (!socketServer || !workspaceId) return;

  const memberships = await WorkspaceUserMapping.find({ workspaceId }).select("userId").lean();
  const rooms = new Set([`workspace:${workspaceId}`]);
  for (const membership of memberships) {
    rooms.add(`user:${membership.userId}`);
  }

  socketServer.to([...rooms]).emit(event, payload);
};

const workspaceHandler = (io) => {
  socketServer = io;

  io.on("connection", (socket) => {
    socket.on("workspace:join", async (payload = {}, callback) => {
      const acknowledge = getAcknowledge(callback);
      const workspaceId = payload?.workspaceId;

      if (!isValidObjectId(workspaceId)) {
        return acknowledge({ error: "Workspace ID is invalid." });
      }

      try {
        const membership = await WorkspaceUserMapping.exists({
          userId: socket.data.userId,
          workspaceId,
        });
        if (!membership) {
          return acknowledge({ error: "You are not a member of this workspace." });
        }

        await socket.join(`workspace:${workspaceId}`);
        return acknowledge({ ok: true });
      } catch (error) {
        console.error("Workspace socket join failed:", error);
        return acknowledge({ error: "Unable to join workspace updates." });
      }
    });

    socket.on("workspace:leave", (payload = {}, callback) => {
      const acknowledge = getAcknowledge(callback);
      const workspaceId = payload?.workspaceId;

      if (!isValidObjectId(workspaceId)) {
        return acknowledge({ error: "Workspace ID is invalid." });
      }

      socket.leave(`workspace:${workspaceId}`);
      return acknowledge({ ok: true });
    });

    socket.on("workspace:create", async (payload = {}, callback) => {
      const acknowledge = getAcknowledge(callback);
      const name = payload?.name;
      let workspace;

      if (typeof name !== "string" || !name.trim()) {
        return acknowledge({ error: "Workspace name is required." });
      }

      try {
        workspace = await Workspace.create({ name: name.trim(), userId: socket.data.userId });
        await WorkspaceUserMapping.create({ userId: socket.data.userId, workspaceId: workspace._id });
        await socket.join(`workspace:${workspace._id}`);
        await broadcastWorkspaceEvent(workspace._id, "workspace:updated", { action: "created", workspace });
        return acknowledge({ ok: true, workspace });
      } catch (error) {
        if (workspace) {
          await Promise.all([
            WorkspaceUserMapping.deleteMany({ workspaceId: workspace._id }),
            Workspace.findByIdAndDelete(workspace._id),
          ]).catch((cleanupError) => {
            console.error("Workspace creation cleanup failed:", cleanupError);
          });
        }

        console.error("Workspace socket creation failed:", error);
        return acknowledge({ error: "Unable to create the workspace." });
      }
    });

    socket.on("workspace:edit", async (payload = {}, callback) => {
      const acknowledge = getAcknowledge(callback);
      const { workspaceId, name } = payload ?? {};

      if (!isValidObjectId(workspaceId)) {
        return acknowledge({ error: "Workspace ID is invalid." });
      }
      if (typeof name !== "string" || !name.trim()) {
        return acknowledge({ error: "Workspace name is required." });
      }

      try {
        const workspace = await Workspace.findOneAndUpdate(
          { _id: workspaceId, userId: socket.data.userId },
          { name: name.trim() },
          { new: true, runValidators: true },
        );
        if (!workspace) {
          return acknowledge({ error: "Workspace not found or you cannot edit it." });
        }

        await broadcastWorkspaceEvent(workspaceId, "workspace:updated", { action: "edited", workspace });
        return acknowledge({ ok: true, workspace });
      } catch (error) {
        console.error("Workspace socket edit failed:", error);
        return acknowledge({ error: "Unable to edit the workspace." });
      }
    });

    socket.on("workspace:delete", async (payload = {}, callback) => {
      const acknowledge = getAcknowledge(callback);
      const workspaceId = payload?.workspaceId;

      if (!isValidObjectId(workspaceId)) {
        return acknowledge({ error: "Workspace ID is invalid." });
      }

      try {
        const workspace = await Workspace.findOne({ _id: workspaceId, userId: socket.data.userId });
        if (!workspace) {
          return acknowledge({ error: "Workspace not found or you cannot delete it." });
        }

        await broadcastWorkspaceEvent(workspaceId, "workspace:updated", { action: "deleted", workspaceId });
        await WorkspaceUserMapping.deleteMany({ workspaceId });
        await Workspace.deleteOne({ _id: workspaceId, userId: socket.data.userId });
        await io.in(`workspace:${workspaceId}`).socketsLeave(`workspace:${workspaceId}`);
        return acknowledge({ ok: true, workspaceId });
      } catch (error) {
        console.error("Workspace socket deletion failed:", error);
        return acknowledge({ error: "Unable to delete the workspace." });
      }
    });
  });
};

export default workspaceHandler;