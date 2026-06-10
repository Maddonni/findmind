import { FastifyRequest, FastifyReply } from "fastify";
import * as ChatService from "./chat.service";

// SESIONES
// GET /api/chat/sessions - obtiene todas las sesiones del usuario
export async function getSessions(request: FastifyRequest, reply: FastifyReply) {
    try {
        // Extraemos el userId del token JWT
        const { userId } = request.user as { userId: number };

        // Obtenemos las sesiones del usuario
        const sessions = await ChatService.getUserSessions(request.server.prisma, userId);

        return reply.send(sessions);
    } catch (error) {
        request.log.error(error);
        return reply.status(500).send({ error: "Error al obtener las sesiones" });
    }
}

// POST /api/chat/sessions - crea una nueva sesión de chat
export async function createSession(request: FastifyRequest, reply: FastifyReply) {
    try {
        const { userId } = request.user as { userId: number };

        // Creamos la sesión (gestiona automáticamente el límite de 5)
        const session = await ChatService.createSession(request.server.prisma, userId);

        // 201 = recurso creado correctamente
        return reply.status(201).send(session);
    } catch (error) {
        request.log.error(error);
        return reply.status(500).send({ error: "Error al crear la sesión" });
    }
}

// DELETE /api/chat/sessions/:id - elimina una sesión
export async function deleteSession(request: FastifyRequest, reply: FastifyReply) {
    try {
        const { userId } = request.user as { userId: number };
        const { id } = request.params as { id: string };

        await ChatService.deleteSession(request.server.prisma, userId, Number(id));

        // 204 = operación exitosa sin contenido
        return reply.status(204).send();
    } catch (error) {
        request.log.error(error);
        return reply.status(500).send({ error: "Error al eliminar la sesión" });
    }
}

// MENSAJES
// GET /api/chat/sessions/:id/messages - obtiene los mensajes de una sesión
export async function getMessages(request: FastifyRequest, reply: FastifyReply) {
    try {
        const { userId } = request.user as { userId: number };
        const { id } = request.params as { id: string };

        const messages = await ChatService.getSessionMessages(request.server.prisma, userId, Number(id));

        return reply.send(messages);
    } catch (error) {
        request.log.error(error);
        return reply.status(500).send({ error: "Error al obtener los mensajes" });
    }
}

// POST /api/chat/sessions/:id/messages - envía un mensaje y obtiene respuesta de la IA
export async function sendMessage(request: FastifyRequest, reply: FastifyReply) {
    try {
        const { userId } = request.user as { userId: number };
        const { id } = request.params as { id: string };

        // Extraemos el mensaje del body
        const { message } = request.body as { message: string };

        // Validamos que el mensaje no esté vacío
        if (!message?.trim()) {
            return reply.status(400).send({ error: "El mensaje no puede estar vacío" });
        }

        // Enviamos el mensaje y obtenemos la respuesta de la IA
        const response = await ChatService.sendMessage(request.server.prisma, userId, Number(id), message);

        // Devolvemos la respuesta al frontend
        return reply.send({ response });
    } catch (error) {
        request.log.error(error);
        return reply.status(500).send({ error: "Error al enviar el mensaje" });
    }
}