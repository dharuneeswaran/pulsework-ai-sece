const socketHandler = (io) => {
    io.on("connection", (socket) => {
        const userId = socket.data.userId;
        socket.join(`user:${userId}`);

        socket.on("send_message", (data, callback) => {
            socket.broadcast.emit("receive_message", data);
            if (typeof callback === "function") callback({ ok: true });
        });

        socket.on("disconnect", () => {
            console.log(`User disconnected: ${socket.id}`);
        });
    });
};

export default socketHandler;
