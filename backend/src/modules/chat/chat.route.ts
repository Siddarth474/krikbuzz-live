import { Router } from "express";
import { authenticate } from "../../middlewares/authenticate.js";
import { chatRateLimiter } from "../../middlewares/chatRateLimit.js";
import { chatControllers } from "./chat.controller.js";

const chatRouter = Router();

chatRouter.get("/:id/chat", chatControllers.getMessages);
chatRouter.post(
  "/:id/chat",
  authenticate,
  chatRateLimiter,
  chatControllers.postMessage,
);

export { chatRouter };
