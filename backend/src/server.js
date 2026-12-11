import dotenv from "dotenv";
import { createServer } from "node:http";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import taskRouter from './routes/tasks.js';
import mongoose from "mongoose";
import userRouter from "./routes/users.js";
import cors from "cors";
import authRouter from "./routes/auth.js";
import requireAuth from "./middleware/auth.js";
import aiRouter from "./routes/ai.js";
import aiRateLimiter from "./middleware/rateLimit.js";
import workspaceRouter from "./routes/workspace.js";
import initializeSocketServer from "./sockets/sockets.js";
import handleSocket from "./sockets/socketHandler.js";
import socketAuth from "./sockets/socketAuth.js";
import workspaceHandler from "./sockets/workspaceHandler.js";
import logger from "./config/logger.js";
import morgan from "morgan";



dotenv.config({ path: resolve(dirname(fileURLToPath(import.meta.url)), "../.env") });



const app=express();
app.use(morgan("combined", {
    stream: {
        write: (message) => logger.http(message.trim()),
    },
}));
app.use(express.json());
app.use(cors());
//Middleware
app.use((req,res,next)=>{

    if(req.path.startsWith('/api')){
        logger.info("Internal API");
    }
    logger.info("Received request", {
        method: req.method,
        path: req.path,
    });
    next(); // if we dont add next() then the request is always in pending status,it must be present inside a middleware
})
app.get("/api/health",(req,res)=>{
    res.json({
        application:"PulseWorks AI",
        status:"running"
    });
});
// import from the middleware
app.use('/api/tasks',requireAuth,taskRouter);
app.use('/api/user', requireAuth, userRouter);
app.use('/api/auth/',authRouter);
app.use('/api/ai',requireAuth,aiRateLimiter,aiRouter);
app.use('/api/workspace',requireAuth,workspaceRouter);


app.get("/",(req,res)=>{
    res.json({
        Name:"Arun",
    });
});

app.use((error, req, res, next) => {
    if (res.headersSent) {
        return next(error);
    }

    if (error.type === "entity.parse.failed") {
        return res.status(400).json({
            message: "Invalid JSON body. Select raw JSON in Postman and send valid JSON.",
        });
    }

    if (error.type === "entity.too.large") {
        return res.status(413).json({ message: "Request body is too large." });
    }

    logger.error("Request failed", {
        message: error.message,
        stack: error.stack,
        method: req.method,
        path: req.path,
    });
    return res.status(500).json({ message: "An unexpected server error occurred." });
});

const httpServer = createServer(app);
const io = initializeSocketServer(httpServer);
io.use(socketAuth);
handleSocket(io);
workspaceHandler(io);


mongoose.connect(process.env.MONGO_URI).then(()=>{
    logger.info("MongoDB connected");
    const port = Number(process.env.PORT) || 3000;
    httpServer.listen(port, () =>{
        logger.info("API running", { port });
   });
}).catch((error)=>{
    logger.error("Could not start the application", {
        message: error.message,
        stack: error.stack,
    });
    process.exit(1);
})
