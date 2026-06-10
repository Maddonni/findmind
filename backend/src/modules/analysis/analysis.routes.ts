import { FastifyPluginAsync } from "fastify";
import * as AnalysisController from "./analysis.controller";

// Las rutas solo mapean endpoint -> controller
// Sin lógica de negocio ni acceso a BD aquí
const analysisRoutes: FastifyPluginAsync = async (app) => {
    // GET  /api/analysis        -> lista de análisis del usuario
    app.get("/", AnalysisController.getAll);

    // GET  /api/analysis/:id    -> un análisis concreto
    app.get("/:id", AnalysisController.getById);

    // POST /api/analysis/run    -> ejecutar análisis con IA
    app.post("/run", AnalysisController.run);
};

export default analysisRoutes;