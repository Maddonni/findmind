import { FastifyRequest, FastifyReply } from "fastify";
import * as EntriesService from "./entries.service.js";
import { CreateEntryData, UpdateEntryData } from "../../services/types.js";
import { validateCreateEntry, validateUpdateEntry } from "./entries.validation.js";

// GET /api/entries
export async function getAllEntriesController(request: FastifyRequest, reply: FastifyReply) {
    try {
        const { userId } = request.user as { userId: number };
        const entries = await EntriesService.getAllEntries(request.server.prisma, userId);
        return reply.send(entries);
    } catch (error) {
        request.log.error(error);
        return reply.status(500).send({ error: "Error obteniendo todas las entradas" });
    }
}

// GET /api/entries/recent?days=7
export async function getRecentEntriesController(request: FastifyRequest, reply: FastifyReply) {
    try {
        const { days } = request.query as { days?: string };
        const { userId } = request.user as { userId: number };
        const entries = await EntriesService.getRecentEntries(
            request.server.prisma,
            userId,
            Number(days ?? 7)
        );
        return reply.send(entries);
    } catch (error) {
        request.log.error(error);
        return reply.status(500).send({ error: "Error obteniendo entradas recientes" });
    }
}

// POST /api/entries
export async function createEntryController(request: FastifyRequest, reply: FastifyReply) {
    try {
        const { userId } = request.user as { userId: number };
        const body = request.body as CreateEntryData;

        const errors = validateCreateEntry(body);
        if (errors.length > 0) {
            return reply.status(400).send({ errors });
        }

        const entry = await EntriesService.createEntry(request.server.prisma, userId, body);
        return reply.status(201).send(entry);
    } catch (error) {
        request.log.error(error);
        return reply.status(500).send({ error: "Error creando la entrada" });
    }
}

// PATCH /api/entries/:id
export async function updateEntryController(request: FastifyRequest, reply: FastifyReply) {
    try {
        const { id } = request.params as { id: string };
        const { userId } = request.user as { userId: number };
        const body = request.body as UpdateEntryData;

        const errors = validateUpdateEntry(body);
        if (errors.length > 0) {
            return reply.status(400).send({ errors });
        }

        const entry = await EntriesService.updateEntry(request.server.prisma, userId, Number(id), body);
        return reply.send(entry);
    } catch (error: any) {
        request.log.error(error);
        if (error.code === "P2025") {
            return reply.status(404).send({ error: "Entrada no encontrada" });
        }
        return reply.status(500).send({ error: "Error actualizando la entrada" });
    }
}

// DELETE /api/entries/:id
export async function deleteEntryController(request: FastifyRequest, reply: FastifyReply) {
    try {
        const { id } = request.params as { id: string };
        const { userId } = request.user as { userId: number };
        await EntriesService.deleteEntry(request.server.prisma, userId, Number(id));
        return reply.status(204).send();
    } catch (error: any) {
        request.log.error(error);
        if (error.code === "P2025") {
            return reply.status(404).send({ error: "Entrada no encontrada" });
        }
        return reply.status(500).send({ error: "Error eliminando la entrada" });
    }
}