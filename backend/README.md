# FindMind - Backend

API del tracker de ánimo y hábitos FindMind. Gestiona la autenticación, la persistencia de datos y la integración con IA local mediante Ollama.

## Requisitos

- Node.js ^20.19.0 o ≥ 22.12.0
- PostgreSQL 16
- Ollama en ejecución modelos descargados

## Estructura del proyecto

```
backend/
├── index.ts                          # Punto de entrada - arranca Fastify en :8000
├── src/
│   ├── app.ts                        # Fábrica de la app - registra plugins, hooks y rutas
│   ├── hooks/
│   │   └── auth.hook.ts              # Hook de verificación JWT para rutas protegidas
│   ├── plugins/
│   │   └── prisma.ts                 # Plugin Prisma - decora app.prisma
│   ├── services/
│   │   ├── types.ts                  # Modelos de datos para importar en otros archivos
│   │   ├── ia.services.ts            # Cliente HTTP de Ollama (chat + análisis)
│   │   └── embegginds.service.ts     # Codigo y lógica de sistema Embeddings
│   └── modules/
│       ├── auth/                     # Registro + login
│       ├── entries/                  # CRUD de entradas del diario
│       ├── habits/                   # Gestión de hábitos
│       ├── habit_logs/               # Registro de hábitos por entrada
│       ├── chat/                     # Sesiones y mensajes del chat IA
│       ├── analysis/                 # Análisis de correlaciones con IA
│       └── profile/                  # Perfil del usuario autenticado
└── prisma/
    ├── schema.prisma                 # Esquema de la base de datos
    └── migrations/                   # Historial de migraciones
```

Cada módulo sigue el mismo patrón: `routes.ts` -> `controller.ts` -> `service.ts`. Las rutas registran los endpoints, los controladores gestionan la petición/respuesta, los servicios contienen toda la lógica y el acceso a la base de datos.

## Referencia de la API

### Endpoints públicos

| Método | Ruta                 | Descripción                    |
|--------|----------------------|--------------------------------|
| GET    | `/health`            | Health check                   |
| POST   | `/api/auth/register` | Crear cuenta                   |
| POST   | `/api/auth/login`    | Iniciar sesión, devuelve JWT   |

Todos los demás endpoints requieren `Authorization: Bearer <token>`.

### Perfil

| Método | Ruta           | Descripción                                    |
|--------|----------------|------------------------------------------------|
| GET    | `/api/profile` | Obtener usuario actual (id, name, email)       |
| PATCH  | `/api/profile` | Actualizar nombre, email y/o contraseña        |

Cuerpo de `PATCH /api/profile`:
```json
{
  "name": "Nuevo Nombre",
  "email": "nuevo@email.com",
  "currentPassword": "actual",
  "newPassword": "nueva"
}
```
Todos los campos son opcionales. `currentPassword` es obligatorio cuando se proporciona `newPassword`.

### Entradas

| Método | Ruta                    | Descripción                              |
|--------|-------------------------|------------------------------------------|
| GET    | `/api/entries`          | Todas las entradas del usuario           |
| GET    | `/api/entries/recent`   | Entradas de los últimos N días (`?days=7`) |
| POST   | `/api/entries`          | Crear una nueva entrada                  |
| PATCH  | `/api/entries/:id`      | Actualizar una entrada                   |
| DELETE | `/api/entries/:id`      | Eliminar una entrada                     |

### Hábitos

| Método | Ruta                  | Descripción                    |
|--------|-----------------------|--------------------------------|
| GET    | `/api/habits`         | Todos los hábitos              |
| GET    | `/api/habits/active`  | Solo los hábitos activos       |
| POST   | `/api/habits`         | Crear un hábito                |
| PATCH  | `/api/habits/:id`     | Actualizar (nombre, activo…)   |
| DELETE | `/api/habits/:id`     | Eliminar un hábito             |

### Registros de hábitos

| Método | Ruta                   | Descripción                              |
|--------|------------------------|------------------------------------------|
| GET    | `/api/habit-logs`      | Todos los registros del usuario          |
| POST   | `/api/habit-logs`      | Crear un registro (habit_id, entry_id)   |
| PATCH  | `/api/habit-logs/:id`  | Marcar como completado / no completado   |
| DELETE | `/api/habit-logs/:id`  | Eliminar un registro                     |

