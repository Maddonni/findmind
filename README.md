# FindMind

Aplicación personal de seguimiento del estado de ánimo y hábitos con análisis mediante IA local. Registra tu día, construye hábitos y deja que un LLM local encuentre patrones en tus datos.

## Qué hace

- **Diario diario** - registra ánimo, energía, estrés, sueño, ejercicio, cafeína, alcohol, alimentación, pantalla y productividad en escala 1-10
- **Seguimiento de hábitos** - define hábitos personalizados y márcalos como completados o pendientes en cada entrada
- **Análisis IA** - ejecuta un LLM local (Ollama) sobre las últimas entradas para detectar correlaciones directas (hábitos <-> ánimo, ejercicio <-> estrés) y efectos diferidos (cafeína de hoy -> sueño de mañana, alcohol -> energía del día siguiente)
- **Chat IA** - interfaz conversacional con RAG semántico: busca entradas relevantes a tu pregunta, no solo las más recientes
- **Embeddings semánticos** - cada entrada se indexa automáticamente con `nomic-embed-text` para permitir búsqueda por similitud de contenido
- **Gestión de perfil** - actualiza nombre, email y contraseña

## Arquitectura

```
findmind/
├── backend/    API REST - Node.js + Fastify - PostgreSQL + pgvector - Ollama para IA
└── frontend/   SPA - Vue 3 - Pinia - TypeScript
```

## Stack tecnológico

| Capa          | Tecnología                                          |
|---------------|-----------------------------------------------------|
| Frontend      | Vue 3, Vite, Pinia, TypeScript                      |
| Backend       | Node.js 20, Fastify 5, Prisma 7, TypeScript         |
| Base de datos | PostgreSQL 16 + pgvector (vectores semánticos)      |
| IA            | Ollama - qwen:7b (análisis), phi4-mini (chat), nomic-embed-text (embeddings) |
| Autenticación | JWT + bcrypt                                        |

## Servicios y puertos

| Servicio   | URL                    |
|------------|------------------------|
| Backend    | http://localhost:8000  |
| Frontend   | http://localhost:8001  |
| Adminer    | http://localhost:8002  |
| Open WebUI | http://localhost:8003  |
| Ollama     | http://localhost:8005  |
| PostgreSQL | localhost:5432         |

---

## Puesta en marcha (primera vez)

### 1. Requisitos

- Docker + Docker Compose v2

### 2. Configurar el entorno

```bash
cp backend/.env.example backend/.env
```

Editar `backend/.env` y cambiar como mínimo `JWT_SECRET` por una cadena aleatoria larga.

### 3. Levantar la infraestructura

```bash
docker compose up -d
```

Esto arranca PostgreSQL, Ollama, el backend (con migraciones automáticas) y el frontend.
Las migraciones se aplican solas en el arranque del backend - no hay que hacer nada más.

### 4. Descargar los modelos de IA

Los modelos se guardan en el volumen `ollama_data` y solo hay que descargarlos una vez.

```bash
docker exec findmind-ollama ollama pull qwen:7b

docker exec findmind-ollama ollama pull phi4-mini

docker exec findmind-ollama ollama pull nomic-embed-text
```

# Modelo para el análisis de correlaciones (4.5 GB)
qwen:7b

# Modelo para el chat conversacional (2.5 GB)
phi4-mini

# Modelo para los embeddings semánticos (274 MB)
nomic-embed-text


Si quisieras eliminarlos.

```bash

docker exec findmind-ollama ollama rm qwen:7b

docker exec findmind-ollama ollama rm phi4-mini

docker exec findmind-ollama ollama rm nomic-embed-text
```

Ver modelos instalados:

```bash
docker exec -it findmind-ollama ollama list

```

> Cada pull muestra el progreso. Puedes hacerlos en terminales separadas en paralelo.
> En arranques posteriores los modelos ya están en el volumen - no hay que volver a descargarlos.

### 5. Verificar que todo funciona

```bash
docker compose ps
```

Todos los contenedores deben estar en estado `healthy` o `running`.
Abre http://localhost:8001 y regístrate.

---

## Arranques posteriores

```bash
docker compose up -d
```

Los modelos ya están en el volumen, el backend aplica las migraciones pendientes automáticamente.

---

## Comandos útiles

```bash
# Ver logs en tiempo real
docker compose logs -f

# Ver logs de un servicio concreto
docker logs findmind-backend -f
docker logs ollama -f

# Parar todos los servicios
docker compose down

# Parar y eliminar todos los datos (volúmenes) - destructivo
docker compose down -v

# Levantar todos los servicios sin logs en pantalla
docker compose up -d

# Aplicar migraciones manualmente
docker exec findmind-backend npx prisma migrate deploy

```

---

## Desarrollo sin Docker

```bash
# Backend
cd backend
npm install
npx prisma migrate dev
npm run dev              # http://localhost:8000

# Frontend (terminal separado)
cd frontend
npm install
npm run dev              # http://localhost:5173
```

---

## Documentación adicional

- [`backend/README.md`](./backend/README.md) - documentación detallada del backend
- [`frontend/README.md`](./frontend/README.md) - documentación detallada del frontend
