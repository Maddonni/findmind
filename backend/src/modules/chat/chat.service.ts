import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { generateEmbedding, searchSimilarEntries } from "../../services/embedding.service"; // [EMBEDDINGS]

// URL base de Ollama - viene del .env
const OLLAMA_URL = process.env.OLLAMA_URL;

// Modelo específico para el chat - diferente al de análisis
const CHAT_MODEL = process.env.CHAT_MODEL;

// Número máximo de sesiones permitidas por usuario
const MAX_SESSIONS = 5;

// SESIONES
// Obtiene todas las sesiones de un usuario ordenadas por última actualización
export async function getUserSessions(prismaClient: PrismaClient, userId: number) {
    return prismaClient.chatSession.findMany({
        where: { user_id: userId },
        orderBy: { updated_at: "desc" },
        // Incluimos solo el último mensaje para mostrar preview en la lista
        include: {
            messages: {
                orderBy: { created_at: "desc" },
                take: 1,
            },
        },
    });
}

// Crea una nueva sesión de chat para el usuario
// Si ya tiene 5 sesiones, elimina la más antigua antes de crear la nueva
export async function createSession(prismaClient: PrismaClient, userId: number) {
    // Contamos cuántas sesiones tiene el usuario
    const count = await prismaClient.chatSession.count({
        where: { user_id: userId },
    });

    // Si ha alcanzado el límite, eliminamos la sesión más antigua
    if (count >= MAX_SESSIONS) {
        // Buscamos la sesión más antigua del usuario
        const oldest = await prismaClient.chatSession.findFirst({
            where: { user_id: userId },
            orderBy: { updated_at: "asc" },
        });

        // Si existe, la eliminamos (los mensajes se borran en cascada)
        if (oldest) {
            await prismaClient.chatSession.delete({ where: { id: oldest.id } });
        }
    }

    // Creamos la nueva sesión sin título todavía
    return prismaClient.chatSession.create({
        data: { user_id: userId },
    });
}

// Elimina una sesión concreta del usuario
export async function deleteSession(prismaClient: PrismaClient, userId: number, sessionId: number) {
    return prismaClient.chatSession.delete({
        where: {
            id: sessionId,
            user_id: userId, // Seguridad: solo el dueño puede borrarla
        },
    });
}

// MENSAJES

// Obtiene todos los mensajes de una sesión ordenados cronológicamente
export async function getSessionMessages(prismaClient: PrismaClient, userId: number, sessionId: number) {
    // Verificamos que la sesión pertenece al usuario
    const session = await prismaClient.chatSession.findFirst({
        where: { id: sessionId, user_id: userId },
    });

    // Si no existe o no es suya, lanzamos error
    if (!session) throw new Error("Sesión no encontrada");

    return prismaClient.chatMessage.findMany({
        where: { session_id: sessionId },
        orderBy: { created_at: "asc" },
    });
}

// CONTEXTO DEL USUARIO PARA LA IA

