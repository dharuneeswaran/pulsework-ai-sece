import {io} from "socket.io-client";

export const socket = io(import.meta.env.VITE_SOCKET_URL || window.location.origin, {
    autoConnect: false,
    auth: (callback) => {
        callback({ token: window.localStorage.getItem("token") });
    },
});

export default socket;