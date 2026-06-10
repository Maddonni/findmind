import { FastifyRequest, FastifyReply } from "fastify";
import * as AuthService from "./auth.service.js";

export async function registerController(request: FastifyRequest, reply: FastifyReply) {
    const { email, name, password } = request.body as { email: string; name: string; password: string };
    try {
        const user = await AuthService.register(request.server.prisma, email, name, password);
        return reply.status(201).send({ id: user.id, email: user.email, name: user.name });
    } catch (error) {
        request.log.error(error);
        return reply.status(400).send({ error: "Error al registrar usuario" });
    }
}

export async function loginController(request: FastifyRequest, reply: FastifyReply) {
    const { email, password } = request.body as { email: string; password: string };
    try {
        const user = await AuthService.login(request.server.prisma, email, password);
        const token = await reply.jwtSign({ userId: user.id });
        return reply.send({ token });
    } catch (error) {
        return reply.status(401).send({ error: "Credenciales incorrectas" });
    }
}