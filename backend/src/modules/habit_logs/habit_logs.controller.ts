import { FastifyRequest, FastifyReply } from "fastify";
import * as HabitsLogsService from "./habit_logs.service";

// GET /habit-logs?entryId=1
export async function getHabitLogsController(request: FastifyRequest, reply: FastifyReply) {
    try {
        const { entryId } = request.query as { entryId?: string };
        // Si viene entryId filtra por entrada, si no devuelve todos
        if (entryId) {
            const logs = await HabitsLogsService.getHabitLogsByEntry(request.server.prisma, Number(entryId));
            return reply.send(logs);
        }
        const { userId } = request.user as { userId: number };
        const logs = await HabitsLogsService.getAllHabitLogs(request.server.prisma, userId);
        return reply.send(logs);
    } catch (error) {
        request.log.error(error);
        return reply.status(500).send({ error: "Error obteniendo los registros de hábitos" });
    }
}

// POST /habit-logs
export async function createHabitLogController(request: FastifyRequest, reply: FastifyReply) {
    try {
        const log = await HabitsLogsService.createHabitLog(request.server.prisma, request.body as any);
        return reply.send(log);
    } catch (error) {
        request.log.error(error);
        return reply.status(500).send({ error: "Error creando el registro de hábito" });
    }
}

// PATCH /habit-logs/:id
export async function updateHabitLogController(request: FastifyRequest, reply: FastifyReply) {
    try {
        const { id } = request.params as { id: string };
        const { completed } = request.body as { completed: boolean };
        const log = await HabitsLogsService.updateHabitLog(request.server.prisma, Number(id), completed);
        return reply.send(log);
    } catch (error) {
        request.log.error(error);
        return reply.status(500).send({ error: "Error al actualizar el registro de hábito" });
    }
}

// DELETE /habit-logs/:id
export async function deleteHabitLogController(request: FastifyRequest, reply: FastifyReply) {
    try {
        const { id } = request.params as { id: string };
        await HabitsLogsService.deleteHabitLog(request.server.prisma, Number(id));
        return reply.status(204).send();
    } catch (error) {
        request.log.error(error);
        return reply.status(500).send({ error: "Error al eliminar el registro de hábito" });
    }
}