### Chat

| Método | Ruta                                    | Descripción                                    |
|--------|-----------------------------------------|------------------------------------------------|
| GET    | `/api/chat/sessions`                    | Listar todas las sesiones                      |
| POST   | `/api/chat/sessions`                    | Crear una nueva sesión                         |
| DELETE | `/api/chat/sessions/:id`               | Eliminar una sesión                            |
| GET    | `/api/chat/sessions/:id/messages`       | Mensajes de una sesión                         |
| POST   | `/api/chat/sessions/:id/messages`       | Enviar un mensaje, devuelve respuesta de la IA |

### Análisis

| Método | Ruta               | Descripción                                    |
|--------|--------------------|------------------------------------------------|
| GET    | `/api/analysis`    | Todos los análisis almacenados                 |
| GET    | `/api/analysis/:id`| Un análisis concreto                           |
| POST   | `/api/analysis/run`| Lanzar análisis                                |

## Esquema de base de datos

![db_image](./images/db_findmind.png)


## Autenticación

El registro hashea la contraseña con bcrypt. El login verifica el hash y devuelve un JWT firmado. El payload del JWT es `{ userId: number }`.

El middleware `authHook` llama a `request.jwtVerify()` antes de cada ruta protegida. El payload decodificado está disponible como `request.user`.

El secreto JWT se lee de `process.env.JWT_SECRET` y tiene como valor por defecto `"changeme"` - **cámbialo!!!!**.

## Integración con IA

El módulo `ia.services.ts` envía peticiones HTTP a una instancia de Ollama. Se usan tres modelos con propósitos distintos:

| Variable de entorno  | Modelo por defecto   | Uso                                              |
|----------------------|----------------------|--------------------------------------------------|
| `OLLAMA_MODEL`       | `llama3`             | Análisis de correlaciones (prompt largo, batch)  |
| `CHAT_MODEL`         | `phi4-mini`          | Chat conversacional (respuestas rápidas)         |
| `EMBEDDING_MODEL`    | `nomic-embed-text`   | Generación de vectores semánticos por entrada    |

---

### Módulo de análisis (`analysis.service.ts`)

Genera un análisis textual a partir de las últimas N entradas del usuario y lo guarda en la tabla `Analysis`. El período se elige desde el frontend (7, 14 o 30 días) y se pasa en el body de `POST /api/analysis/run`; por defecto son 7 días.

#### Prompt - estructura completa

El prompt se construye en `buildCorrelationPrompt()` y contiene tres bloques:

**1. Bloque de datos diarios** - una línea por entrada con todos los campos disponibles:

```
Fecha: YYYY-MM-DD | Ánimo: X/10 | Energía: X/10 | Estrés: X/10 |
Sueño: Xh (calidad X/10) | Ejercicio: sí (Xmin) / no |
Cafeína: X tazas | Alcohol: sí/no | Alimentación: X/10 |
Pantalla: Xh | Productividad: X/10 | Foco: X/10 |
Hábitos completados: [lista] | Hábitos omitidos: [lista] |
Notas: "..." | Eventos clave: "..."
```

Notas:
- Todos los campos numéricos usan escala **1-10**.
- Los campos opcionales (`caffeine`, `screen_time`, `productivity`, etc.) solo aparecen si el usuario los registró ese día.
- Se incluyen tanto los hábitos **completados** como los **omitidos**, para que el modelo pueda comparar ambos estados.

**2. Bloque de efectos diferidos** - correlaciona variables de un día con métricas del día siguiente:

```
EFECTOS AL DÍA SIGUIENTE:
YYYY-MM-DD -> YYYY-MM-DD: cafeína=3 tazas -> sueño siguiente=5.5h (calidad 3/10)
YYYY-MM-DD -> YYYY-MM-DD: alcohol=sí -> ánimo siguiente=4/10, energía=3/10
YYYY-MM-DD -> YYYY-MM-DD: ejercicio=sí -> ánimo siguiente=8/10, estrés=2/10
```

