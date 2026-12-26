import "dotenv/config";
import { createServer } from "node:http";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { authRouter } from "./modules/auth/auth.route.js";
import { matchesRouter } from "./modules/matches/matches.route.js";
import { simulatorRouter } from "./modules/simulator/simulator.route.js";
import { ballSimulator } from "./modules/simulator/ballSimulator.js";
import { broadcastBall, initSocket } from "./lib/socket.js";
import { ApiResponse } from "./utils/apiResponse.js";
import { errorHandler } from "./middlewares/errorHandler.js";

const app = express();
const httpServer = createServer(app);
const io = initSocket(httpServer);

ballSimulator.setOnBallCreated((ball) => {
  broadcastBall(ball);
});

const PORT = Number(process.env.PORT) || 5001; 

app.use(cors({ 
  origin: process.env.FRONTEND_URL, 
  credentials: true
}));
app.use(express.json());
app.use(cookieParser());

app.get("/health", (_req, res) => {
  res
    .status(200)
    .json(new ApiResponse(200, { status: "ok" }, "Server is healthy"));
});

app.use("/api/auth", authRouter);
app.use("/api/matches", matchesRouter);
app.use("/api/simulator", simulatorRouter);

app.use(errorHandler);

httpServer.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  // ballSimulator.init().catch((err) => {
  //   console.error("[Simulator] Failed to initialize demo match:", err);
  // });
});

const handleShutdown = () => {
  ballSimulator.shutdown();
  io.close(() => {
    httpServer.close(() => process.exit(0));
  });
};

process.on("SIGINT", handleShutdown);
process.on("SIGTERM", handleShutdown);
