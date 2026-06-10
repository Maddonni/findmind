import { FastifyRequest, FastifyReply } from "fastify";
import * as AnalysisService from "./analysis.service";

// Este controller NO maneja la base de datos directamente,
// solo coordina: request -> service -> reply
// Prisma se inyecta desde Fastify via request.server.prisma

// GET /api/analysis
// Devuelve todos los análisis del usuario autenticado
export async function getAll(request: FastifyRequest, reply: FastifyReply) {
    try {
        // Extraemos el userId del token JWT
        const { userId } = request.user as { userId: number };

        // Delegamos la consulta al service pasando la instancia de Prisma
        const analyses = await AnalysisService.getAllAnalysis(request.server.prisma, userId);

        // Devolvemos la lista de análisis al cliente
        return reply.send(analyses);
    } catch (error) {
        request.log.error(error);
        return reply.status(500).send({ error: "Error al obtener los análisis" });
    }
}

// GET /api/analysis/:id
// Devuelve un análisis concreto del usuario autenticado
export async function getById(request: FastifyRequest, reply: FastifyReply) {
    try {
        // Extraemos el userId del token JWT
        const { userId } = request.user as { userId: number };

        // Extraemos el ID del análisis de los parámetros de la URL
        const { id } = request.params as { id: string };

        // Buscamos el análisis verificando que pertenece al usuario
        const analysis = await AnalysisService.getAnalysisById(request.server.prisma, userId, Number(id));

        // Si no existe o no es del usuario, devolvemos 404
        if (!analysis) {
            return reply.status(404).send({ error: "Análisis no encontrado" });
        }

        return reply.send(analysis);
    } catch (error) {
        request.log.error(error);
        return reply.status(500).send({ error: "Error al obtener el análisis" });
    }
}

// POST /api/analysis/run
// Dispara el análisis con IA para el usuario autenticado
export async function run(request: FastifyRequest, reply: FastifyReply) {
    try {
        // Extraemos el userId del token JWT
        const { userId } = request.user as { userId: number };

        // Leemos el período opcional del body (por defecto 7 días)
        const { days = 7 } = (request.body as any) ?? {};

        // Ejecutamos el análisis - puede tardar varios segundos
        await AnalysisService.runCorrelationAnalysis(request.server.prisma, userId, Number(days));

        // Devolvemos confirmación al cliente
        return reply.send({ message: "Análisis completado correctamente." });
    } catch (error) {
        request.log.error(error);
        return reply.status(500).send({ error: "Error al ejecutar el análisis." });
    }
}