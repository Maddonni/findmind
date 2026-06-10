import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { askIa } from "../../services/ia.services";
import { getSemanticPatterns } from "../../services/embedding.service"; // [EMBEDDINGS]

// QUERIES - Funciones de acceso a la base de datos
// Obtiene todos los análisis de un usuario ordenados por fecha
export async function getAllAnalysis(prismaClient: PrismaClient, userId: number) {
    return prismaClient.analysis.findMany({
        where: { user_id: userId },
        orderBy: { created_at: "desc" },
    });
}

// Obtiene un análisis concreto por ID verificando que pertenece al usuario
export async function getAnalysisById(prismaClient: PrismaClient, userId: number, id: number) {
    return prismaClient.analysis.findFirst({
        where: { id, user_id: userId },
    });
}

// LÓGICA DE ANÁLISIS CON IA
// Ejecuta el análisis para un usuario concreto y guarda el resultado en la BD
export async function runCorrelationAnalysis(prismaClient: PrismaClient, userId: number, days: number): Promise<void> {
    // Definimos el período analizado
    const periodEnd = new Date();
    const periodStart = new Date(periodEnd);
    periodStart.setDate(periodStart.getDate() - days);

    try {
        // 1. Leemos las entradas del período
        const entries = await getRecentEntries(prismaClient, userId, periodStart);

        // Si no hay entradas, no hay nada que analizar
        if (entries.length === 0) {
            console.log(`[Analysis] No hay entradas para el usuario ${userId} en los últimos ${days} días.`);
            return;
        }

        // 2. [EMBEDDINGS] Obtener patrones semánticos (pares de días con contexto similar)
        const semanticPatterns = await getSemanticPatterns(userId, periodStart);

        // 3. Construimos el prompt con los datos reales + patrones semánticos
        const prompt = buildCorrelationPrompt(entries, semanticPatterns);

        // 4. Enviamos el prompt a la IA y esperamos la respuesta
        console.log(`[Analysis] Enviando prompt a IA para usuario ${userId} (${entries.length} entradas, ${days} días)...`);
        const content = await askIa(prompt);

        // 5. Guardamos el resultado en la tabla analysis
        await prismaClient.analysis.create({
            data: {
                user_id: userId,
                content,
                period_start: periodStart,
                period_end: periodEnd,
            },
        });

        console.log(`[Analysis] Análisis guardado para usuario ${userId}.`);

    } catch (error) {
        console.error(`[Analysis] Error en análisis para usuario ${userId}:`, error);
        throw error;
    }
}

// Obtiene las entradas de los últimos N días para un usuario
// incluyendo los hábitos completados cada día
async function getRecentEntries(prismaClient: PrismaClient, userId: number, since: Date) {
    return prismaClient.entry.findMany({
        where: {
            user_id: userId,
            date: { gte: since },
        },
        // Incluimos los habit_logs con el nombre del hábito
        include: {
            habit_logs: {
                include: { habit: true },
            },
        },
        // Ordenamos cronológicamente para que la IA vea la evolución
        orderBy: { date: "asc" },
    });
}

// Construye el prompt completo con los datos de las entradas para enviarlo a la IA.
// [EMBEDDINGS] Acepta semanticPatterns: bloque de texto con pares de días similares
// detectados por embeddings. Si no hay embeddings, llega como cadena vacía y no aparece.
function buildCorrelationPrompt(
    entries: Awaited<ReturnType<typeof getRecentEntries>>,
    semanticPatterns: string // [EMBEDDINGS]
): string {
    // Construimos una línea por cada entrada con todas las métricas disponibles
    const lines = entries.map((e) => {
        // Incluimos todos los hábitos (completados y no) para que la IA vea el contraste
        const habitsDone = e.habit_logs
            .filter((hl) => hl.completed)
            .map((hl) => hl.habit.name)
            .join(", ") || "ninguno";
        const habitsMissed = e.habit_logs
            .filter((hl) => !hl.completed)
            .map((hl) => hl.habit.name)
            .join(", ") || "ninguno";

        return (
            `Fecha: ${e.date.toISOString().split("T")[0]} | ` +
            `Ánimo: ${e.mood}/10 | Energía: ${e.energy}/10 | Estrés: ${e.stress}/10 | Ansiedad: ${e.anxiety}/10 | ` +
            `Sueño: ${e.sleep_hours}h (calidad ${e.sleep_quality}/10) | ` +
            (e.exercise ? `Ejercicio: sí (${e.exercise_minutes ?? "?"}min) | ` : "Ejercicio: no | ") +
            (e.caffeine != null ? `Cafeína: ${e.caffeine} tazas | ` : "") +
            (e.alcohol ? "Alcohol: sí | " : "") +
            (e.food_quality != null ? `Alimentación: ${e.food_quality}/10 | ` : "") +
            (e.productivity != null ? `Productividad: ${e.productivity}/10 | ` : "") +
            (e.motivation != null ? `Motivación: ${e.motivation}/10 | ` : "") +
            (e.focus != null ? `Foco: ${e.focus}/10 | ` : "") +
            (e.social_interaction != null ? `Interacción social: ${e.social_interaction}/10 | ` : "") +
            `Objetivo principal: ${e.main_goal_completed ? "completado" : "no completado"} | ` +
            `Hábitos completados: ${habitsDone} | Hábitos omitidos: ${habitsMissed}` +
            (e.notes ? ` | Notas: "${e.notes}"` : "") +
            (e.key_events ? ` | Eventos clave: "${e.key_events}"` : "") +
            (e.dreams ? ` | Sueños: "${e.dreams}"` : "")
        );
    });

    // semanticPatterns se inserta tal cual: si está vacío no añade nada al prompt
    return `
        Eres un asistente de bienestar personal. Analiza los siguientes datos de diario personal
        y encuentra correlaciones concretas. Usa los valores numéricos reales en tus conclusiones.
        Responde en español, sé directo y específico.

        DATOS (escala 1-10):
        ${lines.join("\n")}
        ${semanticPatterns}

        Proporciona:
        1. Correlaciones encontradas (hábitos, ejercicio, cafeína, alcohol, sueño, ánimo, estrés)
        2. Efectos diferidos detectados (qué de hoy afecta al día siguiente)
        3. Patrones destacables
        4. Recomendaciones concretas basadas en los datos
        `.trim();
}