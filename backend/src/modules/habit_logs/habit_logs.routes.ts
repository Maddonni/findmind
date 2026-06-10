import { FastifyPluginAsync } from "fastify";
import * as HabitsLogsController from "./habit_logs.controller";

const habitLogsRoutes: FastifyPluginAsync = async (app) => {
    app.get("/", HabitsLogsController.getHabitLogsController);
    app.post("/", HabitsLogsController.createHabitLogController);
    app.patch("/:id", HabitsLogsController.updateHabitLogController);
    app.delete("/:id", HabitsLogsController.deleteHabitLogController);
};

export default habitLogsRoutes;