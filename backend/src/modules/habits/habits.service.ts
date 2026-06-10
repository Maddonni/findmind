import { PrismaClient } from "@prisma/client";
// Importamos Prisma SOLO para tipado.
// Esto NO crea una instancia de Prisma, solo ayuda a TypeScript.

// Todas las funciones reciben "prisma" como parámetro.
// La instancia real viene inyectada desde Fastify (plugin en app.ts).
// Esto hace el código más testeable y desacoplado.

// Obtener TODOS los hábitos no eliminados de un usuario
export async function getAllHabits(prismaClient: PrismaClient, userId: number) {
    return prismaClient.habit.findMany({
        where: {
            user_id: userId,
            deleted_at: null, // excluye soft-deleted
        },
        orderBy: { created_at: "desc" },
    });
}

// Obtener SOLO los hábitos activos y no eliminados
export async function getActiveHabits(prismaClient: PrismaClient, userId: number) {
    return prismaClient.habit.findMany({
        where: {
            user_id: userId,
            active: true,
            deleted_at: null, // excluye soft-deleted
        },
        orderBy: { created_at: "desc" },
    });
}

// Crear un nuevo hábito
export async function createHabit(prismaClient: PrismaClient, userId: number, data: { name: string; description?: string }) {
    return prismaClient.habit.create({
        data: {
            ...data,           // name y description
            user_id: userId,   // Se asocia al usuario automáticamente
        },
    });
}

// Actualizar un hábito existente
export async function updateHabit(prismaClient: PrismaClient, userId: number, id: number, data: { name?: string; description?: string; active?: boolean }) {
    return prismaClient.habit.update({
        where: {
            id,               // ID del hábito
            user_id: userId   // Seguridad: solo el dueño puede modificarlo
        },
        data, // Campos a actualizar (solo los que vengan)
    });
}

// Soft-delete: marca deleted_at en lugar de borrar la fila,
// para preservar los habit_logs históricos en las entradas del diario
export async function deleteHabit(prismaClient: PrismaClient, userId: number, id: number) {
    return prismaClient.habit.update({
        where: { id, user_id: userId },
        data: { deleted_at: new Date() },
    });
}