// [EMBEDDINGS] Obtiene entradas relevantes al mensaje actual usando búsqueda semántica.
// Si no hay embeddings todavía (entradas sin texto o modelo no disponible),
// cae de vuelta a las últimas 10 entradas por fecha - mismo comportamiento anterior.
async function getUserContext(prismaClient: PrismaClient, userId: number, userMessage?: string): Promise<string> {
    let entries: any[] = [];

    // [EMBEDDINGS] Intentar búsqueda semántica cuando hay mensaje del usuario.
    // Generamos el embedding del mensaje y buscamos las 5 entradas más similares.
    if (userMessage) {
        try {
            const queryVector = await generateEmbedding(userMessage);
            entries = await searchSimilarEntries(userId, queryVector, 10);
        } catch (error) {
            // Si Ollama no está disponible o no hay embeddings aún, usamos el fallback
            console.error("Error en búsqueda semántica. Continuando con fallback.", error);
        }
    }

    // Fallback: últimas 10 entradas ordenadas por fecha (comportamiento original sin embeddings)
    if (entries.length <= 3) {
        entries = await prismaClient.entry.findMany({
            where: { user_id: userId },
            orderBy: { date: "desc" },
            take: 10,
        });
    }

    // Siempre cogeremos las úñtimas 5 entradas
    const lastEntries = await prismaClient.entry.findMany({
        where: { user_id: userId },
        orderBy: { date: "desc" },
        take: 5,
    });


    // Incluimos también los últimos 3 análisis generados para dar más contexto a la IA
    const analyses = await prismaClient.analysis.findMany({
        where: { user_id: userId },
        orderBy: { created_at: "desc" },
        take: 3,
    });

    // Revisamos que no haya duplicados entre lineas:
    const { primary: entriesFiltered, secondary: lastEntriesFiltered } = deduplicateBetweenLists(entries, lastEntries);

    // Construimos el resumen de entradas incluyendo texto cualitativo (notas y eventos)
    const entriesText = formatEntries(entriesFiltered);
    const lastEntriesText = formatEntries(lastEntriesFiltered);

    // Resumen de análisis previos (primeros 300 caracteres para no saturar el contexto)
    const analysesText = analyses.length
        ? analyses.map(a =>
            `- Análisis del ${new Date(a.created_at).toLocaleDateString("es-ES")}: ${a.content.slice(0, 300)}...`
        ).join("\n")
        : "Sin análisis disponibles.";

    return `DATOS RECIENTES DEL USUARIO:

        Entradas relevantes a tu pregunta:
        ${entriesText}

        Últimas entradas del diario:
        ${lastEntriesText}

        Últimos análisis de IA:
        ${analysesText}`;
}

