import { FastifyRequest, FastifyReply } from "fastify";
import * as ProfileService from "./profile.service.js";

export async function getMe(request: FastifyRequest, reply: FastifyReply) {
    try {
        const { userId } = request.user as { userId: number };
        const user = await ProfileService.getMe(request.server.prisma, userId);
        if (!user) return reply.status(404).send({ error: "Usuario no encontrado" });
        return reply.send(user);
    } catch (error) {
        request.log.error(error);
        return reply.status(500).send({ error: "Error al obtener perfil" });
    }
}

export async function updateProfile(request: FastifyRequest, reply: FastifyReply) {
    try {
        const { userId } = request.user as { userId: number };
        const body = request.body as {
            name?: string;
            email?: string;
            currentPassword?: string;
            newPassword?: string;
        };
        const user = await ProfileService.updateProfile(request.server.prisma, userId, body);
        return reply.send(user);
    } catch (error: any) {
        request.log.error(error);
        if (error.code === "P2002") {
            return reply.status(409).send({ error: "El email ya está en uso" });
        }
        if (error.message === "Contraseña actual incorrecta") {
            return reply.status(400).send({ error: error.message });
        }
        if (error.message === "Se requiere la contraseña actual") {
            return reply.status(400).send({ error: error.message });
        }
        return reply.status(500).send({ error: "Error al actualizar perfil" });
    }
}