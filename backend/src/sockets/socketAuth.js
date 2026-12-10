import jwt from "jsonwebtoken";
import getJwtSecret from "../config/jwt.js";

const socketAuth = (socket, next) => {
    const token = socket.handshake.auth?.token;
    const jwtSecret = getJwtSecret();

    if (!token) {
        return next(new Error("Authentication required."));
    }
    if (!jwtSecret) {
        return next(new Error("Authentication is not configured."));
    }

    try {
        const payload = jwt.verify(token, jwtSecret);
        if (typeof payload === "string" || !payload.sub) {
            return next(new Error("Invalid authentication token."));
        }

        socket.data.userId = payload.sub;
        return next();
    } catch {
        return next(new Error("Invalid or expired authentication token."));
    }
};

export default socketAuth;