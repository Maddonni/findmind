import { FastifyPluginAsync } from "fastify";
import * as EntriesController from "./entries.controller";

const entriesRoutes: FastifyPluginAsync = async (app) => {
    app.get("/", EntriesController.getAllEntriesController);
    app.get("/recent", EntriesController.getRecentEntriesController);
    app.post("/", EntriesController.createEntryController);
    app.patch("/:id", EntriesController.updateEntryController);
    app.delete("/:id", EntriesController.deleteEntryController);
};

export default entriesRoutes;