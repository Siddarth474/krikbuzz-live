import { Router } from "express";
import { authenticate } from "../../middlewares/authenticate.js";
import { authControllers } from "./auth.controller.js";

const authRouter = Router(); 

authRouter.post("/signup", authControllers.signup);
authRouter.post("/login", authControllers.login);
authRouter.post("/refresh", authControllers.refreshToken);
authRouter.post("/logout", authControllers.logout);
authRouter.get("/me", authenticate, authControllers.me);

export { authRouter }; 
