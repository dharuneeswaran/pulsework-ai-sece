import http from "http";
import initializeSocketServer from "./sockets/sockets.js";
import handleSocket from "./sockets/socketHandler.js";

const server = http.createServer();
const io = initializeSocketServer(server);
handleSocket(io);

server.listen(3000, () => {
  console.log("Socket server is running on http://localhost:3000");
});

server.on("error", (error) => {
  console.error("Socket server failed to start:", error.message);
  process.exitCode = 1;
});
