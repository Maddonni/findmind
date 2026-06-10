import { FastifyPluginAsync } from "fastify";
import * as HabitsController from "./habits.controller";

// Las rutas solo mapean endpoint -> controller
// Sin lógica de negocio ni acceso a BD aquí
const habitsRoutes: FastifyPluginAsync = async (app) => {
    app.get("/", HabitsController.getAll);           // GET    /api/habits
    app.get("/active", HabitsController.getActive);  // GET    /api/habits/active
    app.post("/", HabitsController.create);          // POST   /api/habits
    app.patch("/:id", HabitsController.update);      // PATCH  /api/habits/:id
    app.delete("/:id", HabitsController.remove);     // DELETE /api/habits/:id
};

export default habitsRoutes;