import { FastifyPluginAsync } from "fastify";
import * as AuthController from "./auth.controller.js";

const authRoutes: FastifyPluginAsync = async (app) => {
    app.post("/register", AuthController.registerController);
    app.post("/login", AuthController.loginController);
};

export default authRoutes;