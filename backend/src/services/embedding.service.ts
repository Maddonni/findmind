// [EMBEDDINGS] - embedding.service.ts
//
// Servicio autónomo para vectores semánticos. Toda la lógica de embeddings
// vive aquí; los demás módulos solo importan lo que necesitan.

import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { SimilarEntry } from "./types";

// Conexión a PostgreSQL
const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

// Endpoint de Ollama y modelo de embeddings desde el .env
const OLLAMA_URL = process.env.OLLAMA_URL;
const EMBEDDING_MODEL = process.env.EMBEDDING_MODEL;

// Convierte texto libre en un vector de 768 dimensiones usando Ollama.
// Lanza error si Ollama no responde - el caller decide si ignorarlo.
export async function generateEmbedding(text: string): Promise<number[]> {
    const response = await fetch(`${OLLAMA_URL}/api/embeddings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // "prompt" es el campo que espera la API de embeddings de Ollama (distinto al de /api/generate)
        body: JSON.stringify({ model: EMBEDDING_MODEL, prompt: text }),
    });

    if (!response.ok) {
        throw new Error(`Ollama embeddings error: ${response.status}`);
    }

    const data = await response.json() as { embedding: number[] };
    return data.embedding;
}

// Inserta o actualiza el embedding de una entrada en la tabla entry_embeddings.
export async function saveEmbedding(entryId: number, vector: number[]): Promise<void> {
    // pgvector espera el vector como string con formato "[0.1,0.2,0.3]"
    const vectorStr = `[${vector.join(",")}]`;

    // $1, $2 son placeholders de parámetros: Prisma los reemplaza por entryId y vectorStr respectivamente al ejecutar la query.
    await prisma.$executeRawUnsafe(`
        INSERT INTO entry_embeddings (entry_id, embedding)
        VALUES ($1, $2::vector)
        ON CONFLICT (entry_id) DO UPDATE SET embedding = EXCLUDED.embedding
    `, entryId, vectorStr);
    // :: = cast de PostgreSQL, le dice cómo interpretar el valor. $2 sigue siendo el mismo string, pero PostgreSQL lo trata como tipo vector en vez de texto plano.
    // ON CONFLICT (entry_id) = Si al hacer el INSERT ya existe una fila con ese entry_id, no falles - haz esto otro en su lugar.
    // DO UPDATE SET embedding = Lo que tienes que hacer en su lugar es actualizar el campo embedding.
    // EXCLUDED.embedding = tabla virtual de PostgreSQL para referenciar los valores del INSERT fallido
}

// Devuelve las N entradas del usuario más similares semánticamente al vector dado.
// Ordena por distancia coseno ascendente (más cercana = más relevante).
export async function searchSimilarEntries(userId: number, queryVector: number[], limit: number = 5): Promise<SimilarEntry[]> {
    // Mismo proceso que antes, convierte el vector a string para pgvector.
    const vectorStr = `[${queryVector.join(",")}]`;

    // El operador <=> calcula la distancia coseno entre dos vectores. Este operador no está en SQL estándar, lo añade pgvector
    // "1 - distancia" convierte la distancia en similitud (1 = idéntico, 0 = opuesto).
    // El índice HNSW de entry_embeddings hace esta búsqueda muy eficiente.
    return prisma.$queryRawUnsafe<any[]>(`
        SELECT
           e.id,
            e.date,
            e.mood,
            e.energy,
            e.stress,
            e.anxiety,
            e.sleep_hours,
            e.sleep_quality,
            e.exercise,
            e.exercise_minutes,
            e.food_quality,
            e.caffeine,
            e.alcohol,
            e.productivity,
            e.motivation,
            e.focus,
            e.social_interaction,
            e.main_goal_completed,
            e.notes,
            e.key_events,
            e.dreams,
            1 - (ee.embedding <=> $1::vector) AS similarity
        FROM entry_embeddings ee
        JOIN entries e ON e.id = ee.entry_id
        WHERE e.user_id = $2
          AND ee.embedding IS NOT NULL
        ORDER BY ee.embedding <=> $1::vector
        LIMIT $3
    `, vectorStr, userId, limit);
}

// Genera y persiste el embedding de una entrada a partir de su contenido textual.
// Combina notes + key_events + dreams en un solo texto antes de embedir,
// ya que el modelo produce un único vector por llamada.
// No lanza errores hacia el caller - los registra en consola para no interrumpir
// el flujo principal (se llama siempre como fire-and-forget).
export async function embedEntry(entryId: number, userId: number, entry: { notes?: string | null; key_events?: string | null; dreams?: string | null }): Promise<void> {
    // filter(Boolean) elimina los campos nulos o vacíos antes de unirlos
    const text = [entry.notes, entry.key_events, entry.dreams]
        .filter(Boolean)
        .join(" ")
        .trim();

    // Si la entrada no tiene ningún texto cualitativo, no hay nada que embedir
    if (!text) return;

    try {
        const vector = await generateEmbedding(text);
        await saveEmbedding(entryId, vector);
        console.log(`[Embedding] Entrada ${entryId} indexada.`);
    } catch (err) {
        console.error(`[Embedding] Error al indexar entrada ${entryId}:`, err);
    }
}

// Busca pares de entradas recientes del usuario con contexto textual similar
// (similitud coseno > 0.70) y devuelve un texto listo para añadir al prompt de análisis.
// Devuelve cadena vacía si no hay embeddings aún o si no se encuentran pares.
export async function getSemanticPatterns(userId: number, since: Date): Promise<string> {
    try {
        const pairs = await prisma.$queryRawUnsafe<Array<{
            date1: Date; mood1: number;
            date2: Date; mood2: number;
            similarity: number;
        }>>(`
            SELECT
                e1.date  AS date1, e1.mood AS mood1,
                e2.date  AS date2, e2.mood AS mood2,
                1 - (ee1.embedding <=> ee2.embedding) AS similarity
            FROM entry_embeddings ee1
            INNER JOIN entries e1 ON e1.id = ee1.entry_id
            INNER JOIN entry_embeddings ee2
                ON ee2.entry_id > ee1.entry_id
            INNER JOIN entries e2 ON e2.id = ee2.entry_id
            WHERE e1.user_id = $1
              AND e2.user_id = $1
              AND e1.date >= $2
              AND e2.date >= $2
              AND ee1.embedding IS NOT NULL
              AND ee2.embedding IS NOT NULL
              -- Umbral 0.70: solo pares con contexto realmente similar
              AND 1 - (ee1.embedding <=> ee2.embedding) > 0.70
            ORDER BY similarity DESC
            LIMIT 5
        `, userId, since);

        if (pairs.length === 0) return "";

        const lines = pairs.map(p => {
            const d1 = new Date(p.date1).toLocaleDateString("es-ES");
            const d2 = new Date(p.date2).toLocaleDateString("es-ES");

            // Number() convierte el Decimal de PostgreSQL a número JS para toFixed()
            return `- ${d1} (ánimo ${p.mood1}/5) y ${d2} (ánimo ${p.mood2}/5) ` +
                `comparten contexto similar (${(Number(p.similarity) * 100).toFixed(0)}% similitud)`;
        });

        return `\nPATRONES SEMÁNTICOS (días con notas similares entre sí):\n${lines.join("\n")}`;
    } catch {
        // Si pgvector no está disponible o no hay embeddings, el análisis sigue sin patrones
        return "";
    }
}