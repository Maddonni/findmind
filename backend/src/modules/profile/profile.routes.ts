import { FastifyPluginAsync } from "fastify";
import * as ProfileController from "./profile.controller.js";

const profileRoutes: FastifyPluginAsync = async (app) => {
    app.get("/", ProfileController.getMe);
    app.patch("/", ProfileController.updateProfile);
};

export default profileRoutes;