// ENVÍO DE MENSAJE Y RESPUESTA DE LA IA
// Procesa un mensaje del usuario, llama a Ollama y guarda ambos mensajes
export async function sendMessage(
    prismaClient: PrismaClient,
    userId: number,
    sessionId: number,
    userMessage: string
): Promise<string> {

    // Verificamos que la sesión existe y pertenece al usuario
    const session = await prismaClient.chatSession.findFirst({
        where: { id: sessionId, user_id: userId },
    });
    if (!session) throw new Error("Sesión no encontrada");

    // Sanitizar input (evita prompts enormes o injection básico)
    const safeUserMessage = userMessage.trim().slice(0, 2000);

    // Obtenemos el historial de mensajes anteriores de esta sesión
    const history = await prismaClient.chatMessage.findMany({
        where: { session_id: sessionId },
        orderBy: { created_at: "asc" },
        take: 20,
    });

    // Guardamos el mensaje del usuario en la BD antes de llamar a la IA
    await prismaClient.chatMessage.create({
        data: {
            session_id: sessionId,
            role: "user",       // El mensaje es del usuario
            content: safeUserMessage,
        },
    });

    // [EMBEDDINGS] Contexto personal enriquecido con búsqueda semántica
    const context = await getUserContext(prismaClient, userId, safeUserMessage);

    // Construimos el prompt de sistema que define el comportamiento de la IA
    const systemPrompt = `Eres FindMind, un asistente de bienestar personal integrado en un diario inteligente.

    COMPORTAMIENTO:
    - Responde SIEMPRE en español.
    - Sé directo y conciso. Máximo 3-4 frases por respuesta, salvo que el usuario pida más detalle.
    - Usa un tono cercano y empático, sin ser excesivamente formal.
    - Nunca inventes datos. Si no tienes información suficiente, dilo claramente.

    SCOPE - Solo respondes sobre estos temas:
    - Estado emocional, ánimo, energía, estrés y ansiedad del usuario.
    - Hábitos, sueño, ejercicio, alimentación y productividad.
    - Patrones y correlaciones detectadas en los datos del diario.
    - Consejos de bienestar basados en los datos reales del usuario.
    - Interpretación de los análisis generados por FindMind.

    FUERA DE SCOPE - Ante cualquier otra pregunta responde exactamente:
    "Solo puedo ayudarte con temas relacionados con tu bienestar y tu diario personal."
    
    DATOS DEL USUARIO:
    ${context}`;

    // Construimos el historial de mensajes en el formato que espera Ollama
    const messages = [
        // Primer mensaje: el prompt de sistema con el contexto
        { role: "system", content: systemPrompt },
        // Historial de mensajes anteriores de la sesión
        ...history.map(m => ({ role: m.role as "user" | "assistant", content: m.content })),
        // El nuevo mensaje del usuario
        { role: "user", content: safeUserMessage },
    ];
    // Llamamos a Ollama con el modelo de chat
    const response = await fetch(`${OLLAMA_URL}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            model: CHAT_MODEL,  // phi4-mini
            messages,           // Historial completo
            stream: false,      // Respuesta completa, sin streaming
        }),
    });

    // Si Ollama falla, lanzamos error
    if (!response.ok) {
        throw new Error(`Ollama error: ${response.status}`);
    }

    // Extraemos el texto de la respuesta
    const data = await response.json() as { message: { content: string } };

    // Si no hay texto lanzamos error
    if (!data?.message?.content) {
        throw new Error("Respuesta inválida");
    }
    const assistantMessage = data.message.content.trim();

    // Guardamos la respuesta de la IA en la BD
    await prismaClient.chatMessage.create({
        data: {
            session_id: sessionId,
            role: "assistant",      // El mensaje es de la IA
            content: assistantMessage,
        },
    });

    // Si la sesión no tiene título todavía, generamos uno con el primer mensaje
    if (!session.title && safeUserMessage?.trim()) {
        const title =
            safeUserMessage.trim().length > 50
                ? safeUserMessage.trim().slice(0, 50) + "..."
                : safeUserMessage.trim();

        await prismaClient.chatSession.update({
            where: { id: sessionId },
            data: {
                title,
                updated_at: new Date(),
            },
        });
    }
    // Devolvemos la respuesta de la IA al controller
    return assistantMessage;
}

// Funcion para transformar las entradas mas legibles para el LM
function formatEntries(entries: any[]) {
    return entries.length
        ? entries.map(e =>
            `- ${new Date(e.date).toLocaleDateString("es-ES")}:
            ánimo ${e.mood}/10,
            energía ${e.energy}/10,
            estrés ${e.stress}/10,
            ansiedad ${e.anxiety}/10,
            sueño ${e.sleep_hours}h (calidad ${e.sleep_quality}/10),
            ejercicio ${e.exercise ? `${e.exercise_minutes ?? 0} min` : "no"},
            alimentación ${e.food_quality}/10,
            café ${e.caffeine ?? 0},
            alcohol ${e.alcohol ? "sí" : "no"},
            productividad ${e.productivity}/10,
            motivación ${e.motivation}/10,
            foco ${e.focus}/10,
            interacción social ${e.social_interaction ?? "N/A"},
            objetivo principal ${e.main_goal_completed ? "completado" : "no completado"}
            ${e.notes ? `, notas: "${e.notes}"` : ""}
            ${e.key_events ? `, eventos: "${e.key_events}"` : ""}
            ${e.dreams ? `, sueños: "${e.dreams}"` : ""}`
        ).join("\n")
        : "Sin entradas recientes.";
}

function deduplicateBetweenLists(primary: any[], secondary: any[]) {
    const seenPrimary = new Set(primary.map(e => e.id));

    const primaryFiltered = primary;

    const secondaryFiltered = secondary.filter(e => !seenPrimary.has(e.id));

    return {
        primary: primaryFiltered.sort((a, b) => b.date - a.date),
        secondary: secondaryFiltered.sort((a, b) => b.date - a.date),
    };
}