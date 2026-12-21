import { Router } from "express";
import { authControllers } from "./auth.controller.js";

const authRouter = Router(); 

authRouter.post("/signup", authControllers.signup);
authRouter.post("/login", authControllers.login);
authRouter.post("/refresh", authControllers.refreshToken);

export { authRouter }; 
