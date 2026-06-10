import Fastify from "fastify";
import cors from "@fastify/cors";
import jwt from "@fastify/jwt";
import prismaPlugin from "./plugins/prisma";
import authRoutes from "./modules/auth/auth.routes";
import { authHook } from "./hooks/auth.hook";
import analysisRoutes from "./modules/analysis/analysis.routes";
import entriesRoutes from "./modules/entries/entries.routes";
import habitsRoutes from "./modules/habits/habits.routes";
import habitLogsRoutes from "./modules/habit_logs/habit_logs.routes";
import chatRoutes from "./modules/chat/chat.routes";
import profileRoutes from "./modules/profile/profile.routes";

export function buildApp() {

    // Creamos la instancia de Fastify con logs activados
    // Los logs muestran cada petición, error y evento en la consola
    const app = Fastify({
        logger: true,
    });

    // --- PLUGINS ---

    // CORS: permite peticiones desde otros orígenes (el frontend en :8001)
    // origin: true acepta cualquier origen, en producción se debería restringir a la URL del frontend
    app.register(cors, {
        origin: true,
        methods: ["GET", "POST", "PATCH", "PUT", "DELETE"],
    });

    // JWT: permite crear y verificar tokens de autenticación
    // El secret es la clave con la que se firman los tokens
    // Si no hay JWT_SECRET dropea error
    const jwtSecret = process.env.JWT_SECRET;

    if (!jwtSecret) {
        throw new Error("JWT_SECRET no está definido");
    }

    app.register(jwt, {
        secret: jwtSecret,
    });

    // Prisma: conecta la base de datos y la inyecta en app.prisma
    // A partir de aquí cualquier ruta puede usar app.prisma.user, app.prisma.entry, etc.
    app.register(prismaPlugin);

    app.setErrorHandler((error, request, reply) => {
        request.log.error(error);
        return reply.status(500).send({ error: "Error interno del servidor" });
    });

    // Hook de autenticación: se ejecuta antes de cada ruta para verificar el token
    app.register(authRoutes, { prefix: "/api/auth" });

    // --- RUTAS ---
    // Health check: endpoint simple para verificar que el servidor está vivo
    // GET /health -> { status: "ok" }
    // Útil para Docker healthchecks y monitoreo
    app.get("/health", async () => {
        return { status: "ok" };
    });

    // Rutas protegidas - requieren JWT
    app.register(async (protectedApp) => {
        protectedApp.addHook("onRequest", authHook);

        // Registro de rutas de análisis con prefijo /api/analysis
        // Esto significa que todas las rutas dentro de analysisRoutes
        // quedan accesibles como /api/analysis/run, /api/analysis/:id, etc.
        protectedApp.register(analysisRoutes, { prefix: "/api/analysis" });
        protectedApp.register(entriesRoutes, { prefix: "/api/entries" });
        protectedApp.register(habitsRoutes, { prefix: "/api/habits" });
        protectedApp.register(habitLogsRoutes, { prefix: "/api/habit-logs" });
        protectedApp.register(chatRoutes, { prefix: "/api/chat" });
        protectedApp.register(profileRoutes, { prefix: "/api/profile" });
    });

    // Devolvemos la instancia para que index.ts pueda llamar a app.listen()
    return app;
}