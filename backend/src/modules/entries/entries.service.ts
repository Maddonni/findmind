import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { embedEntry } from "../../services/embedding.service.js";
import { CreateEntryData, UpdateEntryData } from "../../services/types.js";

// Devuelve todas las entradas del usuario ordenadas de más reciente a más antigua,
// incluyendo habit_logs con nombre del hábito para el modal de detalle
export async function getAllEntries(prismaClient: PrismaClient, userId: number) {
    return prismaClient.entry.findMany({
        where: { user_id: userId },
        include: {
            habit_logs: { include: { habit: true } },
        },
        orderBy: { date: "desc" },
    });
}

// Devuelve las entradas de los últimos N días (por defecto 7) con sus hábitos
export async function getRecentEntries(prismaClient: PrismaClient, userId: number, days: number = 7) {
    // Calculamos la fecha límite retrocediendo N días desde hoy
    const since = new Date();
    since.setDate(since.getDate() - days);

    return prismaClient.entry.findMany({
        where: {
            user_id: userId,
            date: { gte: since },
        },
        orderBy: { date: "desc" },
    });
}

// Crea una nueva entrada para el usuario junto con sus habit_logs opcionales
export async function createEntry(prismaClient: PrismaClient, userId: number, data: CreateEntryData) {
    // Separamos los habit_logs del resto de datos de la entrada
    // porque se guardan en una tabla distinta (habit_logs), no en entries
    const { habitLogs, ...entryData } = data;
    const entry = await prismaClient.entry.create({
        data: { ...entryData, user_id: userId },
    });

    // Si el cliente envió registros de hábitos, los guardamos en lote
    if (habitLogs && habitLogs.length > 0) {
        await prismaClient.habitLog.createMany({
            data: habitLogs.map((hl) => ({
                habit_id: hl.habit_id,
                entry_id: entry.id,
                completed: hl.completed,
            })),
        });
    }

    // [EMBEDDINGS] Indexar el texto de la entrada en segundo plano.
    // Sin await: no bloquea la respuesta al cliente. Si falla, solo se registra en consola.
    embedEntry(entry.id, userId, { notes: entry.notes, key_events: entry.key_events, dreams: entry.dreams });

    return entry;
}

// Actualiza una entrada existente y devuelve el registro actualizado
export async function updateEntry(prismaClient: PrismaClient, userId: number, id: number, data: UpdateEntryData) {
    const entry = await prismaClient.entry.update({
        where: { id, user_id: userId },
        data,
    });

    // [EMBEDDINGS] Re-indexar solo si cambió algún campo de texto cualitativo.
    // Evita llamar a Ollama innecesariamente cuando solo cambian métricas numéricas.
    if (data.notes !== undefined || data.key_events !== undefined || data.dreams !== undefined) {
        embedEntry(id, userId, { notes: entry.notes, key_events: entry.key_events, dreams: entry.dreams });
    }

    return entry;
}

// Elimina una entrada del usuario en cascada (también borra sus habit_logs y embedding)
export async function deleteEntry(prismaClient: PrismaClient, userId: number, id: number) {
    return prismaClient.entry.delete({
        where: { id, user_id: userId },
    });
}