Este bloque solo aparece si hay al menos dos entradas consecutivas. Permite al modelo detectar patrones como:
- Más cafeína -> peor sueño al día siguiente
- Alcohol -> menor ánimo y energía al día siguiente
- Ejercicio -> mayor ánimo y menor estrés al día siguiente

**3. Bloque semántico** (si hay embeddings disponibles) - pares de días con contexto textual similar detectados por similitud vectorial.

#### Qué pide el prompt al modelo

```
1. Correlaciones encontradas (hábitos, ejercicio, cafeína, alcohol, sueño, ánimo, estrés)
2. Efectos diferidos detectados (qué de hoy afecta al día siguiente)
3. Patrones destacables
4. Recomendaciones concretas basadas en los datos
```

---

### Módulo de chat (`chat.service.ts`)

Mantiene el historial de mensajes por sesión (máx. 5 sesiones por usuario) y envía el hilo completo al modelo en cada turno.

El contexto del usuario se construye en `getUserContext()`:
1. Se genera un embedding del mensaje actual del usuario.
2. Se buscan las 5 entradas semánticamente más relevantes (similitud coseno ≥ 0.70).
3. Si no hay embeddings disponibles, se usan las últimas 7 entradas ordenadas por fecha.
4. Se añaden los 3 análisis más recientes al contexto.

<br>
<br>
<br>

# Sistema de Embeddings - Documentación

## Qué hace

Añade búsqueda semántica al backend usando vectores numéricos (embeddings) generados por Ollama con el modelo `nomic-embed-text`. Esto mejora dos cosas:

- **Chat**: en lugar de enviar siempre las últimas 7 entradas como contexto, se buscan las entradas más *relevantes* al mensaje actual del usuario.
- **Análisis**: el prompt de análisis incluye ahora el texto cualitativo (`notes`, `key_events`) y una sección de "patrones semánticos" (pares de días con contexto textual similar).

El usuario no nota nada diferente en el frontend. Todo ocurre en el backend.

---

## Archivos añadidos

| Archivo | Descripción |
|---|---|
| `src/services/embedding.service.ts` | Todo el código de embeddings: generar, guardar, buscar, patrones |
| `prisma/migrations/20260601000000_add_embeddings/migration.sql` | Extensión pgvector + tabla `entry_embeddings` |

## Archivos modificados

Todos los cambios en archivos existentes están marcados con el comentario `// [EMBEDDINGS]` para localizarlos fácilmente.

| Archivo | Cambio |
|---|---|
| `docker-compose.yml` | Imagen de postgres: `postgres:16-alpine` -> `pgvector/pgvector:pg16` |
| `prisma/schema.prisma` | Modelo `EntryEmbedding` + relaciones en `User` y `Entry` |
| `src/modules/entries/entries.service.ts` | Fire-and-forget a `embedEntry` tras create/update |
| `src/modules/chat/chat.service.ts` | `getUserContext` usa búsqueda semántica; fallback a últimas 7 por fecha |
| `src/modules/analysis/analysis.service.ts` | Prompt incluye `notes`/`key_events` + sección de patrones semánticos |
| `.env` / `.env.example` | Variable `EMBEDDING_MODEL=nomic-embed-text` |

---

## Requisitos

1. **Imagen Docker con pgvector**: ya configurado en `docker-compose.yml`.
2. **Modelo de embeddings en Ollama**: ejecutar una vez:
   ```bash
   docker exec ollama ollama pull nomic-embed-text
   ```
3. **Migración aplicada**:
   ```bash
   npx prisma migrate deploy
   ```

---

## Comportamiento esperado

- Las entradas **nuevas o editadas** se indexan automáticamente en segundo plano (no bloquean la respuesta).
- Las entradas **antiguas** (creadas antes de activar embeddings) no tienen vector hasta que se editen. El chat y el análisis siguen funcionando con el fallback por fecha.
- Si Ollama no tiene el modelo disponible, el chat cae silenciosamente al comportamiento anterior (últimas 7 entradas). No hay errores visibles para el usuario.