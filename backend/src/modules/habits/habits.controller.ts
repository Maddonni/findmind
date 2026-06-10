import { FastifyRequest, FastifyReply } from "fastify";
import * as HabitsService from "./habits.service";

// ID de usuario temporal.
// Se usa mientras no haya autenticación implementada.
// En el futuro será algo como: request.user.id
// const TEMP_USER_ID = 1;

// request.server.prisma permite acceder a Prisma (DB), es la instancia
// gracias a un plugin registrado en app.ts
// Este controller NO maneja la base de datos directamente,
// solo coordina: request -> service -> reply

// Obtener TODOS los hábitos del usuario
export async function getAll(
    request: FastifyRequest,
    reply: FastifyReply
) {
    try {
        //Obtiene el ID del usuario desde el request (debería venir del token JWT)
        // Llama al servicio para obtener los hábitos
        const { userId } = request.user as { userId: number };
        const habits = await HabitsService.getAllHabits(
            request.server.prisma,
            userId
        );

        // Devuelve la lista de hábitos al cliente
        return reply.send(habits);
    } catch (error) {
        request.log.error(error);
        return reply.status(500).send({ error: "Error al obtener los hábitos" });
    }
}

// Obtener SOLO los hábitos activos
export async function getActive(
    request: FastifyRequest,
    reply: FastifyReply
) {
    try {
        // Intenta obtener los hábitos activos desde el service
        // Se pasa la instancia de Prisma y el ID del usuario
        const { userId } = request.user as { userId: number };
        const habits = await HabitsService.getActiveHabits(
            request.server.prisma,
            userId
        );

        // Si todo va bien, se envían los hábitos como respuesta
        return reply.send(habits);
    } catch (error) {
        // Se registra el error en el logger interno de Fastify
        request.log.error(error);

        // Se responde con error 500, sin exponer el error real por seguridad
        return reply.status(500).send({ error: "Error al obtener los hábitos activos" });
    }
}

// Crear un nuevo hábito
export async function create(
    request: FastifyRequest,
    reply: FastifyReply
) {
    try {
        // request.body contiene los datos enviados por el cliente
        const { userId } = request.user as { userId: number };
        const habit = await HabitsService.createHabit(
            request.server.prisma,
            userId,
            request.body as any // Se debería tipar correctamente en el futuro
        );

        // 201 = recurso creado correctamente
        return reply.send(habit);
    } catch (error: any) {
        request.log.error(error);

        // P2002 = violación de unique constraint (dato duplicado)
        if (error.code === "P2002") {
            return reply.status(409).send({ error: "Ya existe un hábito con ese nombre" });
        }

        return reply.status(500).send({ error: "Error al crear el hábito" });
    }
}

// Actualizar un hábito existente
export async function update(
    request: FastifyRequest,
    reply: FastifyReply
) {
    try {
        // Se obtiene el id desde los parámetros de la URL
        const { id } = request.params as { id: string };

        const { userId } = request.user as { userId: number };

        // Se llama al service para actualizar el hábito
        const habit = await HabitsService.updateHabit(
            request.server.prisma,
            userId,
            Number(id),            // Aseguramos que sea número (por seguridad)
            request.body as any    // Datos a actualizar (debería tiparse mejor)
        );

        // Se devuelve el hábito actualizado al cliente
        return reply.send(habit);
    } catch (error: any) {
        request.log.error(error);

        // P2025 = el registro que se intenta actualizar no existe
        if (error.code === "P2025") {
            return reply.status(404).send({ error: "Hábito no encontrado" });
        }

        return reply.status(500).send({ error: "Error al actualizar el hábito" });
    }
}

// Eliminar un hábito
export async function remove(
    request: FastifyRequest,
    reply: FastifyReply
) {
    try {
        const { id } = request.params as { id: string };

        const { userId } = request.user as { userId: number };

        // Se elimina el hábito en el servicio
        await HabitsService.deleteHabit(
            request.server.prisma,
            userId,
            Number(id)
        );

        // 204 = No Content -> operación exitosa sin devolver datos
        return reply.send();
    } catch (error: any) {
        request.log.error(error);

        // P2025 = el registro que se intenta eliminar no existe
        if (error.code === "P2025") {
            return reply.status(404).send({ error: "Hábito no encontrado" });
        }

        return reply.status(500).send({ error: "Error al eliminar el hábito" });
    }
}