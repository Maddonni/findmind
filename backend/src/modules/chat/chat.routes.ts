import { FastifyPluginAsync } from "fastify";
import * as ChatController from "./chat.controller";

const chatRoutes: FastifyPluginAsync = async (app) => {
    app.get("/sessions", ChatController.getSessions);
    app.post("/sessions", ChatController.createSession);
    app.delete("/sessions/:id", ChatController.deleteSession);
    app.get("/sessions/:id/messages", ChatController.getMessages);
    app.post("/sessions/:id/messages", ChatController.sendMessage);
};

export default chatRoutes;