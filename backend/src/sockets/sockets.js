import { Server } from "socket.io";

let socketServer;

export const emitUserEvent = (userId, event, payload) => {
  if (!userId || !socketServer) return;
  socketServer.to(`user:${userId}`).emit(event, payload);
};

export const emitWorkspaceEvent = (workspaceId, event, payload) => {
  if (!workspaceId || !socketServer) return;
  socketServer.to(`workspace:${workspaceId}`).emit(event, payload);
};

const initializeSocketServer = (httpServer) => {
  const io = new Server(httpServer, { cors: { origin: true } });
  socketServer = io;
  return io;
};

export default initializeSocketServer;
